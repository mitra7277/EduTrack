import Attendance from '../models/Attendance.model.js';
import Student from '../models/Student.model.js';
import Subject from '../models/Subject.model.js';

const VALID_SECTIONS = ['A', 'B', 'C', 'D', 'E'];
const VALID_STATUSES = ['present', 'absent', 'leave'];

const getAuthenticatedTeacherId = (req) =>
  req.user?.teacherId ||
  req.teacher?._id ||
  req.teacher?.id ||
  req.user?._id ||
  req.user?.id ||
  null;

const getDateRange = (date) => {
  const parsedDate = new Date(date);

  if (Number.isNaN(parsedDate.getTime())) {
    return null;
  }

  parsedDate.setHours(0, 0, 0, 0);
  const endDate = new Date(parsedDate);
  endDate.setDate(endDate.getDate() + 1);

  return {
    $gte: parsedDate,
    $lt: endDate,
  };
};

const normalizeAttendancePayload = (body) => {
  if (Array.isArray(body?.records)) {
    return body.records;
  }

  if (Array.isArray(body)) {
    return body;
  }

  return body ? [body] : [];
};

const createAttendanceDocuments = async (records, teacherId) => {
  const subjectCache = new Map();
  const studentCache = new Map();
  const attendanceDocuments = [];

  for (const record of records) {
    const studentIdentifier = record.studentId || record.student;
    const subjectIdentifier = record.subject || record.subjectId;
    const normalizedStatus = record.status?.toLowerCase();

    if (!studentIdentifier || !subjectIdentifier || !record.section || !record.date || !normalizedStatus) {
      throw new Error('Each attendance record must include studentId, subject, section, date, and status');
    }

    if (!VALID_SECTIONS.includes(record.section)) {
      throw new Error('Section must be one of A, B, C, D, E');
    }

    if (!VALID_STATUSES.includes(normalizedStatus)) {
      throw new Error('Status must be one of present, absent, leave');
    }

    const dateRange = getDateRange(record.date);
    if (!dateRange) {
      throw new Error('Invalid date format');
    }

    let studentDoc = studentCache.get(studentIdentifier);
    if (!studentDoc) {
      studentDoc = await Student.findById(studentIdentifier);
      if (!studentDoc) {
        throw new Error('Student not found');
      }
      studentCache.set(studentIdentifier, studentDoc);
    }

    if (studentDoc.section !== record.section) {
      throw new Error('Selected section does not match the student section');
    }

    if (record.rollNumber && record.rollNumber !== studentDoc.rollNumber) {
      throw new Error('Roll number does not match the selected student');
    }

    let subjectDoc = subjectCache.get(subjectIdentifier);
    if (!subjectDoc) {
      subjectDoc = await Subject.findById(subjectIdentifier);
      if (!subjectDoc) {
        throw new Error('Subject not found');
      }
      subjectCache.set(subjectIdentifier, subjectDoc);
    }

    attendanceDocuments.push({
      student: studentDoc._id,
      studentId: studentDoc._id,
      rollNumber: studentDoc.rollNumber,
      subject: subjectDoc._id,
      teacher: teacherId || null,
      semester: studentDoc.semester,
      section: studentDoc.section,
      date: dateRange.$gte,
      status: normalizedStatus,
      remarks: record.remarks || '',
    });
  }

  return attendanceDocuments;
};

const saveAttendanceDocuments = async (attendanceDocuments) => {
  const operations = attendanceDocuments.map((document) => ({
    updateOne: {
      filter: {
        studentId: document.studentId,
        subject: document.subject,
        date: document.date,
      },
      update: { $set: document },
      upsert: true,
    },
  }));

  await Attendance.bulkWrite(operations, { ordered: false });

  return populateAttendanceQuery(
    Attendance.find({
      $or: attendanceDocuments.map((document) => ({
        studentId: document.studentId,
        subject: document.subject,
        date: document.date,
      })),
    }).sort({ date: -1, createdAt: -1 })
  );
};

const populateAttendanceQuery = (query) =>
  query
    .populate('student', 'rollNumber name section branch')
    .populate('studentId', 'rollNumber name section branch')
    .populate('subject', 'subjectCode subjectName')
    .populate('teacher', 'name email');

// Get Attendance Records with Filters
export const getAttendance = async (req, res) => {
  try {
    const { studentId, student, subject, section, date, semester, branch, department, course } = req.query;
    const filter = {};

    if (studentId || student) filter.studentId = studentId || student;
    if (subject) filter.subject = subject;
    if (section) filter.section = section;
    if (semester) filter.semester = Number(semester);

    // Teacher scope: restrict to their own attendance records using teacherId from JWT
    if (req.user?.role === 'teacher') {
      const teacherRef = req.user?.teacherId ? String(req.user.teacherId) : null;
      if (teacherRef) {
        filter.teacher = teacherRef;
      }
      // If no teacherId on token, skip scope restriction — show all records
    }

    if (date) {
      const dateRange = getDateRange(date);
      if (!dateRange) {
        return res.status(400).json({ success: false, message: 'Invalid date format' });
      }
      filter.date = dateRange;
    }

    let attendance = await populateAttendanceQuery(
      Attendance.find(filter).sort({ date: -1, createdAt: -1 })
    );

    // Post-populate branch/department/course filter on student
    const branchFilter = branch || department || course;
    if (branchFilter) {
      attendance = attendance.filter((r) => {
        const s = r.studentId || r.student;
        return s?.branch === branchFilter;
      });
    }

    res.status(200).json({
      success: true,
      count: attendance.length,
      records: attendance,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// Save Attendance Records
export const saveAttendance = async (req, res) => {
  try {
    console.log('[attendance.save] Incoming request body:', JSON.stringify(req.body));
    const teacherId = getAuthenticatedTeacherId(req);
    const records = normalizeAttendancePayload(req.body);

    if (records.length === 0) {
      return res.status(400).json({ success: false, message: 'Please provide attendance records' });
    }

    const attendanceDocuments = await createAttendanceDocuments(records, teacherId);
    console.log('[attendance.save] Normalized attendance documents:', attendanceDocuments);
    const populatedAttendance = await saveAttendanceDocuments(attendanceDocuments);
    console.log('[attendance.save] Saved attendance records:', populatedAttendance.length);

    res.status(201).json({
      success: true,
      message: `${populatedAttendance.length} attendance record${populatedAttendance.length > 1 ? 's' : ''} saved successfully`,
      count: populatedAttendance.length,
      records: populatedAttendance,
    });
  } catch (error) {
    console.error('[attendance.save] Failed to save attendance:', error);
    res.status(500).json({ success: false, message: error.message });
  }
};

// Add Attendance Record
export const addAttendance = async (req, res) => {
  try {
    console.log('[attendance.add] Incoming request body:', JSON.stringify(req.body));
    const teacherId = getAuthenticatedTeacherId(req);

    const [attendanceDocument] = await createAttendanceDocuments([req.body], teacherId);
    console.log('[attendance.add] Normalized attendance document:', attendanceDocument);

    // Use upsert to prevent duplicate key errors on student+subject+date
    const result = await Attendance.findOneAndUpdate(
      {
        studentId: attendanceDocument.studentId,
        subject: attendanceDocument.subject,
        date: attendanceDocument.date,
      },
      { $set: attendanceDocument },
      { upsert: true, new: true, runValidators: true }
    );

    const populatedAttendance = await populateAttendanceQuery(
      Attendance.findById(result._id)
    );
    console.log('[attendance.add] Saved attendance record:', result._id.toString());

    res.status(201).json({
      success: true,
      message: 'Attendance recorded successfully',
      attendance: populatedAttendance,
    });
  } catch (error) {
    console.error('[attendance.add] Failed to save attendance:', error);
    res.status(500).json({ success: false, message: error.message });
  }
};

// Get Attendance for Student
export const getStudentAttendance = async (req, res) => {
  try {
    const { studentId } = req.params;
    const { subjectId, semester } = req.query;

    // Students can only view their own attendance
    if (req.user?.role === 'student') {
      const ownId = req.user?.studentId || req.user?._id || req.user?.id;
      if (String(ownId) !== String(studentId)) {
        return res.status(403).json({ success: false, message: 'You can only view your own attendance' });
      }
    }

    const filter = { $or: [{ studentId }, { student: studentId }] };
    if (subjectId) filter.subject = subjectId;
    if (semester) filter.semester = Number(semester);

    const attendance = await Attendance.find(filter)
      .populate('subject', 'subjectCode subjectName')
      .sort({ date: -1 });

    if (attendance.length === 0) {
      return res.status(200).json({
        success: true,
        totalClasses: 0,
        presentCount: 0,
        absentCount: 0,
        attendancePercentage: 0,
        records: [],
      });
    }

    const presentCount = attendance.filter((record) => record.status === 'present').length;
    const totalClasses = attendance.length;
    const attendancePercentage = ((presentCount / totalClasses) * 100).toFixed(2);

    res.status(200).json({
      success: true,
      totalClasses,
      presentCount,
      absentCount: totalClasses - presentCount,
      attendancePercentage,
      records: attendance,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// Get Attendance for Subject
export const getSubjectAttendance = async (req, res) => {
  try {
    const { subjectId } = req.params;
    const { semester, section, date } = req.query;

    const filter = { subject: subjectId };
    if (semester) filter.semester = Number(semester);
    if (section) filter.section = section;

    if (date) {
      const dateRange = getDateRange(date);
      if (!dateRange) {
        return res.status(400).json({ success: false, message: 'Invalid date format' });
      }
      filter.date = dateRange;
    }

    const attendance = await Attendance.find(filter)
      .populate('studentId', 'rollNumber name section')
      .sort({ date: -1 });

    if (attendance.length === 0) {
      return res.status(200).json({
        success: true,
        totalRecords: 0,
        studentAttendance: [],
      });
    }

    const studentAttendance = {};

    attendance.forEach((record) => {
      const studentKey = record.studentId?._id?.toString() || record.student?.toString();
      if (!studentAttendance[studentKey]) {
        studentAttendance[studentKey] = {
          student: record.studentId,
          totalClasses: 0,
          present: 0,
          absent: 0,
          leave: 0,
        };
      }

      studentAttendance[studentKey].totalClasses += 1;

      if (record.status === 'present') {
        studentAttendance[studentKey].present += 1;
      } else if (record.status === 'absent') {
        studentAttendance[studentKey].absent += 1;
      } else {
        studentAttendance[studentKey].leave += 1;
      }
    });

    Object.values(studentAttendance).forEach((entry) => {
      entry.attendancePercentage = ((entry.present / entry.totalClasses) * 100).toFixed(2);
    });

    res.status(200).json({
      success: true,
      totalRecords: attendance.length,
      studentAttendance: Object.values(studentAttendance),
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// Update Attendance Record
export const updateAttendance = async (req, res) => {
  try {
    const { id } = req.params;
    const { status, remarks } = req.body;

    const attendance = await populateAttendanceQuery(
      Attendance.findByIdAndUpdate(
        id,
        { status, remarks },
        { new: true, runValidators: true }
      )
    );

    if (!attendance) {
      return res.status(404).json({ message: 'Attendance record not found' });
    }

    res.status(200).json({
      success: true,
      message: 'Attendance updated successfully',
      attendance,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// Bulk Add Attendance
export const bulkAddAttendance = async (req, res) => {
  try {
    console.log('[attendance.bulkAdd] Incoming request body:', JSON.stringify(req.body));
    const teacherId = getAuthenticatedTeacherId(req);
    const records = normalizeAttendancePayload(req.body);

    if (records.length === 0) {
      return res.status(400).json({ success: false, message: 'Please provide attendance records' });
    }

    const attendanceDocuments = await createAttendanceDocuments(records, teacherId);
    console.log('[attendance.bulkAdd] Normalized attendance documents:', attendanceDocuments);
    const savedAttendance = await saveAttendanceDocuments(attendanceDocuments);
    console.log('[attendance.bulkAdd] Saved attendance records:', Array.isArray(savedAttendance) ? savedAttendance.length : 0);

    res.status(201).json({
      success: true,
      message: `${savedAttendance.length} attendance records added successfully`,
      count: savedAttendance.length,
      records: savedAttendance,
    });
  } catch (error) {
    console.error('[attendance.bulkAdd] Failed to save attendance:', error);
    res.status(500).json({ success: false, message: error.message });
  }
};

// Get Attendance Statistics
export const getAttendanceStats = async (req, res) => {
  try {
    const { semester, branch } = req.query;

    const filter = {};
    if (semester) filter.semester = Number(semester);

    const attendanceRecords = await Attendance.find(filter)
      .populate('studentId', 'branch')
      .populate('student', 'branch');

    if (attendanceRecords.length === 0) {
      return res.status(200).json({
        success: true,
        stats: {
          totalClasses: 0,
          presentCount: 0,
          absentCount: 0,
          leaveCount: 0,
          overallAttendancePercentage: 0,
        },
      });
    }

    let filtered = attendanceRecords;
    if (branch) {
      filtered = attendanceRecords.filter((record) => {
        const studentDoc = record.studentId || record.student;
        return studentDoc?.branch === branch;
      });
    }

    const totalClasses = filtered.length;
    const presentCount = filtered.filter((record) => record.status === 'present').length;
    const absentCount = filtered.filter((record) => record.status === 'absent').length;
    const leaveCount = filtered.filter((record) => record.status === 'leave').length;
    const overallAttendancePercentage = totalClasses
      ? ((presentCount / totalClasses) * 100).toFixed(2)
      : 0;

    res.status(200).json({
      success: true,
      stats: {
        totalClasses,
        presentCount,
        absentCount,
        leaveCount,
        overallAttendancePercentage,
      },
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};
