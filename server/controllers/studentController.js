const db = require('../services/dbService');
const logger = require('../services/logService');
const { validateStudentBatch } = require('../utils/validator');

exports.getAllStudents = async (req, res, next) => {
  try {
    const students = await db.getAll('students');
    res.json({ success: true, count: students.length, data: students });
  } catch (err) {
    next(err);
  }
};

exports.createStudent = async (req, res, next) => {
  try {
    const student = await db.insert('students', {
      ...req.body,
      status: req.body.status || 'Pending'
    });
    res.status(201).json({ success: true, data: student });
  } catch (err) {
    next(err);
  }
};

exports.importStudents = async (req, res, next) => {
  try {
    const { students } = req.body;
    if (!Array.isArray(students) || students.length === 0) {
      return res.status(400).json({ success: false, error: 'No student data provided' });
    }

    const validation = validateStudentBatch(students);
    const preparedStudents = validation.validStudents.map(s => ({
      ...s,
      status: 'Pending',
      certificateId: s.certificateId || `CERT-${Date.now()}-${Math.floor(1000 + Math.random() * 9000)}`
    }));

    const saved = await db.insertMany('students', preparedStudents);
    logger.info(`Imported ${saved.length} students into system database.`);

    res.json({
      success: true,
      importedCount: saved.length,
      errors: validation.errors,
      data: saved
    });
  } catch (err) {
    next(err);
  }
};

exports.updateStudentStatus = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { status, certificateUrl, pdfPath, emailSentAt, error } = req.body;

    const updated = await db.updateById('students', id, {
      ...(status && { status }),
      ...(certificateUrl && { certificateUrl }),
      ...(pdfPath && { pdfPath }),
      ...(emailSentAt && { emailSentAt }),
      ...(error !== undefined && { error })
    });

    if (!updated) {
      return res.status(404).json({ success: false, error: 'Student record not found' });
    }

    res.json({ success: true, data: updated });
  } catch (err) {
    next(err);
  }
};

exports.deleteStudent = async (req, res, next) => {
  try {
    const { id } = req.params;
    const deleted = await db.deleteById('students', id);
    if (!deleted) {
      return res.status(404).json({ success: false, error: 'Student record not found' });
    }
    res.json({ success: true, message: 'Student record deleted' });
  } catch (err) {
    next(err);
  }
};

exports.clearAllStudents = async (req, res, next) => {
  try {
    await db.write('students', []);
    res.json({ success: true, message: 'All student records cleared' });
  } catch (err) {
    next(err);
  }
};
