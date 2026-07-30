const puppeteer = require('puppeteer');
const path = require('path');
const fs = require('fs-extra');
const config = require('../config/env');
const logger = require('./logService');

/**
 * High-DPI PDF Generation Engine via Puppeteer
 */
class PdfService {
  constructor() {
    this.browser = null;
  }

  async getBrowserInstance() {
    if (!this.browser || !this.browser.isConnected()) {
      logger.info('Launching new Puppeteer headless browser instance...');
      this.browser = await puppeteer.launch({
        headless: 'new',
        args: [
          '--no-sandbox',
          '--disable-setuid-sandbox',
          '--disable-dev-shm-usage',
          '--disable-gpu',
          '--font-render-hinting=medium'
        ]
      });
    }
    return this.browser;
  }

  /**
   * Generate PDF file from HTML string
   */
  async generatePdf(htmlContent, outputFilename, options = {}) {
    let page = null;
    try {
      const browser = await this.getBrowserInstance();
      page = await browser.newPage();

      const orientation = options.orientation || 'landscape';
      const pageSize = options.pageSize || 'A4';
      const isLandscape = orientation.toLowerCase() === 'landscape';

      // Set high DPI viewport
      await page.setViewport({
        width: isLandscape ? 1920 : 1080,
        height: isLandscape ? 1080 : 1920,
        deviceScaleFactor: 2
      });

      // Load HTML content
      await page.setContent(htmlContent, {
        waitUntil: ['load', 'networkidle0'],
        timeout: 30000
      });

      // Ensure directory exists
      await fs.ensureDir(config.paths.certificates);
      const pdfFilePath = path.join(config.paths.certificates, outputFilename);

      // Generate PDF
      await page.pdf({
        path: pdfFilePath,
        format: pageSize,
        landscape: isLandscape,
        printBackground: true,
        margin: { top: '0px', right: '0px', bottom: '0px', left: '0px' },
        preferCSSPageSize: true
      });

      logger.info(`PDF successfully generated: ${outputFilename}`);
      return {
        success: true,
        pdfPath: pdfFilePath,
        filename: outputFilename,
        relativeUrl: `/certificates/${outputFilename}`
      };
    } catch (err) {
      logger.error(`PDF generation failed for ${outputFilename}: ${err.message}`);
      throw err;
    } finally {
      if (page) {
        await page.close().catch(() => {});
      }
    }
  }

  async closeBrowser() {
    if (this.browser) {
      await this.browser.close().catch(() => {});
      this.browser = null;
    }
  }
}

module.exports = new PdfService();
