const Handlebars = require('handlebars');
const qrService = require('./qrCodeService');
const logger = require('./logService');

/**
 * Certificate & Email Template Engine
 */
class TemplateEngineService {
  constructor() {
    this.registerHelpers();
  }

  registerHelpers() {
    Handlebars.registerHelper('uppercase', (str) => str ? String(str).toUpperCase() : '');
    Handlebars.registerHelper('formatDate', (str) => {
      if (!str) return new Date().toLocaleDateString();
      return new Date(str).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' });
    });
  }

  /**
   * Render complete HTML certificate document with styling wrapper
   */
  async renderCertificateHtml(templateHtml, studentData, options = {}) {
    try {
      const qrDataUrl = await qrService.generateQrCodeDataUrl(
        studentData.certificateId || 'PREVIEW',
        studentData.name || 'Sample Recipient',
        studentData.course || 'Sample Course',
        studentData.date || new Date().toISOString()
      );

      const qrHtml = `<img src="${qrDataUrl}" alt="Verification QR Code" class="cert-qr-img" style="width:110px; height:110px; display:inline-block;" />`;

      const context = {
        NAME: studentData.name || 'Student Name',
        COURSE: studentData.course || 'Course Name',
        DATE: studentData.date || new Date().toLocaleDateString(),
        GRADE: studentData.grade || 'Pass',
        CERTIFICATE_ID: studentData.certificateId || 'CERT-PREVIEW',
        INSTRUCTOR: studentData.instructor || 'Authorized Signatory',
        DURATION: studentData.duration || 'N/A',
        CUSTOM_FIELD: studentData.customField || '',
        QR_CODE: qrHtml,
        ORG_NAME: options.orgName || 'Acme Academy',
        LOGO_URL: options.orgLogo || '',
        SIGNATURE_URL: options.orgSignature || ''
      };

      const compiledTemplate = Handlebars.compile(templateHtml);
      const bodyHtml = compiledTemplate(context);

      const orientation = options.orientation || 'landscape';
      const pageSize = options.pageSize || 'A4';

      return this.wrapCertificateDocument(bodyHtml, orientation, pageSize);
    } catch (err) {
      logger.error(`Template engine rendering error: ${err.message}`);
      throw err;
    }
  }

  wrapCertificateDocument(innerBody, orientation = 'landscape', pageSize = 'A4') {
    const isLandscape = orientation.toLowerCase() === 'landscape';
    const pageWidth = isLandscape ? '1122px' : '794px';
    const pageHeight = isLandscape ? '794px' : '1122px';

    return `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <title>Certificate</title>
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Cinzel:wght@500;700;900&family=Montserrat:wght@300;400;600;700&family=Great+Vibes&display=swap" rel="stylesheet">
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body {
      background: #f8fafc;
      font-family: 'Montserrat', sans-serif;
      display: flex;
      justify-content: center;
      align-items: center;
      min-height: 100vh;
      -webkit-print-color-adjust: exact;
      color-adjust: exact;
    }
    @page {
      size: ${pageSize} ${orientation};
      margin: 0;
    }
    .cert-card {
      width: ${pageWidth};
      height: ${pageHeight};
      background: #ffffff;
      padding: 40px;
      position: relative;
      overflow: hidden;
      display: flex;
      flex-direction: column;
      box-shadow: 0 20px 40px rgba(0,0,0,0.1);
    }
    .cert-border {
      border: 8px double #1e293b;
      height: 100%;
      padding: 30px;
      position: relative;
      display: flex;
      flex-direction: column;
      justify-content: space-between;
    }
    .cert-inner {
      text-align: center;
      display: flex;
      flex-direction: column;
      justify-content: space-between;
      height: 100%;
    }
    .cert-header {
      margin-top: 20px;
    }
    .cert-title {
      font-family: 'Cinzel', serif;
      font-size: 38px;
      font-weight: 700;
      color: #0f172a;
      letter-spacing: 4px;
      text-transform: uppercase;
    }
    .cert-subtitle {
      font-size: 14px;
      letter-spacing: 3px;
      color: #64748b;
      margin-top: 10px;
      font-weight: 600;
    }
    .cert-recipient {
      font-family: 'Great Vibes', cursive;
      font-size: 64px;
      color: #1e3a8a;
      margin: 25px 0 10px;
    }
    .cert-body {
      font-size: 16px;
      color: #334155;
      line-height: 1.6;
      max-width: 800px;
      margin: 0 auto;
    }
    .cert-course {
      font-family: 'Cinzel', serif;
      font-size: 24px;
      font-weight: 700;
      color: #0f172a;
      margin: 10px 0;
    }
    .cert-footer {
      display: flex;
      justify-content: space-between;
      align-items: flex-end;
      margin-bottom: 10px;
      padding: 0 20px;
    }
    .cert-col {
      text-align: center;
      min-width: 180px;
    }
    .cert-val {
      font-weight: 600;
      color: #0f172a;
      font-size: 16px;
      border-bottom: 2px solid #94a3b8;
      padding-bottom: 5px;
      margin-bottom: 5px;
    }
    .cert-lbl {
      font-size: 12px;
      color: #64748b;
      text-transform: uppercase;
      letter-spacing: 1px;
    }
    .cert-qr-box {
      display: flex;
      flex-direction: column;
      align-items: center;
    }
  </style>
</head>
<body>
  ${innerBody}
</body>
</html>`.trim();
  }

  renderEmailHtml(templateText, context) {
    const compiled = Handlebars.compile(templateText);
    return compiled(context);
  }
}

module.exports = new TemplateEngineService();
