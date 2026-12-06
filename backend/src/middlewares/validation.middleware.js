import mongoose from 'mongoose';

export const isValidEmail = (email) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);

export const isValidPhone = (phone) => /^\d{10,}$/.test(phone?.toString().replace(/\D/g, '') || '');

export const isValidMarks = (marks) => marks >= 0 && marks <= 100;

export const isValidSemester = (semester) => {
  const v = typeof semester === 'string' ? Number.parseInt(semester.trim(), 10) : semester;
  return Number.isInteger(v) && v >= 1 && v <= 8;
};

export const isValidLength = (str, min = 3, max = 100) =>
  typeof str === 'string' && str.trim().length >= min && str.trim().length <= max;

export const isValidRollNumber = (rollNumber) =>
  typeof rollNumber === 'string' && rollNumber.trim().length >= 4 && rollNumber.trim().length <= 20;

export const validateStudent = (req, res, next) => {
  const { rollNumber, name, email, semester, branch, phone, address, section } = req.body;
  const errors = [];
  const isPartialUpdate = req.method === 'PUT' || req.method === 'PATCH';
  const semesterValue = typeof semester === 'string' ? Number.parseInt(semester.trim(), 10) : semester;

  if (!isPartialUpdate && !rollNumber) errors.push('Roll number is required');
  if (!isPartialUpdate && !name) errors.push('Name is required');
  if (!isPartialUpdate && !email) errors.push('Email is required');
  if (!isPartialUpdate && (semester === undefined || semester === null || semester === '')) errors.push('Semester is required');
  if (!isPartialUpdate && !branch) errors.push('Branch is required');
  if (!isPartialUpdate && !phone) errors.push('Phone is required');
  if (!isPartialUpdate && !section) errors.push('Section is required');

  if (rollNumber && !isValidRollNumber(rollNumber)) errors.push('Roll number must be 4-20 characters');
  if (name && !isValidLength(name, 3, 100)) errors.push('Name must be 3-100 characters');
  if (email && !isValidEmail(email)) errors.push('Invalid email format');
  if (semester !== undefined && !isValidSemester(semesterValue)) errors.push('Semester must be between 1 and 8');
  if (branch && !isValidLength(branch, 2, 50)) errors.push('Branch must be 2-50 characters');
  if (phone && !isValidPhone(phone)) errors.push('Phone must contain at least 10 digits');
  if (address && !isValidLength(address, 5, 200)) errors.push('Address must be 5-200 characters');
  if (section && !['A', 'B', 'C', 'D', 'E'].includes(section)) errors.push('Section must be one of A, B, C, D, E');

  if (errors.length > 0) return res.status(400).json({ success: false, message: 'Validation failed', errors });
  next();
};

export const validateTeacher = (req, res, next) => {
  const { name, email, password, department, phone } = req.body;
  const errors = [];

  if (!name) errors.push('Name is required');
  if (!email) errors.push('Email is required');
  if (req.method === 'POST' && !password) errors.push('Password is required');
  if (!department) errors.push('Department is required');

  if (name && !isValidLength(name, 3, 100)) errors.push('Name must be 3-100 characters');
  if (email && !isValidEmail(email)) errors.push('Invalid email format');
  if (password && !isValidLength(password, 6, 50)) errors.push('Password must be 6-50 characters');
  if (department && !isValidLength(department, 2, 100)) errors.push('Department must be 2-100 characters');
  if (phone && !isValidPhone(phone)) errors.push('Phone must contain at least 10 digits');

  if (errors.length > 0) return res.status(400).json({ success: false, message: 'Validation failed', errors });
  next();
};

export const validateUserRegistration = (req, res, next) => {
  const { name, email, password, role = 'teacher', department, semester } = req.body;
  const errors = [];
  const allowedRoles = ['admin', 'teacher', 'student'];
  // Accept semester as number or numeric string
  const semesterValue = semester !== undefined && semester !== null && semester !== ''
    ? Number(semester)
    : NaN;

  if (!name || String(name).trim().length < 2) errors.push('Full name must be at least 2 characters');
  if (!email) errors.push('Email is required');
  else if (!isValidEmail(email)) errors.push('Invalid email format');
  if (!password) errors.push('Password is required');
  else if (password.length < 6) errors.push('Password must be at least 6 characters');
  if (!allowedRoles.includes(role)) errors.push(`Role must be one of: ${allowedRoles.join(', ')}`);

  if (role === 'teacher') {
    if (!department) errors.push('Department is required for teachers');
    else if (!isValidLength(department, 2, 100)) errors.push('Department must be 2-100 characters');
  }
  if (role === 'student') {
    if (semester === undefined || semester === null || semester === '') errors.push('Semester is required for students');
    else if (!Number.isInteger(semesterValue) || semesterValue < 1 || semesterValue > 8) errors.push('Semester must be between 1 and 8');
  }

  if (errors.length > 0) return res.status(400).json({ success: false, message: 'Validation failed', errors });
  next();
};

export const validateResult = (req, res, next) => {
  const {
    student, studentId, subject, subjectId,
    semester, examType,
    sessionalMarks,
    internalMarks, putMarks,
    externalMarks, finalMarks,
    remarks,
  } = req.body;
  const errors = [];
  const isPartialUpdate = req.method === 'PUT' || req.method === 'PATCH';
  const semesterValue = typeof semester === 'string' ? Number.parseInt(semester.trim(), 10) : semester;
  const resolvedStudent = student || studentId;
  const resolvedSubject = subject || subjectId;
  // Accept putMarks as alias for internalMarks, finalMarks as alias for externalMarks
  const resolvedInternal = internalMarks ?? putMarks;
  const resolvedExternal = externalMarks ?? finalMarks;

  if (!isPartialUpdate && !resolvedStudent) errors.push('Student ID is required');
  if (!isPartialUpdate && !resolvedSubject) errors.push('Subject ID is required');
  if (!isPartialUpdate && semester === undefined) errors.push('Semester is required');
  if (!isPartialUpdate && sessionalMarks === undefined) errors.push('Sessional marks are required');
  if (!isPartialUpdate && resolvedInternal === undefined) errors.push('PUT/Internal marks are required');
  if (!isPartialUpdate && resolvedExternal === undefined) errors.push('Final/External marks are required');

  if (examType && !['Sessional', 'Final'].includes(examType)) errors.push('Exam type must be Sessional or Final');
  if (sessionalMarks !== undefined && (sessionalMarks < 0 || sessionalMarks > 20)) errors.push('Sessional marks must be between 0 and 20');
  if (resolvedInternal !== undefined && (resolvedInternal < 0 || resolvedInternal > 30)) errors.push('PUT marks must be between 0 and 30');
  if (resolvedExternal !== undefined && (resolvedExternal < 0 || resolvedExternal > 50)) errors.push('Final marks must be between 0 and 50');
  if (semester !== undefined && semester !== null && semester !== '' && !isValidSemester(semesterValue)) errors.push('Semester must be between 1 and 8');
  if (remarks && !isValidLength(remarks, 0, 300)) errors.push('Remarks must be 0-300 characters');

  if (errors.length > 0) return res.status(400).json({ success: false, message: 'Validation failed', errors });
  next();
};

export const validateAttendance = (req, res, next) => {
  const { student, studentId, subject, date, status, remarks, section } = req.body;
  const errors = [];

  if (!student && !studentId) errors.push('Student ID is required');
  if (!subject) errors.push('Subject ID is required');
  if (!date) errors.push('Date is required');
  if (!status) errors.push('Status is required');
  if (req.method === 'POST' && !section) errors.push('Section is required');

  const validStatuses = ['present', 'absent', 'leave'];
  if (status && !validStatuses.includes(status.toLowerCase())) errors.push(`Status must be one of: ${validStatuses.join(', ')}`);

  const validSections = ['A', 'B', 'C', 'D', 'E'];
  if (section && !validSections.includes(section)) errors.push(`Section must be one of: ${validSections.join(', ')}`);

  if (date && isNaN(new Date(date).getTime())) errors.push('Invalid date format');
  if (remarks && !isValidLength(remarks, 0, 200)) errors.push('Remarks must be 0-200 characters');

  if (errors.length > 0) return res.status(400).json({ success: false, message: 'Validation failed', errors });
  next();
};

export const validateAuthCredentials = (req, res, next) => {
  const { email, password } = req.body;
  const errors = [];

  if (!email) errors.push('Email is required');
  if (!password) errors.push('Password is required');
  if (email && !isValidEmail(email)) errors.push('Invalid email format');
  if (password && password.length < 6) errors.push('Password must be at least 6 characters');

  if (errors.length > 0) return res.status(400).json({ success: false, message: 'Validation failed', errors });
  next();
};

export const validateObjectId = (req, res, next) => {
  const id = req.params.id || req.params.studentId || req.params.subjectId;
  if (!id || !id.match(/^[0-9a-fA-F]{24}$/)) {
    return res.status(400).json({ success: false, message: 'Invalid ID format' });
  }
  next();
};

export const validateQueryParams = (req, res, next) => {
  const { semester, page, limit } = req.query;
  const errors = [];

  if (semester && !isValidSemester(parseInt(semester))) errors.push('Invalid semester in query');
  if (page && (isNaN(page) || parseInt(page) < 1)) errors.push('Page must be a positive number');
  if (limit && (isNaN(limit) || parseInt(limit) < 1 || parseInt(limit) > 100)) errors.push('Limit must be between 1 and 100');

  if (errors.length > 0) return res.status(400).json({ success: false, message: 'Invalid query parameters', errors });
  next();
};

export const sanitizeInput = (req, res, next) => {
  const sanitize = (str) => (typeof str !== 'string' ? str : str.replace(/[<>]/g, '').trim());
  const SKIP_SANITIZE = new Set(['password', 'confirmPassword', 'currentPassword', 'newPassword']);

  if (req.body) Object.keys(req.body).forEach((key) => {
    if (!SKIP_SANITIZE.has(key) && typeof req.body[key] === 'string') req.body[key] = sanitize(req.body[key]);
  });
  if (req.query) Object.keys(req.query).forEach((key) => {
    if (typeof req.query[key] === 'string') req.query[key] = sanitize(req.query[key]);
  });

  next();
};

export default {
  validateStudent, validateTeacher, validateUserRegistration,
  validateResult, validateAttendance, validateAuthCredentials,
  validateObjectId, validateQueryParams, sanitizeInput,
};
