const db = require('../services/dbService');

exports.getAllLogs = async (req, res, next) => {
  try {
    const { status, search } = req.query;
    let logs = await db.getAll('logs');

    if (status && status !== 'all') {
      logs = logs.filter(l => l.status && l.status.toLowerCase() === status.toLowerCase());
    }

    if (search) {
      const query = search.toLowerCase();
      logs = logs.filter(l =>
        (l.studentName && l.studentName.toLowerCase().includes(query)) ||
        (l.email && l.email.toLowerCase().includes(query)) ||
        (l.certificateId && l.certificateId.toLowerCase().includes(query)) ||
        (l.course && l.course.toLowerCase().includes(query))
      );
    }

    res.json({ success: true, count: logs.length, data: logs });
  } catch (err) {
    next(err);
  }
};

exports.clearLogs = async (req, res, next) => {
  try {
    await db.write('logs', []);
    res.json({ success: true, message: 'Audit logs cleared' });
  } catch (err) {
    next(err);
  }
};

exports.getDashboardStats = async (req, res, next) => {
  try {
    const students = await db.getAll('students');
    const logs = await db.getAll('logs');

    const totalStudents = students.length;
    const generated = students.filter(s => s.status === 'Generated' || s.status === 'Sent').length;
    const sent = students.filter(s => s.status === 'Sent').length;
    const failed = students.filter(s => s.status === 'Failed').length;

    const lastLog = logs[0] ? logs[0].timestamp : null;

    res.json({
      success: true,
      data: {
        totalStudents,
        certificatesGenerated: generated,
        emailsSent: sent,
        failedEmails: failed,
        lastRun: lastLog,
        recentActivity: logs.slice(0, 10)
      }
    });
  } catch (err) {
    next(err);
  }
};
