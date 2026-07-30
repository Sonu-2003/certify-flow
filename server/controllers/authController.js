const googleAuth = require('../services/googleAuthService');
const logger = require('../services/logService');

exports.getGoogleAuthUrl = async (req, res, next) => {
  try {
    const url = googleAuth.generateAuthUrl();
    res.json({ success: true, authUrl: url });
  } catch (err) {
    next(err);
  }
};

exports.handleGoogleCallback = async (req, res, next) => {
  try {
    const { code, error } = req.query;

    if (error) {
      logger.error(`User denied Google OAuth access: ${error}`);
      return res.redirect('/?oauth=denied');
    }

    if (!code) {
      return res.redirect('/?oauth=missing_code');
    }

    await googleAuth.handleOAuthCallback(code);
    res.redirect('/?oauth=success');
  } catch (err) {
    logger.error(`OAuth callback error: ${err.message}`);
    res.redirect(`/?oauth=error&msg=${encodeURIComponent(err.message)}`);
  }
};

exports.disconnectGoogleAccount = async (req, res, next) => {
  try {
    const result = await googleAuth.disconnectAccount();
    res.json(result);
  } catch (err) {
    next(err);
  }
};

exports.getGoogleAuthStatus = async (req, res, next) => {
  try {
    const status = await googleAuth.getAuthStatus();
    res.json({ success: true, data: status });
  } catch (err) {
    next(err);
  }
};
