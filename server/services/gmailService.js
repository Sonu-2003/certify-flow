const { google } = require('googleapis');
const nodemailer = require('nodemailer');
const googleAuth = require('./googleAuthService');
const templateEngine = require('./templateEngineService');
const db = require('./dbService');
const logger = require('./logService');

/**
 * Gmail API Email Sender (Replaces SMTP / Plain Passwords)
 */
class GmailService {
  /**
   * Build RFC 2822 Raw MIME message buffer using Nodemailer Stream Transport
   */
  async buildRawMimeMessage({ from, to, cc, bcc, replyTo, subject, html, attachments = [] }) {
    const transporter = nodemailer.createTransport({
      streamTransport: true,
      newline: 'windows'
    });

    const mailOptions = {
      from,
      to,
      ...(cc && { cc }),
      ...(bcc && { bcc }),
      ...(replyTo && { replyTo }),
      subject,
      html,
      attachments
    };

    const info = await transporter.sendMail(mailOptions);
    
    return new Promise((resolve, reject) => {
      const chunks = [];
      info.message.on('data', chunk => chunks.push(chunk));
      info.message.on('end', () => resolve(Buffer.concat(chunks)));
      info.message.on('error', err => reject(err));
    });
  }

  /**
   * Send single certificate email via Gmail API
   */
  async sendCertificateEmail(student, pdfPath, emailOptions = {}) {
    try {
      const authClient = await googleAuth.getAuthenticatedClient();
      const gmail = google.gmail({ version: 'v1', auth: authClient });

      const settings = await db.getSettings();
      const orgName = settings.orgName || 'CertifyFlow';
      const senderEmail = settings.googleAuth ? settings.googleAuth.accountEmail : 'me';

      const defaultSubject = 'Congratulations! Your {{COURSE}} Certificate';
      const defaultBody = `
        <div style="font-family: Arial, sans-serif; color: #333; line-height: 1.6; max-width: 600px;">
          <h2 style="color: #4f46e5;">Dear {{NAME}},</h2>
          <p>Congratulations on successfully completing the <strong>{{COURSE}}</strong> course!</p>
          <p>Your official completion certificate (Certificate ID: <code>{{CERTIFICATE_ID}}</code>) is attached to this email as a high-resolution PDF document.</p>
          <br/>
          <p>Best regards,<br/><strong>${orgName}</strong></p>
        </div>
      `;

      const subjectTemplate = emailOptions.subject || defaultSubject;
      const bodyTemplate = emailOptions.body || defaultBody;

      const subject = templateEngine.renderEmailHtml(subjectTemplate, {
        NAME: student.name,
        COURSE: student.course,
        CERTIFICATE_ID: student.certificateId,
        ORGANIZATION: orgName
      });

      const htmlBody = templateEngine.renderEmailHtml(bodyTemplate, {
        NAME: student.name,
        COURSE: student.course,
        CERTIFICATE_ID: student.certificateId,
        DATE: student.date,
        ORGANIZATION: orgName
      });

      const rawBuffer = await this.buildRawMimeMessage({
        from: `"${orgName}" <${senderEmail}>`,
        to: student.email,
        cc: emailOptions.cc || null,
        bcc: emailOptions.bcc || null,
        replyTo: emailOptions.replyTo || null,
        subject: subject,
        html: htmlBody,
        attachments: [
          {
            filename: `${student.name.replace(/\s+/g, '_')}_Certificate.pdf`,
            path: pdfPath
          }
        ]
      });

      // Encode buffer to URL-safe Base64
      const base64Raw = rawBuffer
        .toString('base64')
        .replace(/\+/g, '-')
        .replace(/\//g, '_')
        .replace(/=+$/, '');

      // Call Gmail API
      const res = await gmail.users.messages.send({
        userId: 'me',
        requestBody: {
          raw: base64Raw
        }
      });

      const messageId = res.data.id;
      logger.info(`Gmail API successfully sent email to ${student.email} [MessageID: ${messageId}]`);

      // Audit Log Record
      await db.insert('logs', {
        studentId: student.id,
        studentName: student.name,
        email: student.email,
        course: student.course,
        certificateId: student.certificateId,
        status: 'Sent',
        messageId: messageId,
        provider: 'Gmail API',
        timestamp: new Date().toISOString()
      });

      return { success: true, messageId: messageId };
    } catch (err) {
      logger.error(`Gmail API send failed for ${student.email}: ${err.message}`);

      // Handle specific API error responses
      let errMsg = err.message;
      if (err.code === 403 || (err.response && err.response.status === 403)) {
        errMsg = 'Gmail API Quota Exceeded or Permission Denied';
      } else if (err.code === 401 || (err.response && err.response.status === 401)) {
        errMsg = 'Google OAuth Authorization Expired. Please reconnect your account.';
      }

      await db.insert('logs', {
        studentId: student.id,
        studentName: student.name,
        email: student.email,
        course: student.course,
        certificateId: student.certificateId,
        status: 'Failed',
        error: errMsg,
        provider: 'Gmail API',
        timestamp: new Date().toISOString()
      });

      throw new Error(errMsg);
    }
  }
}

module.exports = new GmailService();
