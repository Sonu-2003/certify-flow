const path = require('path');
const fs = require('fs-extra');
const config = require('../config/env');
const logger = require('./logService');

/**
 * JSON Database Service (Atomic Storage Engine)
 * Implements Repository Pattern for zero-downtime migration to SQLite/Postgres/MongoDB.
 */
class JsonDbService {
  constructor() {
    this.dataDir = config.paths.data;
    this.collections = ['students', 'templates', 'logs', 'settings', 'schedules'];
    this.init();
  }

  init() {
    fs.ensureDirSync(this.dataDir);

    // Initial default settings
    const defaultSettings = {
      orgName: 'Acme Academy',
      orgLogo: '',
      orgSignature: '',
      smtp: config.smtp,
      google: config.google,
      defaultTemplateId: 'default-landscape',
      theme: 'dark'
    };

    this.collections.forEach(col => {
      const filePath = this.getFilePath(col);
      if (!fs.existsSync(filePath)) {
        if (col === 'settings') {
          fs.writeJsonSync(filePath, defaultSettings, { spaces: 2 });
        } else {
          fs.writeJsonSync(filePath, [], { spaces: 2 });
        }
        logger.info(`Initialized DB collection: ${col}.json`);
      }
    });
  }

  getFilePath(collectionName) {
    return path.join(this.dataDir, `${collectionName}.json`);
  }

  /**
   * Atomic read from collection file
   */
  async read(collectionName) {
    const filePath = this.getFilePath(collectionName);
    try {
      if (!await fs.pathExists(filePath)) {
        return collectionName === 'settings' ? {} : [];
      }
      return await fs.readJson(filePath);
    } catch (err) {
      logger.error(`Error reading DB collection ${collectionName}: ${err.message}`);
      return collectionName === 'settings' ? {} : [];
    }
  }

  /**
   * Atomic write to collection file using temp file write + rename
   */
  async write(collectionName, data) {
    const filePath = this.getFilePath(collectionName);
    const tempPath = `${filePath}.tmp.${Date.now()}`;
    try {
      await fs.writeJson(tempPath, data, { spaces: 2 });
      await fs.move(tempPath, filePath, { overwrite: true });
      return true;
    } catch (err) {
      logger.error(`Error writing DB collection ${collectionName}: ${err.message}`);
      if (await fs.pathExists(tempPath)) {
        await fs.remove(tempPath);
      }
      throw err;
    }
  }

  // --- Collection Specific Repository Methods ---

  async getAll(collectionName, filterFn = null) {
    const items = await this.read(collectionName);
    if (typeof filterFn === 'function') {
      return items.filter(filterFn);
    }
    return items;
  }

  async getById(collectionName, id) {
    const items = await this.read(collectionName);
    return items.find(item => item.id === id);
  }

  async insert(collectionName, item) {
    const items = await this.read(collectionName);
    const newItem = {
      id: item.id || require('uuid').v4(),
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      ...item
    };
    items.unshift(newItem);
    await this.write(collectionName, items);
    return newItem;
  }

  async insertMany(collectionName, newItems) {
    const items = await this.read(collectionName);
    const timestamp = new Date().toISOString();
    const formatted = newItems.map(item => ({
      id: item.id || require('uuid').v4(),
      createdAt: item.createdAt || timestamp,
      updatedAt: timestamp,
      ...item
    }));
    items.unshift(...formatted);
    await this.write(collectionName, items);
    return formatted;
  }

  async updateById(collectionName, id, updates) {
    const items = await this.read(collectionName);
    const index = items.findIndex(item => item.id === id);
    if (index === -1) return null;

    items[index] = {
      ...items[index],
      ...updates,
      updatedAt: new Date().toISOString()
    };

    await this.write(collectionName, items);
    return items[index];
  }

  async deleteById(collectionName, id) {
    let items = await this.read(collectionName);
    const initialLen = items.length;
    items = items.filter(item => item.id !== id);
    if (items.length !== initialLen) {
      await this.write(collectionName, items);
      return true;
    }
    return false;
  }

  async getSettings() {
    return await this.read('settings');
  }

  async updateSettings(newSettings) {
    const current = await this.getSettings();
    const updated = {
      ...current,
      ...newSettings,
      updatedAt: new Date().toISOString()
    };
    await this.write('settings', updated);
    return updated;
  }
}

module.exports = new JsonDbService();
