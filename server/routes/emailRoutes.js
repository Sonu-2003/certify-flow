const express = require('express');
const router = express.Router();
const emailController = require('../controllers/emailController');

router.post('/send-batch', emailController.sendBatchEmails);
router.post('/send-test', emailController.sendTestEmail);

module.exports = router;
