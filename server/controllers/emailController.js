const gmailService = require('../services/gmailService');
const googleAuth = require('../services/googleAuthService');
const pdfService = require('../services/pdfService');
const templateEngine = require('../services/templateEngineService');
const db = require('../services/dbService');
const logger = require('../services/logService');

exports.sendBatchEmails = async (req, res, next) => {
  try {
    const authStatus = await googleAuth.getAuthStatus();
    if (!authStatus.connected) {
      return res.status(400).json({
        success: false,
        error: 'Google Account is not connected. Please connect your Google Account in Settings first.'
      });
    }

    const { studentIds, emailOptions } = req.body;
    const allStudents = await db.getAll('students');

    const targetStudents = studentIds && studentIds.length > 0
      ? allStudents.filter(s => studentIds.includes(s.id))
      : allStudents.filter(s => s.status === 'Generated' || s.status === 'Failed' || s.status === 'Pending');

    if (targetStudents.length === 0) {
      return res.status(400).json({ success: false, error: 'No eligible student records ready to email' });
    }

    const templates = await db.getAll('templates');
    const template = templates[0];
    const settings = await db.getSettings();

    let successCount = 0;
    let failCount = 0;
    const results = [];

    for (const student of targetStudents) {
      let pdfPath = student.pdfPath;
      let certId = student.certificateId || `CERT-${Date.now()}`;

      // Generate PDF on the fly if not already generated
      if (!pdfPath || !require('fs-extra').existsSync(pdfPath)) {
        try {
          const filename = `Certificate_${certId}_${student.name.replace(/\s+/g, '_')}.pdf`;
          const html = await templateEngine.renderCertificateHtml(
            template.htmlContent,
            { ...student, certificateId: certId },
            {
              orientation: template.orientation || 'landscape',
              pageSize: template.pageSize || 'A4',
              orgName: settings.orgName
            }
          );

          const pdfResult = await pdfService.generatePdf(html, filename, { orientation: template.orientation });
          pdfPath = pdfResult.pdfPath;
          await db.updateById('students', student.id, {
            certificateId: certId,
            certificateUrl: pdfResult.relativeUrl,
            pdfPath: pdfResult.pdfPath,
            status: 'Generated'
          });
        } catch (pdfErr) {
          failCount++;
          await db.updateById('students', student.id, { status: 'Failed', error: `PDF Gen Error: ${pdfErr.message}` });
          results.push({ studentId: student.id, name: student.name, error: pdfErr.message });
          continue;
        }
      }

      // Send Email via Gmail API
      try {
        await gmailService.sendCertificateEmail(student, pdfPath, emailOptions);
        await db.updateById('students', student.id, {
          status: 'Sent',
          emailSentAt: new Date().toISOString(),
          error: null
        });
        successCount++;
        results.push({ studentId: student.id, name: student.name, status: 'Sent' });
      } catch (err) {
        failCount++;
        await db.updateById('students', student.id, { status: 'Failed', error: err.message });
        results.push({ studentId: student.id, name: student.name, error: err.message });
      }
    }

    res.json({
      success: true,
      summary: {
        total: targetStudents.length,
        successCount,
        failCount
      },
      data: results
    });
  } catch (err) {
    next(err);
  }
};

/**
 * Send Test Certificate Email to Connected Google Account
 */
exports.sendTestEmail = async (req, res, next) => {
  try {
    const authStatus = await googleAuth.getAuthStatus();
    if (!authStatus.connected || !authStatus.accountEmail) {
      return res.status(400).json({
        success: false,
        error: 'Google Account is not connected. Please connect your Google Account first.'
      });
    }

    const recipientEmail = authStatus.accountEmail;
    const settings = await db.getSettings();
    const templates = await db.getAll('templates');
    const template = templates[0];

    const testCertId = `CERT-TEST-${Date.now()}`;
    const testStudent = {
      id: 'test-student-id',
      name: authStatus.accountName || 'Google User',
      email: recipientEmail,
      course: 'CertifyFlow Verification Test',
      date: new Date().toLocaleDateString(),
      grade: 'Distinction',
      certificateId: testCertId,
      instructor: 'CertifyFlow Engine'
    };

    const filename = `Test_Certificate_${testCertId}.pdf`;
    const html = await templateEngine.renderCertificateHtml(
      template.htmlContent,
      testStudent,
      {
        orientation: template.orientation || 'landscape',
        pageSize: template.pageSize || 'A4',
        orgName: settings.orgName || 'CertifyFlow Academy'
      }
    );

    // Generate test PDF
    const pdfResult = await pdfService.generatePdf(html, filename, { orientation: template.orientation });

    // Dispatch via Gmail API
    const sendResult = await gmailService.sendCertificateEmail(testStudent, pdfResult.pdfPath, {
      subject: 'CertifyFlow Test Email: {{COURSE}}',
      body: `
        <div style="font-family: Arial, sans-serif; color: #333; line-height: 1.6;">
          <h2 style="color: #10b981;">Google OAuth 2.0 & Gmail API Test Passed!</h2>
          <p>Dear {{NAME}},</p>
          <p>Your Google account (<code>${recipientEmail}</code>) was successfully verified with CertifyFlow.</p>
          <p>Please find your attached sample test certificate PDF.</p>
          <br/>
          <p>Best regards,<br/><strong>CertifyFlow Automation Engine</strong></p>
        </div>
      `
    });

    // Mark test verified in DB settings
    await db.updateSettings({
      googleAuth: {
        ...settings.googleAuth,
        testVerified: true
      }
    });

    logger.info(`Test certificate email sent successfully to ${recipientEmail}`);

    res.json({
      success: true,
      message: `Test email sent successfully to ${recipientEmail}! Check your inbox for the certificate PDF.`,
      messageId: sendResult.messageId
    });
  } catch (err) {
    next(err);
  }
};
