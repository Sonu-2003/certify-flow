const db = require('../services/dbService');
const scheduleService = require('../services/scheduleService');

exports.getAllSchedules = async (req, res, next) => {
  try {
    const schedules = await db.getAll('schedules');
    res.json({ success: true, count: schedules.length, data: schedules });
  } catch (err) {
    next(err);
  }
};

exports.createSchedule = async (req, res, next) => {
  try {
    const newSchedule = await db.insert('schedules', {
      name: req.body.name || 'Daily Auto-Sync',
      cronExpression: req.body.cronExpression || '0 0 * * *', // Every midnight
      enabled: req.body.enabled !== undefined ? req.body.enabled : true,
      googleSheetId: req.body.googleSheetId || '',
      autoGenerateAndSend: req.body.autoGenerateAndSend || true,
      lastRun: null
    });

    if (newSchedule.enabled) {
      scheduleService.startJob(newSchedule);
    }

    res.status(201).json({ success: true, data: newSchedule });
  } catch (err) {
    next(err);
  }
};

exports.toggleSchedule = async (req, res, next) => {
  try {
    const { id } = req.params;
    const schedule = await db.getById('schedules', id);
    if (!schedule) {
      return res.status(404).json({ success: false, error: 'Schedule not found' });
    }

    const updated = await db.updateById('schedules', id, { enabled: !schedule.enabled });
    if (updated.enabled) {
      scheduleService.startJob(updated);
    } else {
      scheduleService.stopJob(id);
    }

    res.json({ success: true, data: updated });
  } catch (err) {
    next(err);
  }
};

exports.deleteSchedule = async (req, res, next) => {
  try {
    const { id } = req.params;
    scheduleService.stopJob(id);
    await db.deleteById('schedules', id);
    res.json({ success: true, message: 'Schedule deleted' });
  } catch (err) {
    next(err);
  }
};

exports.runScheduleNow = async (req, res, next) => {
  try {
    const { id } = req.params;
    const schedule = await db.getById('schedules', id);
    if (!schedule) {
      return res.status(404).json({ success: false, error: 'Schedule not found' });
    }

    scheduleService.executeWorkflow(schedule);
    res.json({ success: true, message: 'Scheduled workflow triggered manually' });
  } catch (err) {
    next(err);
  }
};
