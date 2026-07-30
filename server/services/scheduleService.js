const cron = require('node-cron');
const db = require('./dbService');
const logger = require('./logService');
const dataImport = require('./dataImportService');
const gmailService = require('./gmailService');
const pdfService = require('./pdfService');
const templateEngine = require('./templateEngineService');

/**
 * Node-Cron Workflow Automation Scheduler
 */
class ScheduleService {
  constructor() {
    this.jobs = new Map();
  }

  async initScheduler() {
    const schedules = await db.getAll('schedules', s => s.enabled);
    schedules.forEach(schedule => this.startJob(schedule));
  }

  startJob(schedule) {
    if (this.jobs.has(schedule.id)) {
      this.jobs.get(schedule.id).stop();
    }

    try {
      const task = cron.schedule(schedule.cronExpression, async () => {
        logger.info(`Running scheduled workflow job: ${schedule.name} (${schedule.cronExpression})`);
        await this.executeWorkflow(schedule);
      });

      this.jobs.set(schedule.id, task);
      logger.info(`Scheduled job activated: ${schedule.name}`);
    } catch (err) {
      logger.error(`Failed to start cron schedule ${schedule.name}: ${err.message}`);
    }
  }

  stopJob(id) {
    if (this.jobs.has(id)) {
      this.jobs.get(id).stop();
      this.jobs.delete(id);
      logger.info(`Stopped cron schedule ID: ${id}`);
    }
  }

  async executeWorkflow(schedule) {
    try {
      // 1. Sync from Google Sheets if configured
      if (schedule.googleSheetId) {
        const importResult = await dataImport.fetchFromGoogleSheets(schedule.googleSheetId);
        if (importResult.success && importResult.students.length > 0) {
          await db.insertMany('students', importResult.students.map(s => ({
            ...s,
            status: 'Pending',
            certificateId: s.certificateId || `CERT-AUTO-${Date.now()}`
          })));
        }
      }

      // 2. Automatically generate and send certificates for pending students
      if (schedule.autoGenerateAndSend) {
        const pendingStudents = await db.getAll('students', s => s.status === 'Pending');
        if (pendingStudents.length === 0) return;

        const templates = await db.getAll('templates');
        const template = templates[0];
        const settings = await db.getSettings();

        for (const student of pendingStudents) {
          try {
            const certId = student.certificateId || `CERT-${Date.now()}`;
            const filename = `Certificate_${certId}_${student.name.replace(/\s+/g, '_')}.pdf`;
            const html = await templateEngine.renderCertificateHtml(
              template.htmlContent,
              { ...student, certificateId: certId },
              { orientation: template.orientation, pageSize: template.pageSize, orgName: settings.orgName }
            );

            const pdfResult = await pdfService.generatePdf(html, filename, { orientation: template.orientation });
            await gmailService.sendCertificateEmail(student, pdfResult.pdfPath);

            await db.updateById('students', student.id, {
              status: 'Sent',
              certificateUrl: pdfResult.relativeUrl,
              pdfPath: pdfResult.pdfPath,
              emailSentAt: new Date().toISOString()
            });
          } catch (err) {
            await db.updateById('students', student.id, { status: 'Failed', error: err.message });
          }
        }
      }

      await db.updateById('schedules', schedule.id, { lastRun: new Date().toISOString() });
    } catch (err) {
      logger.error(`Workflow execution error for schedule ${schedule.name}: ${err.message}`);
    }
  }
}

module.exports = new ScheduleService();
