const QRCode = require('qrcode');
const crypto = require('crypto');
const config = require('../config/env');
const logger = require('./logService');

/**
 * QR Code & Verification Signature Generator
 */
class QrCodeService {
  generateCertificateHash(certId, studentName, course, date) {
    const dataStr = `${certId}:${studentName}:${course}:${date}`;
    return crypto.createHmac('sha256', config.hmacSecret).update(dataStr).digest('hex');
  }

  async generateQrCodeDataUrl(certId, studentName, course, date) {
    try {
      const verifyUrl = `${config.appUrl}/verify?certId=${encodeURIComponent(certId)}`;
      
      const qrDataUrl = await QRCode.toDataURL(verifyUrl, {
        errorCorrectionLevel: 'H',
        type: 'image/png',
        margin: 1,
        width: 150,
        color: {
          dark: '#0f172a',
          light: '#ffffff'
        }
      });
      return qrDataUrl;
    } catch (err) {
      logger.error(`QR Code generation error for Cert ${certId}: ${err.message}`);
      return '';
    }
  }

  async generateQrCodeSvg(certId) {
    try {
      const verifyUrl = `${config.appUrl}/verify?certId=${encodeURIComponent(certId)}`;
      return await QRCode.toString(verifyUrl, { type: 'svg', margin: 1 });
    } catch (err) {
      logger.error(`QR Code SVG error: ${err.message}`);
      return '';
    }
  }
}

module.exports = new QrCodeService();
