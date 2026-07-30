const db = require('../services/dbService');
const dataImport = require('../services/dataImportService');
const upload = require('../middleware/uploadMiddleware');

exports.getSettings = async (req, res, next) => {
  try {
    const settings = await db.getSettings();
    // Mask sensitive passwords in output
    const safeSettings = {
      ...settings,
      smtp: {
        ...settings.smtp,
        pass: settings.smtp && settings.smtp.pass ? '••••••••••••' : ''
      }
    };
    res.json({ success: true, data: safeSettings });
  } catch (err) {
    next(err);
  }
};

exports.updateSettings = async (req, res, next) => {
  try {
    const current = await db.getSettings();
    const payload = req.body;

    // If password was submitted as masked dots, keep original
    if (payload.smtp && payload.smtp.pass === '••••••••••••') {
      payload.smtp.pass = current.smtp ? current.smtp.pass : '';
    }

    const updated = await db.updateSettings(payload);
    res.json({ success: true, message: 'Settings saved successfully', data: updated });
  } catch (err) {
    next(err);
  }
};

exports.uploadAsset = async (req, res, next) => {
  try {
    if (!req.file) {
      return res.status(400).json({ success: false, error: 'No image asset uploaded' });
    }
    const relativeUrl = `/uploads/${req.file.filename}`;
    res.json({ success: true, assetUrl: relativeUrl, filename: req.file.filename });
  } catch (err) {
    next(err);
  }
};

exports.uploadDataFile = async (req, res, next) => {
  try {
    if (!req.file) {
      return res.status(400).json({ success: false, error: 'No Excel/CSV file uploaded' });
    }

    const customMap = req.body.columnMap ? JSON.parse(req.body.columnMap) : {};
    const parseResult = await dataImport.parseFile(req.file.path, customMap);

    res.json(parseResult);
  } catch (err) {
    next(err);
  }
};

exports.syncGoogleSheets = async (req, res, next) => {
  try {
    const { sheetId, range } = req.body;
    const result = await dataImport.fetchFromGoogleSheets(sheetId, range);
    res.json(result);
  } catch (err) {
    next(err);
  }
};
