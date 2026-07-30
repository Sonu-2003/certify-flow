const express = require('express');
const router = express.Router();
const logController = require('../controllers/logController');

router.get('/', logController.getAllLogs);
router.get('/dashboard-stats', logController.getDashboardStats);
router.delete('/', logController.clearLogs);

module.exports = router;
