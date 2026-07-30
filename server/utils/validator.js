/**
 * Input & Data Validator Helpers
 */

function isValidEmail(email) {
  if (!email || typeof email !== 'string') return false;
  const re = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
  return re.test(email.trim());
}

function sanitizeStudentData(studentRow) {
  return {
    name: studentRow.name ? String(studentRow.name).trim() : '',
    email: studentRow.email ? String(studentRow.email).trim().toLowerCase() : '',
    course: studentRow.course ? String(studentRow.course).trim() : 'General Certification',
    date: studentRow.date ? String(studentRow.date).trim() : new Date().toLocaleDateString(),
    grade: studentRow.grade ? String(studentRow.grade).trim() : 'Passed',
    certificateId: studentRow.certificateId ? String(studentRow.certificateId).trim() : '',
    instructor: studentRow.instructor ? String(studentRow.instructor).trim() : '',
    duration: studentRow.duration ? String(studentRow.duration).trim() : '',
    customField: studentRow.customField ? String(studentRow.customField).trim() : ''
  };
}

function validateStudentBatch(students) {
  const errors = [];
  const validStudents = [];
  const seenEmails = new Set();
  const seenCertIds = new Set();

  students.forEach((s, idx) => {
    const rowNum = idx + 1;
    const sanitized = sanitizeStudentData(s);

    if (!sanitized.name) {
      errors.push({ row: rowNum, message: 'Missing Student Name' });
      return;
    }

    if (!sanitized.email || !isValidEmail(sanitized.email)) {
      errors.push({ row: rowNum, message: `Invalid Email: ${sanitized.email || 'Empty'}` });
      return;
    }

    validStudents.push(sanitized);
  });

  return {
    isValid: errors.length === 0,
    validStudents,
    errors,
    totalReceived: students.length,
    validCount: validStudents.length
  };
}

module.exports = {
  isValidEmail,
  sanitizeStudentData,
  validateStudentBatch
};
