const XLSX = require('xlsx');
const fs = require('fs-extra');
const { google } = require('googleapis');
const logger = require('./logService');
const { validateStudentBatch } = require('../utils/validator');
const db = require('./dbService');

/**
 * Multi-Format Data Import Engine (Excel, CSV & Google Sheets)
 */
class DataImportService {
  /**
   * Parse uploaded Excel or CSV file
   */
  async parseFile(filePath, customColumnMap = {}) {
    try {
      const workbook = XLSX.readFile(filePath);
      const sheetName = workbook.SheetNames[0];
      const worksheet = workbook.Sheets[sheetName];
      const rawRows = XLSX.utils.sheet_to_json(worksheet, { defval: '' });

      if (rawRows.length === 0) {
        return { success: false, error: 'The uploaded file is empty' };
      }

      const mappedStudents = rawRows.map(row => this.normalizeRow(row, customColumnMap));
      const validation = validateStudentBatch(mappedStudents);

      return {
        success: true,
        totalRows: rawRows.length,
        validCount: validation.validCount,
        students: validation.validStudents,
        errors: validation.errors
      };
    } catch (err) {
      logger.error(`Error parsing file ${filePath}: ${err.message}`);
      return { success: false, error: `File Parse Error: ${err.message}` };
    }
  }

  /**
   * Fetch data from Google Sheets API
   */
  async fetchFromGoogleSheets(sheetId, range = 'Sheet1!A1:Z1000') {
    try {
      const settings = await db.getSettings();
      const gConfig = settings.google || {};

      if (!gConfig.serviceAccountEmail || !gConfig.privateKey) {
        throw new Error('Google Sheets API credentials (service account email/private key) are not configured');
      }

      const auth = new google.auth.JWT(
        gConfig.serviceAccountEmail,
        null,
        gConfig.privateKey,
        ['https://www.googleapis.com/auth/spreadsheets.readonly']
      );

      const sheets = google.sheets({ version: 'v4', auth });
      const response = await sheets.spreadsheets.values.get({
        spreadsheetId: sheetId || gConfig.sheetId,
        range
      });

      const rows = response.data.values;
      if (!rows || rows.length < 2) {
        return { success: false, error: 'Google Sheet contains no data or missing headers' };
      }

      const headers = rows[0].map(h => String(h).trim());
      const dataRows = rows.slice(1);

      const parsedObjects = dataRows.map(row => {
        const obj = {};
        headers.forEach((h, idx) => {
          obj[h] = row[idx] ? String(row[idx]).trim() : '';
        });
        return obj;
      });

      const mappedStudents = parsedObjects.map(row => this.normalizeRow(row));
      const validation = validateStudentBatch(mappedStudents);

      return {
        success: true,
        totalRows: parsedObjects.length,
        validCount: validation.validCount,
        students: validation.validStudents,
        errors: validation.errors
      };
    } catch (err) {
      logger.error(`Google Sheets sync failed: ${err.message}`);
      return { success: false, error: err.message };
    }
  }

  /**
   * Normalize arbitrary column names to canonical schema
   */
  normalizeRow(row, customMap = {}) {
    const findValue = (possibleKeys) => {
      for (const k of possibleKeys) {
        if (row[k] !== undefined && row[k] !== '') return row[k];
      }
      return '';
    };

    return {
      name: customMap.name ? row[customMap.name] : findValue(['Student Name', 'Full Name', 'Name', 'student_name', 'name']),
      email: customMap.email ? row[customMap.email] : findValue(['Email', 'Email Address', 'Student Email', 'email']),
      course: customMap.course ? row[customMap.course] : findValue(['Course', 'Course Name', 'Workshop', 'course']),
      date: customMap.date ? row[customMap.date] : findValue(['Completion Date', 'Date', 'Issue Date', 'date']),
      grade: customMap.grade ? row[customMap.grade] : findValue(['Grade', 'Score', 'Result', 'grade']),
      certificateId: customMap.certificateId ? row[customMap.certificateId] : findValue(['Certificate ID', 'Cert ID', 'ID', 'certificate_id']),
      instructor: customMap.instructor ? row[customMap.instructor] : findValue(['Instructor', 'Signatory', 'Teacher', 'instructor']),
      duration: customMap.duration ? row[customMap.duration] : findValue(['Duration', 'Hours', 'duration']),
      customField: customMap.customField ? row[customMap.customField] : findValue(['Custom Field', 'Notes', 'Remarks', 'custom_field'])
    };
  }
}

module.exports = new DataImportService();
