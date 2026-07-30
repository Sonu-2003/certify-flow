const express = require('express');
const router = express.Router();
const authController = require('../controllers/authController');

router.get('/google/url', authController.getGoogleAuthUrl);
router.get('/google/callback', authController.handleGoogleCallback);
router.post('/google/disconnect', authController.disconnectGoogleAccount);
router.get('/google/status', authController.getGoogleAuthStatus);

module.exports = router;
