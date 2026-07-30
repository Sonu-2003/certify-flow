const path = require('path');
const dotenv = require('dotenv');

dotenv.config();

const ROOT_DIR = path.resolve(__dirname, '../../');

module.exports = {
  rootDir: ROOT_DIR,
  port: process.env.PORT || 3000,
  env: process.env.NODE_ENV || 'development',
  appName: process.env.APP_NAME || 'CertifyFlow',
  appUrl: process.env.APP_URL || `http://localhost:${process.env.PORT || 3000}`,
  hmacSecret: process.env.HMAC_SECRET || 'certifyflow_default_secret_key',
  
  googleOAuth: {
    clientId: process.env.GOOGLE_CLIENT_ID || '',
    clientSecret: process.env.GOOGLE_CLIENT_SECRET || '',
    redirectUri: process.env.GOOGLE_REDIRECT_URI || `http://localhost:${process.env.PORT || 3000}/api/v1/auth/google/callback`
  },
  
  paths: {
    uploads: path.join(ROOT_DIR, process.env.UPLOAD_DIR || 'uploads'),
    certificates: path.join(ROOT_DIR, process.env.CERTIFICATE_DIR || 'certificates'),
    exports: path.join(ROOT_DIR, process.env.EXPORT_DIR || 'exports'),
    data: path.join(ROOT_DIR, process.env.DATA_DIR || 'data'),
    logs: path.join(ROOT_DIR, 'server/logs'),
    client: path.join(ROOT_DIR, 'client')
  }
};
