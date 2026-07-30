const express = require('express');
const router = express.Router();
const settingsController = require('../controllers/settingsController');
const upload = require('../middleware/uploadMiddleware');

router.get('/', settingsController.getSettings);
router.put('/', settingsController.updateSettings);
router.post('/upload-asset', upload.single('asset'), settingsController.uploadAsset);
router.post('/upload-data', upload.single('file'), settingsController.uploadDataFile);
router.post('/sync-google-sheets', settingsController.syncGoogleSheets);

module.exports = router;
