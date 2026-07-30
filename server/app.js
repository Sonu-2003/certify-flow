const express = require('express');
const cors = require('cors');
const path = require('path');
const config = require('./config/env');
const logger = require('./services/logService');
const fileHelper = require('./utils/fileHelper');
const errorHandler = require('./middleware/errorHandler');
const { apiLimiter } = require('./middleware/rateLimiter');

const app = express();

// Ensure all required storage directories exist
fileHelper.ensureAppDirectories().then(() => {
  logger.info('Application storage directories verified.');
});

// Middleware
app.use(cors());
app.use(express.json({ limit: '20mb' }));
app.use(express.urlencoded({ extended: true, limit: '20mb' }));

// Rate Limiting
app.use('/api', apiLimiter);

// Serve Client SPA and Static Assets
app.use(express.static(config.paths.client));
app.use('/certificates', express.static(config.paths.certificates));
app.use('/uploads', express.static(config.paths.uploads));
app.use('/exports', express.static(config.paths.exports));

// API Health Endpoint
app.get('/api/v1/health', (req, res) => {
  res.status(200).json({
    status: 'online',
    appName: config.appName,
    timestamp: new Date().toISOString(),
    env: config.env,
    googleAuthConfigured: !!config.googleOAuth.clientId
  });
});

// Public Verification Portal Route
app.get('/verify', (req, res) => {
  res.sendFile(path.join(config.paths.client, 'html', 'verify.html'));
});

// API Routes
app.use('/api/v1/auth', require('./routes/authRoutes'));
app.use('/api/v1/students', require('./routes/studentRoutes'));
app.use('/api/v1/templates', require('./routes/templateRoutes'));
app.use('/api/v1/certificates', require('./routes/certificateRoutes'));
app.use('/api/v1/email', require('./routes/emailRoutes'));
app.use('/api/v1/logs', require('./routes/logRoutes'));
app.use('/api/v1/schedule', require('./routes/scheduleRoutes'));
app.use('/api/v1/verification', require('./routes/verificationRoutes'));
app.use('/api/v1/settings', require('./routes/settingsRoutes'));

// Fallback index.html for SPA Single-Page Navigation
app.get('*', (req, res) => {
  if (req.url.startsWith('/api')) {
    return res.status(404).json({ success: false, error: 'Endpoint not found' });
  }
  res.sendFile(path.join(config.paths.client, 'html', 'index.html'));
});

// Global Error Handler
app.use(errorHandler);

// Start HTTP Server
const PORT = config.port;
if (process.env.NODE_ENV !== 'test') {
  app.listen(PORT, () => {
    logger.info(`🚀 ${config.appName} Server running on ${config.appUrl}`);
  });
}

module.exports = app;
