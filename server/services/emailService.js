const nodemailer = require('nodemailer');
const db = require('./dbService');
const templateEngine = require('./templateEngineService');
const logger = require('./logService');
const config = require('../config/env');

/**
 * Nodemailer Email Automation Service
 */
class EmailService {
  async createTransporter() {
    const settings = await db.getSettings();
    const smtp = settings.smtp || config.smtp;

    if (!smtp.user || !smtp.pass) {
      throw new Error('SMTP Credentials (user/pass) are missing in Settings');
    }

    return nodemailer.createTransport({
      host: smtp.host,
      port: smtp.port,
      secure: smtp.secure,
      auth: {
        user: smtp.user,
        pass: smtp.pass
      },
      tls: {
        rejectUnauthorized: false
      }
    });
  }

  async testConnection(customSmtp = null) {
    try {
      const settings = await db.getSettings();
      const smtp = customSmtp || settings.smtp || config.smtp;
      
      const transporter = nodemailer.createTransport({
        host: smtp.host,
        port: smtp.port,
        secure: smtp.secure,
        auth: { user: smtp.user, pass: smtp.pass },
        tls: { rejectUnauthorized: false }
      });

      await transporter.verify();
      return { success: true, message: 'SMTP connection successful' };
    } catch (err) {
      logger.error(`SMTP Test Connection Failed: ${err.message}`);
      return { success: false, error: err.message };
    }
  }

  /**
   * Send certificate email to single student
   */
  async sendCertificateEmail(student, pdfPath, emailOptions = {}) {
    try {
      const settings = await db.getSettings();
      const smtp = settings.smtp || config.smtp;
      const transporter = await this.createTransporter();

      const defaultSubject = 'Congratulations! Your {{COURSE}} Certificate';
      const defaultBody = `
        <div style="font-family: Arial, sans-serif; color: #333; line-height: 1.6;">
          <h2 style="color: #1e3a8a;">Dear {{NAME}},</h2>
          <p>Congratulations on successfully completing the <strong>{{COURSE}}</strong> course!</p>
          <p>Your official completion certificate (Certificate ID: <code>{{CERTIFICATE_ID}}</code>) is attached to this email as a high-resolution PDF document.</p>
          <br/>
          <p>Best regards,<br/><strong>${settings.orgName || 'CertifyFlow Team'}</strong></p>
        </div>
      `;

      const subjectTemplate = emailOptions.subject || defaultSubject;
      const bodyTemplate = emailOptions.body || defaultBody;

      const subject = templateEngine.renderEmailHtml(subjectTemplate, {
        NAME: student.name,
        COURSE: student.course,
        CERTIFICATE_ID: student.certificateId
      });

      const htmlBody = templateEngine.renderEmailHtml(bodyTemplate, {
        NAME: student.name,
        COURSE: student.course,
        CERTIFICATE_ID: student.certificateId,
        DATE: student.date
      });

      const mailOptions = {
        from: `"${smtp.fromName || 'CertifyFlow'}" <${smtp.fromAddress || smtp.user}>`,
        to: student.email,
        subject: subject,
        html: htmlBody,
        attachments: [
          {
            filename: `${student.name.replace(/\s+/g, '_')}_Certificate.pdf`,
            path: pdfPath
          }
        ]
      };

      const info = await transporter.sendMail(mailOptions);
      logger.info(`Email sent to ${student.email} [MessageID: ${info.messageId}]`);

      // Log success audit
      await db.insert('logs', {
        studentId: student.id,
        studentName: student.name,
        email: student.email,
        course: student.course,
        certificateId: student.certificateId,
        status: 'Sent',
        messageId: info.messageId,
        timestamp: new Date().toISOString()
      });

      return { success: true, messageId: info.messageId };
    } catch (err) {
      logger.error(`Failed to send email to ${student.email}: ${err.message}`);

      // Log failure audit
      await db.insert('logs', {
        studentId: student.id,
        studentName: student.name,
        email: student.email,
        course: student.course,
        certificateId: student.certificateId,
        status: 'Failed',
        error: err.message,
        timestamp: new Date().toISOString()
      });

      throw err;
    }
  }
}

module.exports = new EmailService();
