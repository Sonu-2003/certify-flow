const rateLimit = require('express-rate-limit');

const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 500, // Limit each IP to 500 requests per windowMs
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    error: {
      message: 'Too many requests from this IP, please try again after 15 minutes.',
      statusCode: 429
    }
  }
});

const generateLimiter = rateLimit({
  windowMs: 60 * 1000, // 1 minute
  max: 50, // Limit batch generation triggers
  message: {
    success: false,
    error: {
      message: 'Certificate generation request rate limit exceeded. Please wait a minute.',
      statusCode: 429
    }
  }
});

module.exports = {
  apiLimiter,
  generateLimiter
};
