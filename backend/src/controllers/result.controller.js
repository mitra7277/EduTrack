import PDFDocument from 'pdfkit';
import Result, { calculateResultMetrics } from '../models/Result.model.js';
import Student from '../models/Student.model.js';
import Subject from '../models/Subject.model.js';
import { calculateCGPA, calculateSemesterGPA } from '../utils/calculateCGPA.js';

const RESULT_POPULATION = [
  { path: 'student', select: 'name rollNumber email branch semester section gpa cgpa' },
  {
    path: 'subject',
    select: 'subjectCode subjectName semester branch credits teacher',
    populate: { path: 'teacher', select: 'name email department' },
  },
  { path: 'createdBy', select: 'name email role' },
];

const parseNumber = (value) => {
  if (value === undefined || value === null || value === '') return undefined;
  const parsed = Number(value);
  return Number.isNaN(parsed) ? undefined : parsed;
};

const resolveStudentId = (body) => body.student || body.studentId;
const resolveSubjectId = (body) => body.subject || body.subjectId;

const buildResultPayload = (body, req, { partial = false } = {}) => {
  const payload = {};
  const student = resolveStudentId(body);
  const subject = resolveSubjectId(body);

  if (!partial || student !== undefined) payload.student = student;
  if (!partial || subject !== undefined) payload.subject = subject;

  const semester = parseNumber(body.semester);
  if (!partial || semester !== undefined) payload.semester = semester;

  if (!partial || body.examType !== undefined) payload.examType = body.examType || 'Final';

  const sessionalMarks = parseNumber(body.sessionalMarks);
  if (!partial || sessionalMarks !== undefined) payload.sessionalMarks = sessionalMarks;

  // Accept putMarks as alias for internalMarks
  const internalMarks = parseNumber(body.internalMarks ?? body.putMarks);
  if (!partial || internalMarks !== undefined) payload.internalMarks = internalMarks;

  // Accept finalMarks as alias for externalMarks
  const externalMarks = parseNumber(body.externalMarks ?? body.finalMarks);
  if (!partial || externalMarks !== undefined) payload.externalMarks = externalMarks;

  if (!partial || body.remarks !== undefined) payload.remarks = body.remarks || '';

  if (!partial && req?.user?._id) {
    payload.createdBy = req.user._id;
  }

  return payload;
};

const validateReferences = async ({ student, subject }) => {
  const [studentDoc, subjectDoc] = await Promise.all([
    student ? Student.findById(student).lean() : null,
    subject ? Subject.findById(subject).lean() : null,
  ]);

  if (student && !studentDoc) {
    return { status: 404, message: 'Student not found' };
  }

  if (subject && !subjectDoc) {
    return { status: 404, message: 'Subject not found' };
  }

  return { studentDoc, subjectDoc };
};

const getDuplicateConflict = async ({ student, subject, examType, semester, excludeId }) => {
  if (!student || !subject || !examType || semester === undefined) return null;

  const existingResult = await Result.findOne({
    student,
    subject,
    examType,
    semester,
    ...(excludeId ? { _id: { $ne: excludeId } } : {}),
  }).lean();

  if (existingResult) {
    return 'Marks already exist for this student, subject, exam type, and semester.';
  }

  return null;
};

const recalculateStudentMetrics = async (studentId) => {
  const student = await Student.findById(studentId).lean();
  if (!student) return { cgpa: 0, gpa: 0 };

  const [cgpa, gpa] = await Promise.all([
    calculateCGPA(studentId),
    calculateSemesterGPA(studentId, student.semester),
  ]);

  await Student.findByIdAndUpdate(studentId, { cgpa, gpa }, { new: false });

  return { cgpa, gpa };
};

const buildStudentPdfSummary = (results) => {
  const total = results.reduce((sum, result) => sum + (result.totalMarks || 0), 0);
  const average = results.length ? total / results.length : 0;
  const passCount = results.filter((result) => result.grade !== 'Fail').length;
  const failCount = results.length - passCount;

  return {
    total,
    average: Number(average.toFixed(2)),
    percentage: Number(average.toFixed(2)),
    passCount,
    failCount,
  };
};

const getRequestStudentId = (req) => req.user?.studentId || req.user?._id || req.user?.id || null;

export const addResult = async (req, res) => {
  try {
    console.log('[results.add] Incoming payload:', req.body);
    const payload = buildResultPayload(req.body, req);
    const referenceCheck = await validateReferences(payload);

    if (referenceCheck.status) {
      return res.status(referenceCheck.status).json({ success: false, message: referenceCheck.message });
    }

    const duplicateConflict = await getDuplicateConflict(payload);
    if (duplicateConflict) {
      return res.status(409).json({ success: false, message: duplicateConflict });
    }

    console.log('[results.add] Normalized payload before save:', payload);
    const result = await Result.create(payload);
    await recalculateStudentMetrics(result.student);
    const populatedResult = await Result.findById(result._id).populate(RESULT_POPULATION);
    console.log('[results.add] Saved result:', populatedResult?._id?.toString());

    res.status(201).json({
      success: true,
      message: 'Marks saved successfully',
      result: populatedResult,
    });
  } catch (error) {
    console.error('[results.add] Failed to save result:', error);
    res.status(500).json({
      success: false,
      message: error.message || 'Failed to save marks',
    });
  }
};

export const bulkImportResults = async (req, res) => {
  try {
    const records = Array.isArray(req.body?.results) ? req.body.results : [];

    if (records.length === 0) {
      return res.status(400).json({ success: false, message: 'Please provide at least one result record' });
    }

    const createdResults = [];
    const failedRecords = [];
    const touchedStudents = new Set();

    for (const [index, record] of records.entries()) {
      try {
        const payload = buildResultPayload(record, req);
        const referenceCheck = await validateReferences(payload);

        if (referenceCheck.status) {
          throw new Error(referenceCheck.message);
        }

        const duplicateConflict = await getDuplicateConflict(payload);
        if (duplicateConflict) {
          throw new Error(duplicateConflict);
        }

        const result = await Result.create(payload);
        createdResults.push(result);
        touchedStudents.add(String(result.student));
      } catch (error) {
        failedRecords.push({
          row: index + 1,
          studentId: resolveStudentId(record) || null,
          subjectId: resolveSubjectId(record) || null,
          message: error.message || 'Unable to import result',
        });
      }
    }

    await Promise.all([...touchedStudents].map((studentId) => recalculateStudentMetrics(studentId)));

    const populatedResults = createdResults.length
      ? await Result.find({ _id: { $in: createdResults.map((item) => item._id) } })
          .populate(RESULT_POPULATION)
          .sort({ createdAt: -1 })
      : [];

    res.status(createdResults.length ? 201 : 400).json({
      success: createdResults.length > 0,
      message: `${createdResults.length} marks record${createdResults.length === 1 ? '' : 's'} imported`,
      count: createdResults.length,
      failedCount: failedRecords.length,
      results: populatedResults,
      failedRecords,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message || 'Failed to import marks' });
  }
};

export const getResults = async (req, res) => {
  try {
    const { student, studentId, subject, subjectId, semester, examType, status, search, branch, department, course, section } = req.query;
    const filter = {};

    if (req.user?.role === 'student') {
      const ownId = req.user?.studentId || req.user?._id || req.user?.id;
      filter.student = ownId;
    } else if (student || studentId) {
      filter.student = student || studentId;
    }
    // Only apply subject filter if it looks like a valid ObjectId (24 hex chars)
    const resolvedSubject = subject || subjectId;
    if (resolvedSubject && /^[a-f\d]{24}$/i.test(resolvedSubject)) {
      filter.subject = resolvedSubject;
    }

    const semesterValue = parseNumber(semester);
    if (semesterValue !== undefined) filter.semester = semesterValue;
    if (examType) filter.examType = examType;
    if (status === 'pass') filter.grade = { $ne: 'Fail' };
    if (status === 'fail') filter.grade = 'Fail';

    // Resolve branch/department/course alias — case-insensitive
    const branchFilter = (branch || department || course || '').trim();

    let results = await Result.find(filter).populate(RESULT_POPULATION).sort({ createdAt: -1 }).lean();

  // Apply teacher-scope: teachers only see results for their assigned subjects
  // req.user._id is the User collection _id; subject.teacher references Teacher collection.
  // Match by email to bridge the two collections, or skip scope if teacherId is available.
  if (req.user?.role === 'teacher') {
    const teacherRef = req.user?.teacherId ? String(req.user.teacherId) : null;
    const userRef = String(req.user?._id || req.user?.id);
    if (teacherRef) {
      results = results.filter((r) => {
        const subjectTeacher = r.subject?.teacher;
        if (!subjectTeacher) return true; // no teacher assigned — show to all teachers
        const tid = subjectTeacher._id?.toString() || subjectTeacher.toString();
        return tid === teacherRef || tid === userRef;
      });
    }
    // If no teacherId on token, show all results to teacher (no scope restriction)
  }

    // Post-populate filters — case-insensitive branch, exact section
    if (branchFilter) {
      results = results.filter((r) =>
        r.student?.branch?.toLowerCase() === branchFilter.toLowerCase()
      );
    }
    if (section && section.trim()) {
      results = results.filter((r) => r.student?.section === section.trim());
    }

    if (search) {
      const normalizedSearch = search.trim().toLowerCase();
      results = results.filter((result) =>
        [
          result.student?.name,
          result.student?.rollNumber,
          result.subject?.subjectCode,
          result.subject?.subjectName,
          result.examType,
        ]
          .filter(Boolean)
          .some((value) => value.toLowerCase().includes(normalizedSearch))
      );
    }

    const sanitizedResults = results.map((result) => ({
      ...result,
      student: result.student || null,
      subject: result.subject || null,
      studentId: result.student?._id || result.studentId || null,
      subjectId: result.subject?._id || result.subjectId || null,
    }));

    res.status(200).json({
      success: true,
      count: sanitizedResults.length,
      results: sanitizedResults,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message || 'Failed to fetch results',
      results: [],
    });
  }
};

export const getResult = async (req, res) => {
  try {
    const result = await Result.findById(req.params.id).populate(RESULT_POPULATION);

    if (!result) {
      return res.status(404).json({ success: false, message: 'Result not found' });
    }

    if (req.user?.role === 'student' && String(result.student?._id || result.student) !== String(getRequestStudentId(req))) {
      return res.status(403).json({ success: false, message: 'You can only view your own results' });
    }

    res.status(200).json({ success: true, result });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message || 'Failed to fetch result' });
  }
};

export const updateResult = async (req, res) => {
  try {
    const existingResult = await Result.findById(req.params.id).lean();

    if (!existingResult) {
      return res.status(404).json({ success: false, message: 'Result not found' });
    }

    const payload = buildResultPayload(req.body, req, { partial: true });
    const mergedPayload = {
      student: payload.student ?? existingResult.student,
      subject: payload.subject ?? existingResult.subject,
      semester: payload.semester ?? existingResult.semester,
      examType: payload.examType ?? existingResult.examType,
      sessionalMarks: payload.sessionalMarks ?? existingResult.sessionalMarks,
      internalMarks: payload.internalMarks ?? existingResult.internalMarks,
      externalMarks: payload.externalMarks ?? existingResult.externalMarks,
      remarks: payload.remarks ?? existingResult.remarks,
      createdBy: existingResult.createdBy,
    };

    const referenceCheck = await validateReferences(mergedPayload);
    if (referenceCheck.status) {
      return res.status(referenceCheck.status).json({ success: false, message: referenceCheck.message });
    }

    const duplicateConflict = await getDuplicateConflict({ ...mergedPayload, excludeId: req.params.id });
    if (duplicateConflict) {
      return res.status(409).json({ success: false, message: duplicateConflict });
    }

    console.log('[results.update] Payload before update:', mergedPayload);
    const result = await Result.findByIdAndUpdate(req.params.id, mergedPayload, {
      new: true,
      runValidators: true,
    }).populate(RESULT_POPULATION);

    const touchedStudents = new Set([String(existingResult.student), String(result.student?._id || result.student)]);
    await Promise.all([...touchedStudents].map((studentId) => recalculateStudentMetrics(studentId)));

    res.status(200).json({
      success: true,
      message: 'Marks updated successfully',
      result,
    });
  } catch (error) {
    console.error('[results.update] Failed to update result:', error);
    res.status(500).json({ success: false, message: error.message || 'Failed to update result' });
  }
};

export const deleteResult = async (req, res) => {
  try {
    const result = await Result.findByIdAndDelete(req.params.id).lean();

    if (!result) {
      return res.status(404).json({ success: false, message: 'Result not found' });
    }

    await recalculateStudentMetrics(result.student);

    res.status(200).json({
      success: true,
      message: 'Result deleted successfully',
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message || 'Failed to delete result' });
  }
};

export const downloadStudentResultPdf = async (req, res) => {
  try {
    const { studentId } = req.params;
    const requestedStudentId = req.user?.role === 'student' ? getRequestStudentId(req) : studentId;
    if (req.user?.role === 'student' && String(requestedStudentId) !== String(studentId)) {
      return res.status(403).json({ success: false, message: 'You can only download your own result PDF' });
    }
    const student = await Student.findById(requestedStudentId).lean();

    if (!student) {
      return res.status(404).json({ success: false, message: 'Student not found' });
    }

    const results = await Result.find({ student: requestedStudentId })
      .populate('subject', 'subjectCode subjectName')
      .sort({ semester: 1, subject: 1 })
      .lean();

    const summary = buildStudentPdfSummary(results);
    const doc = new PDFDocument({ margin: 40, size: 'A4' });

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="results_${student.rollNumber}.pdf"`);

    doc.pipe(res);
    doc.fontSize(20).font('Helvetica-Bold').text('EduTrack Result Report', { align: 'center' });
    doc.moveDown();

    doc.fontSize(11).font('Helvetica-Bold').text('Student Details');
    doc.font('Helvetica');
    doc.text(`Name: ${student.name}`);
    doc.text(`Roll Number: ${student.rollNumber}`);
    doc.text(`Branch: ${student.branch}`);
    doc.text(`Semester: ${student.semester}`);
    doc.moveDown();

    doc.fontSize(11).font('Helvetica-Bold').text('Marks Summary');
    doc.font('Helvetica');
    doc.text(`Average Marks: ${summary.average}`);
    doc.text(`Percentage: ${summary.percentage}%`);
    doc.text(`Passed Subjects: ${summary.passCount}`);
    doc.text(`Failed Subjects: ${summary.failCount}`);
    doc.moveDown();

    const headers = ['Subject', 'Exam', 'Sessional', 'Internal', 'External', 'Total', 'Grade'];
    const startX = 40;
    const columnWidths = [115, 65, 60, 60, 60, 55, 50];
    let currentY = doc.y + 8;

    doc.font('Helvetica-Bold').fontSize(9);
    headers.forEach((header, index) => {
      const x = startX + columnWidths.slice(0, index).reduce((sum, width) => sum + width, 0);
      doc.text(header, x, currentY, { width: columnWidths[index], align: 'left' });
    });

    currentY += 16;
    doc.moveTo(startX, currentY).lineTo(startX + columnWidths.reduce((sum, width) => sum + width, 0), currentY).stroke();
    currentY += 8;

    doc.font('Helvetica').fontSize(9);
    results.forEach((result) => {
      const row = [
        result.subject?.subjectName || result.subject?.subjectCode || 'N/A',
        result.examType || 'N/A',
        String(result.sessionalMarks ?? '0'),
        String(result.internalMarks ?? '0'),
        String(result.externalMarks ?? '0'),
        String(result.totalMarks ?? '0'),
        result.grade || 'N/A',
      ];

      row.forEach((cell, index) => {
        const x = startX + columnWidths.slice(0, index).reduce((sum, width) => sum + width, 0);
        doc.text(cell, x, currentY, { width: columnWidths[index], align: 'left' });
      });

      currentY += 16;
      if (currentY > 760) {
        doc.addPage();
        currentY = 50;
      }
    });

    doc.moveDown(2);
    doc.fontSize(8).text(`Generated on ${new Date().toLocaleString()}`, { align: 'center' });
    doc.end();
  } catch (error) {
    res.status(500).json({ success: false, message: error.message || 'Failed to generate PDF' });
  }
};

export const getResultGradePreview = (req, res) => {
  try {
    const metrics = calculateResultMetrics({
      sessionalMarks: parseNumber(req.query.sessionalMarks) || 0,
      internalMarks: parseNumber(req.query.internalMarks) || 0,
      externalMarks: parseNumber(req.query.externalMarks) || 0,
    });

    res.status(200).json({ success: true, metrics });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message || 'Failed to calculate metrics' });
  }
};
