const path = require('path');
const fs = require('fs-extra');
const config = require('../config/env');
const logger = require('../services/logService');

/**
 * File Helper Utilities
 */
async function ensureAppDirectories() {
  await fs.ensureDir(config.paths.uploads);
  await fs.ensureDir(config.paths.certificates);
  await fs.ensureDir(config.paths.exports);
  await fs.ensureDir(config.paths.data);
  await fs.ensureDir(config.paths.logs);
}

async function safeDelete(filePath) {
  try {
    if (await fs.pathExists(filePath)) {
      await fs.remove(filePath);
      return true;
    }
  } catch (err) {
    logger.error(`Failed to delete file ${filePath}: ${err.message}`);
  }
  return false;
}

function getCertificateFilePath(filename) {
  return path.join(config.paths.certificates, filename);
}

function getExportFilePath(filename) {
  return path.join(config.paths.exports, filename);
}

module.exports = {
  ensureAppDirectories,
  safeDelete,
  getCertificateFilePath,
  getExportFilePath
};
