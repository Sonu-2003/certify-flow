const path = require('path');
const fs = require('fs-extra');
const db = require('../services/dbService');
const pdfService = require('../services/pdfService');
const templateEngine = require('../services/templateEngineService');
const gmailService = require('../services/gmailService');
const logger = require('../services/logService');
const config = require('../config/env');
const archiver = require('archiver');

exports.previewCertificate = async (req, res, next) => {
  try {
    const { templateId, studentData } = req.body;

    const templates = await db.getAll('templates');
    const template = templates.find(t => t.id === templateId) || templates[0];
    const settings = await db.getSettings();

    const html = await templateEngine.renderCertificateHtml(
      template ? template.htmlContent : '',
      studentData || {
        name: 'Jane Doe',
        course: 'Advanced Artificial Intelligence',
        date: new Date().toLocaleDateString(),
        grade: 'Distinction',
        certificateId: 'CERT-2026-DEMO',
        instructor: 'Dr. Alan Turing'
      },
      {
        orientation: template ? template.orientation : 'landscape',
        pageSize: template ? template.pageSize : 'A4',
        orgName: settings.orgName,
        orgLogo: settings.orgLogo,
        orgSignature: settings.orgSignature
      }
    );

    res.setHeader('Content-Type', 'text/html');
    res.send(html);
  } catch (err) {
    next(err);
  }
};

exports.generateSingleCertificate = async (req, res, next) => {
  try {
    const { studentId, templateId } = req.body;
    const student = await db.getById('students', studentId);

    if (!student) {
      return res.status(404).json({ success: false, error: 'Student not found' });
    }

    const templates = await db.getAll('templates');
    const template = templates.find(t => t.id === templateId) || templates[0];
    const settings = await db.getSettings();

    const certId = student.certificateId || `CERT-${Date.now()}`;
    const filename = `Certificate_${certId}_${student.name.replace(/\s+/g, '_')}.pdf`;

    const html = await templateEngine.renderCertificateHtml(
      template.htmlContent,
      { ...student, certificateId: certId },
      {
        orientation: template.orientation || 'landscape',
        pageSize: template.pageSize || 'A4',
        orgName: settings.orgName,
        orgLogo: settings.orgLogo,
        orgSignature: settings.orgSignature
      }
    );

    const pdfResult = await pdfService.generatePdf(html, filename, {
      orientation: template.orientation,
      pageSize: template.pageSize
    });

    const updatedStudent = await db.updateById('students', studentId, {
      certificateId: certId,
      certificateUrl: pdfResult.relativeUrl,
      pdfPath: pdfResult.pdfPath,
      status: 'Generated'
    });

    res.json({
      success: true,
      message: 'Certificate generated successfully',
      data: {
        student: updatedStudent,
        pdfUrl: pdfResult.relativeUrl
      }
    });
  } catch (err) {
    next(err);
  }
};

exports.generateBulkCertificates = async (req, res, next) => {
  try {
    const { studentIds, templateId, sendEmail = false } = req.body;
    const allStudents = await db.getAll('students');
    const targetStudents = studentIds && studentIds.length > 0
      ? allStudents.filter(s => studentIds.includes(s.id))
      : allStudents.filter(s => s.status === 'Pending' || s.status === 'Failed');

    if (targetStudents.length === 0) {
      return res.status(400).json({ success: false, error: 'No eligible pending students found for generation' });
    }

    const templates = await db.getAll('templates');
    const template = templates.find(t => t.id === templateId) || templates[0];
    const settings = await db.getSettings();

    const results = [];
    let successCount = 0;
    let failCount = 0;

    for (let i = 0; i < targetStudents.length; i++) {
      const student = targetStudents[i];
      try {
        const certId = student.certificateId || `CERT-${Date.now()}-${i}`;
        const filename = `Certificate_${certId}_${student.name.replace(/\s+/g, '_')}.pdf`;

        const html = await templateEngine.renderCertificateHtml(
          template.htmlContent,
          { ...student, certificateId: certId },
          {
            orientation: template.orientation || 'landscape',
            pageSize: template.pageSize || 'A4',
            orgName: settings.orgName,
            orgLogo: settings.orgLogo,
            orgSignature: settings.orgSignature
          }
        );

        const pdfResult = await pdfService.generatePdf(html, filename, {
          orientation: template.orientation,
          pageSize: template.pageSize
        });

        let newStatus = 'Generated';
        let emailErr = null;

        if (sendEmail) {
          try {
            await gmailService.sendCertificateEmail(student, pdfResult.pdfPath);
            newStatus = 'Sent';
          } catch (e) {
            newStatus = 'Failed';
            emailErr = e.message;
          }
        }

        const updated = await db.updateById('students', student.id, {
          certificateId: certId,
          certificateUrl: pdfResult.relativeUrl,
          pdfPath: pdfResult.pdfPath,
          status: newStatus,
          ...(emailErr && { error: emailErr })
        });

        results.push({ student: updated, pdfUrl: pdfResult.relativeUrl });
        successCount++;
      } catch (err) {
        failCount++;
        await db.updateById('students', student.id, {
          status: 'Failed',
          error: err.message
        });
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

exports.downloadZip = async (req, res, next) => {
  try {
    const students = await db.getAll('students', s => s.pdfPath && fs.existsSync(s.pdfPath));

    if (students.length === 0) {
      return res.status(400).json({ success: false, error: 'No generated PDF certificates available to zip' });
    }

    const zipFilename = `Certificates_Export_${Date.now()}.zip`;
    const zipPath = path.join(config.paths.exports, zipFilename);
    await fs.ensureDir(config.paths.exports);

    const output = fs.createWriteStream(zipPath);
    const archive = archiver('zip', { zlib: { level: 9 } });

    output.on('close', () => {
      res.download(zipPath, zipFilename, (err) => {
        if (err) logger.error(`ZIP download error: ${err.message}`);
      });
    });

    archive.on('error', (err) => {
      throw err;
    });

    archive.pipe(output);

    students.forEach(s => {
      if (fs.existsSync(s.pdfPath)) {
        archive.file(s.pdfPath, { name: path.basename(s.pdfPath) });
      }
    });

    await archive.finalize();
  } catch (err) {
    next(err);
  }
};
