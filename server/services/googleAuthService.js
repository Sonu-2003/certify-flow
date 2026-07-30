const { google } = require('googleapis');
const config = require('../config/env');
const db = require('./dbService');
const logger = require('./logService');

/**
 * Google OAuth 2.0 Authentication & Token Management Service
 */
class GoogleAuthService {
  createOAuth2Client() {
    const { clientId, clientSecret, redirectUri } = config.googleOAuth;
    if (!clientId || !clientSecret) {
      throw new Error('Google OAuth Client ID and Client Secret must be configured in environment variables');
    }
    return new google.auth.OAuth2(clientId, clientSecret, redirectUri);
  }

  /**
   * Generate Google OAuth consent screen URL
   */
  generateAuthUrl() {
    const oauth2Client = this.createOAuth2Client();
    const scopes = [
      'https://www.googleapis.com/auth/gmail.send',
      'https://www.googleapis.com/auth/userinfo.email',
      'https://www.googleapis.com/auth/userinfo.profile'
    ];

    return oauth2Client.generateAuthUrl({
      access_type: 'offline',
      prompt: 'consent', // Force refresh_token generation
      scope: scopes
    });
  }

  /**
   * Exchange authorization code for tokens and fetch user email
   */
  async handleOAuthCallback(code) {
    try {
      const oauth2Client = this.createOAuth2Client();
      const { tokens } = await oauth2Client.getToken(code);
      oauth2Client.setCredentials(tokens);

      // Fetch user profile email
      const oauth2 = google.oauth2({ version: 'v2', auth: oauth2Client });
      const userinfo = await oauth2.userinfo.get();
      const userEmail = userinfo.data.email;

      // Save tokens securely in settings database
      const settings = await db.getSettings();
      const updatedGoogleAuth = {
        connected: true,
        accountEmail: userEmail,
        accountName: userinfo.data.name || '',
        tokens: {
          access_token: tokens.access_token,
          refresh_token: tokens.refresh_token || (settings.googleAuth && settings.googleAuth.tokens ? settings.googleAuth.tokens.refresh_token : null),
          token_type: tokens.token_type,
          expiry_date: tokens.expiry_date
        },
        lastAuthTime: new Date().toISOString(),
        testVerified: false
      };

      await db.updateSettings({ googleAuth: updatedGoogleAuth });
      logger.info(`Google Account successfully authenticated: ${userEmail}`);

      return { success: true, email: userEmail };
    } catch (err) {
      logger.error(`Error exchanging OAuth code: ${err.message}`);
      throw err;
    }
  }

  /**
   * Get an authenticated OAuth2 client with auto-refresh persistence
   */
  async getAuthenticatedClient() {
    const settings = await db.getSettings();
    const gAuth = settings.googleAuth;

    if (!gAuth || !gAuth.connected || !gAuth.tokens) {
      throw new Error('Google Account is not connected. Please connect your Google Account in Settings first.');
    }

    const oauth2Client = this.createOAuth2Client();
    oauth2Client.setCredentials(gAuth.tokens);

    // Auto-save refreshed tokens when Google updates them
    oauth2Client.on('tokens', async (newTokens) => {
      logger.info('Google OAuth tokens automatically refreshed');
      const currentSettings = await db.getSettings();
      const updatedTokens = {
        ...currentSettings.googleAuth.tokens,
        ...newTokens
      };
      await db.updateSettings({
        googleAuth: {
          ...currentSettings.googleAuth,
          tokens: updatedTokens
        }
      });
    });

    return oauth2Client;
  }

  /**
   * Disconnect Google Account and clear tokens
   */
  async disconnectAccount() {
    const settings = await db.getSettings();
    if (settings.googleAuth && settings.googleAuth.tokens && settings.googleAuth.tokens.access_token) {
      try {
        const oauth2Client = this.createOAuth2Client();
        await oauth2Client.revokeToken(settings.googleAuth.tokens.access_token);
      } catch (err) {
        logger.warn(`Token revocation warning: ${err.message}`);
      }
    }

    await db.updateSettings({
      googleAuth: {
        connected: false,
        accountEmail: null,
        accountName: null,
        tokens: null,
        lastAuthTime: null,
        testVerified: false
      }
    });

    logger.info('Google Account disconnected.');
    return { success: true, message: 'Google Account disconnected' };
  }

  /**
   * Get current connection status info
   */
  async getAuthStatus() {
    const settings = await db.getSettings();
    const gAuth = settings.googleAuth || {};
    const logs = await db.getAll('logs', l => l.status === 'Sent');

    return {
      connected: !!gAuth.connected,
      accountEmail: gAuth.accountEmail || null,
      accountName: gAuth.accountName || null,
      lastAuthTime: gAuth.lastAuthTime || null,
      testVerified: !!gAuth.testVerified,
      emailsSentCount: logs.length,
      clientIdConfigured: !!config.googleOAuth.clientId
    };
  }
}

module.exports = new GoogleAuthService();
