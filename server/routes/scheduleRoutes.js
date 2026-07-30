const express = require('express');
const router = express.Router();
const scheduleController = require('../controllers/scheduleController');

router.get('/', scheduleController.getAllSchedules);
router.post('/', scheduleController.createSchedule);
router.put('/:id/toggle', scheduleController.toggleSchedule);
router.post('/:id/run', scheduleController.runScheduleNow);
router.delete('/:id', scheduleController.deleteSchedule);

module.exports = router;
