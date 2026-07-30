const express = require('express');
const router = express.Router();
const certificateController = require('../controllers/certificateController');

router.post('/preview', certificateController.previewCertificate);
router.post('/generate-single', certificateController.generateSingleCertificate);
router.post('/generate-bulk', certificateController.generateBulkCertificates);
router.get('/export-zip', certificateController.downloadZip);

module.exports = router;
