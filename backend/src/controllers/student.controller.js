import Student from '../models/Student.model.js';
import Result from '../models/Result.model.js';
import Attendance from '../models/Attendance.model.js';
import { calculateCGPA, calculateSemesterGPA } from '../utils/calculateCGPA.js';

const validSections = ['A', 'B', 'C', 'D', 'E'];

const toNumber = (value) => {
  if (value === undefined || value === null || value === '') return undefined;
  const parsed = Number(value);
  return Number.isNaN(parsed) ? undefined : parsed;
};

const syncStudentPerformance = async (studentId) => {
  const student = await Student.findById(studentId).lean();
  if (!student) return null;

  const [cgpa, gpa] = await Promise.all([
    calculateCGPA(studentId),
    calculateSemesterGPA(studentId, student.semester),
  ]);

  return Student.findByIdAndUpdate(studentId, { cgpa, gpa }, { new: true });
};

const buildStudentPayload = (body, { partial = false } = {}) => {
  const semester = toNumber(body.semester);
  const payload = {};

  if (!partial || body.rollNumber !== undefined) payload.rollNumber = body.rollNumber;
  if (!partial || body.name !== undefined) payload.name = body.name;
  if (!partial || body.email !== undefined) payload.email = body.email?.toLowerCase();
  if (!partial || semester !== undefined) payload.semester = semester;
  if (!partial || body.branch !== undefined) payload.branch = body.branch;
  if (!partial || body.phone !== undefined) payload.phone = body.phone;
  if (!partial || body.address !== undefined) payload.address = body.address;
  if (!partial || body.section !== undefined) payload.section = body.section;
  if (!partial || body.parentContact !== undefined) payload.parentContact = body.parentContact || '';
  if (!partial || body.status !== undefined) payload.status = body.status || 'active';

  return payload;
};

export const addStudent = async (req, res) => {
  try {
    const payload = buildStudentPayload(req.body);

    const existingStudent = await Student.findOne({
      $or: [{ email: payload.email }, { rollNumber: payload.rollNumber }],
    }).lean();

    if (existingStudent) {
      return res.status(409).json({ success: false, message: 'Student already exists' });
    }

    const student = await Student.create(payload);

    res.status(201).json({
      success: true,
      message: 'Student added successfully',
      student,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message || 'Failed to add student' });
  }
};

export const bulkImportStudents = async (req, res) => {
  try {
    const students = Array.isArray(req.body?.students) ? req.body.students : [];

    if (students.length === 0) {
      return res.status(400).json({ success: false, message: 'Please provide at least one student record' });
    }

    const createdStudents = [];
    const failedRecords = [];

    for (const [index, record] of students.entries()) {
      try {
        const payload = buildStudentPayload(record);
        const duplicate = await Student.findOne({
          $or: [{ email: payload.email }, { rollNumber: payload.rollNumber }],
        }).lean();

        if (duplicate) {
          throw new Error('Student already exists');
        }

        const student = await Student.create(payload);
        createdStudents.push(student);
      } catch (error) {
        failedRecords.push({
          row: index + 1,
          rollNumber: record.rollNumber || null,
          email: record.email || null,
          message: error.message || 'Unable to import student',
        });
      }
    }

    res.status(createdStudents.length ? 201 : 400).json({
      success: createdStudents.length > 0,
      message: `${createdStudents.length} student${createdStudents.length === 1 ? '' : 's'} imported`,
      count: createdStudents.length,
      failedCount: failedRecords.length,
      students: createdStudents,
      failedRecords,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message || 'Failed to import students' });
  }
};

export const getStudents = async (req, res) => {
  try {
    const { semester, branch, section, search, course, department } = req.query;
    const filter = {};

    const semesterValue = toNumber(semester);
    if (semesterValue !== undefined) filter.semester = semesterValue;
    // branch and department are treated as the same field
    if (branch) filter.branch = branch;
    else if (department) filter.branch = department;
    if (section) filter.section = section;
    // course maps to branch as well (alias)
    if (course && !filter.branch) filter.branch = course;

    let students = await Student.find(filter).sort({ createdAt: -1 }).lean();

    if (search) {
      const normalizedSearch = search.trim().toLowerCase();
      students = students.filter((student) =>
        [student.name, student.rollNumber, student.email]
          .filter(Boolean)
          .some((value) => value.toLowerCase().includes(normalizedSearch))
      );
    }

    res.status(200).json({
      success: true,
      count: students.length,
      students,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message || 'Failed to fetch students' });
  }
};

export const getStudent = async (req, res) => {
  try {
    const student = await Student.findById(req.params.id).lean();

    if (!student) {
      return res.status(404).json({ success: false, message: 'Student not found' });
    }

    const hydratedStudent = await syncStudentPerformance(req.params.id);

    res.status(200).json({
      success: true,
      student: hydratedStudent || student,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message || 'Failed to fetch student' });
  }
};

export const getStudentProfile = async (req, res) => {
  try {
    const student = await Student.findById(req.params.id).lean();

    if (!student) {
      return res.status(404).json({ success: false, message: 'Student not found' });
    }

    const [results, attendanceRecords, studentsRanked] = await Promise.all([
      Result.find({ student: req.params.id })
        .populate([
          { path: 'student', select: 'name rollNumber email branch semester section gpa cgpa' },
          {
            path: 'subject',
            select: 'subjectCode subjectName credits teacher semester branch',
            populate: { path: 'teacher', select: 'name email department' },
          },
        ])
        .sort({ semester: 1, createdAt: 1 })
        .lean(),
      Attendance.find({
        $or: [{ student: req.params.id }, { studentId: req.params.id }],
      })
        .populate('subject', 'subjectCode subjectName')
        .sort({ date: -1, createdAt: -1 })
        .lean(),
      Result.aggregate([
        {
          $group: {
            _id: '$student',
            averageMarks: { $avg: '$totalMarks' },
          },
        },
        { $sort: { averageMarks: -1 } },
      ]),
    ]);

    const totalResults = results.length;
    const averageMarks = totalResults
      ? Number((results.reduce((sum, result) => sum + (result.totalMarks || 0), 0) / totalResults).toFixed(2))
      : 0;
    const passCount = results.filter((result) => result.grade !== 'F').length;
    const failCount = totalResults - passCount;
    const percentage = totalResults ? Number(((averageMarks / 100) * 100).toFixed(2)) : 0;
    const gpa = await calculateSemesterGPA(req.params.id, student.semester);
    const cgpa = await calculateCGPA(req.params.id);
    const rank = studentsRanked.findIndex((entry) => String(entry._id) === String(req.params.id)) + 1 || null;

    const presentCount = attendanceRecords.filter((record) => record.status === 'present').length;
    const absentCount = attendanceRecords.filter((record) => record.status === 'absent').length;
    const leaveCount = attendanceRecords.filter((record) => record.status === 'leave').length;
    const attendancePercentage = attendanceRecords.length
      ? Number(((presentCount / attendanceRecords.length) * 100).toFixed(2))
      : 0;

    await Student.findByIdAndUpdate(req.params.id, { gpa, cgpa }, { new: false });

    res.status(200).json({
      success: true,
      profile: {
        student: { ...student, gpa, cgpa },
        performance: {
          totalResults,
          averageMarks,
          percentage,
          gpa,
          cgpa,
          rank,
          passCount,
          failCount,
        },
        attendance: {
          totalClasses: attendanceRecords.length,
          presentCount,
          absentCount,
          leaveCount,
          attendancePercentage,
          records: attendanceRecords,
        },
        results,
      },
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message || 'Failed to fetch student profile' });
  }
};

export const updateStudent = async (req, res) => {
  try {
    const payload = buildStudentPayload(req.body, { partial: true });

    const student = await Student.findByIdAndUpdate(req.params.id, payload, {
      new: true,
      runValidators: true,
    });

    if (!student) {
      return res.status(404).json({ success: false, message: 'Student not found' });
    }

    const hydratedStudent = await syncStudentPerformance(req.params.id);

    res.status(200).json({
      success: true,
      message: 'Student updated successfully',
      student: hydratedStudent || student,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message || 'Failed to update student' });
  }
};

export const updateStudentSection = async (req, res) => {
  try {
    const { section } = req.body;

    if (!section) {
      return res.status(400).json({ success: false, message: 'Section is required' });
    }

    if (!validSections.includes(section)) {
      return res.status(400).json({ success: false, message: 'Section must be one of A, B, C, D, E' });
    }

    const student = await Student.findByIdAndUpdate(
      req.params.id,
      { section },
      { new: true, runValidators: true }
    );

    if (!student) {
      return res.status(404).json({ success: false, message: 'Student not found' });
    }

    res.status(200).json({
      success: true,
      message: 'Student section updated successfully',
      student,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message || 'Failed to update student section' });
  }
};

export const deleteStudent = async (req, res) => {
  try {
    const student = await Student.findById(req.params.id).lean();

    if (!student) {
      return res.status(404).json({ success: false, message: 'Student not found' });
    }

    const [deletedResults, deletedAttendance] = await Promise.all([
      Result.deleteMany({ student: req.params.id }),
      Attendance.deleteMany({
        $or: [{ student: req.params.id }, { studentId: req.params.id }],
      }),
    ]);

    await Student.findByIdAndDelete(req.params.id);

    res.status(200).json({
      success: true,
      message: 'Student deleted successfully',
      cleanup: {
        removedResults: deletedResults.deletedCount,
        removedAttendance: deletedAttendance.deletedCount,
      },
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message || 'Failed to delete student' });
  }
};
