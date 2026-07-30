const express = require('express');
const router = express.Router();
const studentController = require('../controllers/studentController');

router.get('/', studentController.getAllStudents);
router.post('/', studentController.createStudent);
router.post('/import', studentController.importStudents);
router.put('/:id/status', studentController.updateStudentStatus);
router.delete('/:id', studentController.deleteStudent);
router.delete('/', studentController.clearAllStudents);

module.exports = router;
