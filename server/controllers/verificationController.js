const db = require('../services/dbService');
const qrService = require('../services/qrCodeService');

exports.verifyCertificate = async (req, res, next) => {
  try {
    const { certId } = req.query;

    if (!certId) {
      return res.status(400).json({ success: false, error: 'Certificate ID is required for verification' });
    }

    const students = await db.getAll('students');
    const student = students.find(s => s.certificateId && s.certificateId.trim().toUpperCase() === certId.trim().toUpperCase());

    if (!student) {
      return res.status(404).json({
        success: false,
        verified: false,
        message: 'Invalid Certificate ID. No matching record found in official register.'
      });
    }

    const settings = await db.getSettings();
    const hash = qrService.generateCertificateHash(student.certificateId, student.name, student.course, student.date);

    res.json({
      success: true,
      verified: true,
      data: {
        certificateId: student.certificateId,
        studentName: student.name,
        course: student.course,
        issueDate: student.date,
        grade: student.grade || 'Passed',
        instructor: student.instructor || 'Authorized Signatory',
        organization: settings.orgName || 'Acme Academy',
        status: student.status,
        pdfUrl: student.certificateUrl || null,
        securityHash: hash
      }
    });
  } catch (err) {
    next(err);
  }
};
