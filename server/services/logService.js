const path = require('path');
const fs = require('fs-extra');
const winston = require('winston');
const config = require('../config/env');

// Ensure log directory exists
fs.ensureDirSync(config.paths.logs);

const logFormat = winston.format.combine(
  winston.format.timestamp({ format: 'YYYY-MM-DD HH:mm:ss' }),
  winston.format.errors({ stack: true }),
  winston.format.splat(),
  winston.format.json()
);

const consoleFormat = winston.format.combine(
  winston.format.colorize(),
  winston.format.timestamp({ format: 'HH:mm:ss' }),
  winston.format.printf(({ timestamp, level, message, stack }) => {
    return `[${timestamp}] ${level}: ${message}${stack ? `\n${stack}` : ''}`;
  })
);

const logger = winston.createLogger({
  level: config.env === 'production' ? 'info' : 'debug',
  format: logFormat,
  defaultMeta: { service: 'certify-flow-service' },
  transports: [
    new winston.transports.File({ 
      filename: path.join(config.paths.logs, 'error.log'), 
      level: 'error',
      maxsize: 5242880, // 5MB
      maxFiles: 5
    }),
    new winston.transports.File({ 
      filename: path.join(config.paths.logs, 'combined.log'),
      maxsize: 10485760, // 10MB
      maxFiles: 5
    }),
    new winston.transports.File({ 
      filename: path.join(config.paths.logs, 'audit.log'),
      level: 'info',
      maxsize: 10485760,
      maxFiles: 10
    })
  ]
});

// Always add console output in non-production or for clear CLI visibility
logger.add(new winston.transports.Console({
  format: consoleFormat
}));

module.exports = logger;
