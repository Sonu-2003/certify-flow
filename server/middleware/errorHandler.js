const logger = require('../services/logService');

function errorHandler(err, req, res, next) {
  logger.error(`API Error [${req.method} ${req.url}]: ${err.message}`, { stack: err.stack });

  const statusCode = err.statusCode || err.status || 500;
  
  res.status(statusCode).json({
    success: false,
    error: {
      message: err.message || 'Internal Server Error',
      details: err.details || null,
      statusCode
    }
  });
}

module.exports = errorHandler;
