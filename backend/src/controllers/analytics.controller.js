import Result from '../models/Result.model.js';
import Student from '../models/Student.model.js';
import Subject from '../models/Subject.model.js';
import Attendance from '../models/Attendance.model.js';
import { calculateSemesterGPA } from '../utils/calculateCGPA.js';

const toNumber = (value) => {
  if (value === undefined || value === null || value === '') return undefined;
  const parsed = Number(value);
  return Number.isNaN(parsed) ? undefined : parsed;
};

const buildResultFilter = ({ semester, subject, examType }) => {
  const filter = {};
  const semesterValue = toNumber(semester);

  if (semesterValue !== undefined) filter.semester = semesterValue;
  if (subject) filter.subject = subject;
  if (examType) filter.examType = examType;

  return filter;
};

const getFilteredStudents = async ({ branch, semester }) => {
  const filter = {};
  const semesterValue = toNumber(semester);

  if (branch) filter.branch = branch;
  if (semesterValue !== undefined) filter.semester = semesterValue;

  return Student.find(filter).lean();
};

const calculateTopPerformers = async (query = {}) => {
  const limit = toNumber(query.limit) || 5;
  const students = await getFilteredStudents(query);
  const studentIds = students.map((student) => student._id);
  const resultFilter = buildResultFilter(query);

  if (studentIds.length > 0) {
    resultFilter.student = { $in: studentIds };
  }

  const results = await Result.find(resultFilter)
    .populate('student', 'name rollNumber branch semester section')
    .lean();

  const grouped = new Map();

  results.forEach((result) => {
    if (!result.student?._id) return;
    const key = String(result.student._id);

    if (!grouped.has(key)) {
      grouped.set(key, {
        student: result.student,
        totalMarks: 0,
        totalGradePoints: 0,
        totalResults: 0,
        passCount: 0,
      });
    }

    const entry = grouped.get(key);
    entry.totalMarks += result.totalMarks || 0;
    entry.totalGradePoints += result.gradePoint || 0;
    entry.totalResults += 1;
    if (result.grade !== 'Fail') entry.passCount += 1;
  });

  return [...grouped.values()]
    .map((entry) => ({
      student: entry.student,
      avgMarks: Number((entry.totalMarks / entry.totalResults).toFixed(2)),
      percentage: Number(((entry.totalMarks / entry.totalResults) / 100 * 100).toFixed(2)),
      avgGpa: Number((entry.totalGradePoints / entry.totalResults).toFixed(2)),
      passPercentage: Number(((entry.passCount / entry.totalResults) * 100).toFixed(2)),
      subjectsCount: entry.totalResults,
    }))
    .sort((a, b) => b.avgMarks - a.avgMarks || b.avgGpa - a.avgGpa)
    .slice(0, limit)
    .map((entry, index) => ({ ...entry, rank: index + 1 }));
};

export const getStudentPerformance = async (req, res) => {
  try {
    const student = await Student.findById(req.params.studentId).lean();
    if (!student) {
      return res.status(404).json({ success: false, message: 'Student not found' });
    }

    const results = await Result.find({ student: req.params.studentId })
      .populate([
        { path: 'student', select: 'name rollNumber branch semester section gpa cgpa' },
        {
          path: 'subject',
          select: 'subjectCode subjectName credits teacher',
          populate: { path: 'teacher', select: 'name email department' },
        },
      ])
      .sort({ semester: 1, createdAt: 1 })
      .lean();

    const avgMarks = results.length
      ? Number((results.reduce((sum, result) => sum + (result.totalMarks || 0), 0) / results.length).toFixed(2))
      : 0;
    const passCount = results.filter((result) => result.grade !== 'Fail').length;
    const gradeDistribution = results.reduce((acc, result) => {
      acc[result.grade] = (acc[result.grade] || 0) + 1;
      return acc;
    }, {});
    const gpa = await calculateSemesterGPA(req.params.studentId, student.semester);

    res.status(200).json({
      success: true,
      student,
      totalSubjects: results.length,
      avgMarks,
      percentage: results.length ? Number(((avgMarks / 100) * 100).toFixed(2)) : 0,
      gpa,
      passPercentage: results.length ? Number(((passCount / results.length) * 100).toFixed(2)) : 0,
      gradeDistribution,
      results,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message || 'Failed to fetch student performance' });
  }
};

export const getSubjectAverages = async (req, res) => {
  try {
    const { semester, branch } = req.query;
    const students = await getFilteredStudents({ branch, semester });
    const studentIds = students.map((student) => student._id);
    const resultFilter = buildResultFilter(req.query);

    if (studentIds.length > 0) {
      resultFilter.student = { $in: studentIds };
    }

    const results = await Result.find(resultFilter).populate('subject', 'subjectCode subjectName credits').lean();

    const subjectMap = new Map();

    results.forEach((result) => {
      if (!result.subject?._id) return;

      const key = String(result.subject._id);
      if (!subjectMap.has(key)) {
        subjectMap.set(key, {
          subjectId: result.subject._id,
          subject: result.subject.subjectCode,
          subjectName: result.subject.subjectName,
          totalStudents: 0,
          totalMarks: 0,
          passCount: 0,
          failCount: 0,
        });
      }

      const entry = subjectMap.get(key);
      entry.totalStudents += 1;
      entry.totalMarks += result.totalMarks || 0;
      if (result.grade === 'Fail') entry.failCount += 1;
      else entry.passCount += 1;
    });

    const subjectAverages = [...subjectMap.values()].map((entry) => ({
      ...entry,
      avgMarks: Number((entry.totalMarks / entry.totalStudents).toFixed(2)),
      passPercentage: Number(((entry.passCount / entry.totalStudents) * 100).toFixed(2)),
      failPercentage: Number(((entry.failCount / entry.totalStudents) * 100).toFixed(2)),
    }));

    res.status(200).json({
      success: true,
      count: subjectAverages.length,
      subjectAverages,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message || 'Failed to fetch subject averages' });
  }
};

export const getSemesterComparison = async (req, res) => {
  try {
    const results = await Result.find({ student: req.params.studentId }).sort({ semester: 1 }).lean();

    if (results.length === 0) {
      return res.status(404).json({ success: false, message: 'No results found for this student' });
    }

    const groupedBySemester = results.reduce((acc, result) => {
      acc[result.semester] ??= [];
      acc[result.semester].push(result);
      return acc;
    }, {});

    const comparison = Object.entries(groupedBySemester).map(([semester, semesterResults]) => ({
      semester: Number(semester),
      avgMarks: Number(
        (semesterResults.reduce((sum, result) => sum + (result.totalMarks || 0), 0) / semesterResults.length).toFixed(2)
      ),
      gpa: Number(
        (semesterResults.reduce((sum, result) => sum + (result.gradePoint || 0), 0) / semesterResults.length).toFixed(2)
      ),
      totalSubjects: semesterResults.length,
    }));

    res.status(200).json({ success: true, comparison });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message || 'Failed to fetch semester comparison' });
  }
};

export const getTopPerformers = async (req, res) => {
  try {
    const topPerformers = await calculateTopPerformers(req.query);

    res.status(200).json({
      success: true,
      count: topPerformers.length,
      topPerformers,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message || 'Failed to fetch top performers' });
  }
};

export const getPassFailStats = async (req, res) => {
  try {
    const students = await getFilteredStudents(req.query);
    const studentIds = students.map((student) => student._id);
    const resultFilter = buildResultFilter(req.query);

    if (studentIds.length > 0) {
      resultFilter.student = { $in: studentIds };
    }

    const results = await Result.find(resultFilter).lean();
    const totalStudents = results.length;
    const passCount = results.filter((result) => result.grade !== 'Fail').length;
    const failCount = totalStudents - passCount;

    res.status(200).json({
      success: true,
      stats: {
        totalStudents,
        passCount,
        failCount,
        passPercentage: totalStudents ? Number(((passCount / totalStudents) * 100).toFixed(2)) : 0,
        failPercentage: totalStudents ? Number(((failCount / totalStudents) * 100).toFixed(2)) : 0,
      },
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message || 'Failed to fetch pass/fail stats' });
  }
};

export const getDashboardAnalytics = async (req, res) => {
  try {
    const students = await getFilteredStudents(req.query);
    const studentIds = students.map((student) => student._id);
    const subjectsFilter = {};
    if (req.query.branch) subjectsFilter.branch = req.query.branch;
    if (toNumber(req.query.semester) !== undefined) subjectsFilter.semester = toNumber(req.query.semester);

    const resultFilter = buildResultFilter(req.query);
    if (studentIds.length > 0) {
      resultFilter.student = { $in: studentIds };
    }

    const attendanceFilter = {};
    if (studentIds.length > 0) {
      attendanceFilter.student = { $in: studentIds };
    }
    if (toNumber(req.query.semester) !== undefined) {
      attendanceFilter.semester = toNumber(req.query.semester);
    }

    const [results, subjects, attendance, topPerformersData] = await Promise.all([
      Result.find(resultFilter)
        .populate([
          { path: 'student', select: 'name rollNumber branch semester section' },
          { path: 'subject', select: 'subjectCode subjectName credits' },
        ])
        .lean(),
      Subject.find(subjectsFilter).populate('teacher', 'name email department').lean(),
      Attendance.find(attendanceFilter).lean(),
      calculateTopPerformers({ ...req.query, limit: 5 }),
    ]);

    const totalResults = results.length;
    const passCount = results.filter((result) => result.grade !== 'Fail').length;
    const failCount = totalResults - passCount;
    const avgMarks = totalResults
      ? Number((results.reduce((sum, result) => sum + (result.totalMarks || 0), 0) / totalResults).toFixed(2))
      : 0;

    const gradeDistribution = results.reduce((acc, result) => {
      acc[result.grade] = (acc[result.grade] || 0) + 1;
      return acc;
    }, {});

    const subjectPerformanceMap = new Map();
    results.forEach((result) => {
      if (!result.subject?._id) return;
      const key = String(result.subject._id);
      if (!subjectPerformanceMap.has(key)) {
        subjectPerformanceMap.set(key, {
          subjectId: result.subject._id,
          subject: result.subject.subjectCode,
          subjectName: result.subject.subjectName,
          totalMarks: 0,
          totalResults: 0,
          passCount: 0,
          failCount: 0,
        });
      }

      const entry = subjectPerformanceMap.get(key);
      entry.totalMarks += result.totalMarks || 0;
      entry.totalResults += 1;
      if (result.grade === 'Fail') entry.failCount += 1;
      else entry.passCount += 1;
    });

    const subjectPerformance = [...subjectPerformanceMap.values()]
      .map((entry) => ({
        ...entry,
        avgMarks: Number((entry.totalMarks / entry.totalResults).toFixed(2)),
        passPercentage: Number(((entry.passCount / entry.totalResults) * 100).toFixed(2)),
      }))
      .sort((a, b) => b.avgMarks - a.avgMarks);

    const rankingMap = new Map();
    results.forEach((result) => {
      if (!result.student?._id) return;

      const key = String(result.student._id);
      if (!rankingMap.has(key)) {
        rankingMap.set(key, {
          student: result.student,
          totalMarks: 0,
          totalResults: 0,
          failCount: 0,
        });
      }

      const entry = rankingMap.get(key);
      entry.totalMarks += result.totalMarks || 0;
      entry.totalResults += 1;
      if (result.grade === 'Fail') {
        entry.failCount += 1;
      }
    });

    const rankingList = [...rankingMap.values()]
      .map((entry) => ({
        student: entry.student,
        avgMarks: Number((entry.totalMarks / entry.totalResults).toFixed(2)),
        totalResults: entry.totalResults,
        failCount: entry.failCount,
      }))
      .sort((a, b) => b.avgMarks - a.avgMarks)
      .map((entry, index) => ({ ...entry, rank: index + 1 }));

    const lowestPerformer = rankingList.length ? rankingList[rankingList.length - 1] : null;
    const failAlerts = results
      .filter((result) => (result.totalMarks || 0) < 33)
      .slice(0, 10)
      .map((result) => ({
        id: result._id,
        student: result.student,
        subject: result.subject,
        totalMarks: result.totalMarks || 0,
        grade: result.grade,
      }));

    const studentProgress = Object.values(
      results.reduce((acc, result) => {
        const semesterKey = String(result.semester || 'Unknown');
        if (!acc[semesterKey]) {
          acc[semesterKey] = { semester: semesterKey, totalMarks: 0, totalResults: 0 };
        }
        acc[semesterKey].totalMarks += result.totalMarks || 0;
        acc[semesterKey].totalResults += 1;
        return acc;
      }, {})
    )
      .map((entry) => ({
        semester: entry.semester,
        avgMarks: Number((entry.totalMarks / entry.totalResults).toFixed(2)),
      }))
      .sort((a, b) => Number(a.semester) - Number(b.semester));

    const totalClasses = attendance.length;
    const presentCount = attendance.filter((record) => record.status === 'present').length;
    const absentCount = attendance.filter((record) => record.status === 'absent').length;
    const leaveCount = attendance.filter((record) => record.status === 'leave').length;

    res.status(200).json({
      success: true,
      dashboard: {
        totalStudents: students.length,
        totalSubjects: subjects.length,
        totalResults,
        passCount,
        failCount,
        passPercentage: totalResults ? Number(((passCount / totalResults) * 100).toFixed(2)) : 0,
        failPercentage: totalResults ? Number(((failCount / totalResults) * 100).toFixed(2)) : 0,
        avgMarks,
        gradeDistribution,
        subjectPerformance,
        topPerformers: topPerformersData || [],
        lowestPerformer,
        failAlerts,
        rankingList: rankingList.slice(0, 20),
        studentProgress,
        attendance: {
          totalClasses,
          presentCount,
          absentCount,
          leaveCount,
          overallAttendancePercentage: totalClasses
            ? Number(((presentCount / totalClasses) * 100).toFixed(2))
            : 0,
        },
      },
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message || 'Failed to fetch dashboard analytics' });
  }
};

export const getStudentStatsByBranch = async (req, res) => {
  try {
    const students = await getFilteredStudents(req.query);
    const results = await Result.find({
      student: { $in: students.map((student) => student._id) },
      ...buildResultFilter(req.query),
    }).lean();

    const branchStats = students.reduce((acc, student) => {
      acc[student.branch] ??= {
        totalStudents: 0,
        totalResults: 0,
        passCount: 0,
        failCount: 0,
        totalMarks: 0,
      };
      acc[student.branch].totalStudents += 1;
      return acc;
    }, {});

    results.forEach((result) => {
      const student = students.find((entry) => String(entry._id) === String(result.student));
      if (!student) return;

      const branchEntry = branchStats[student.branch];
      branchEntry.totalResults += 1;
      branchEntry.totalMarks += result.totalMarks || 0;
      if (result.grade === 'Fail') branchEntry.failCount += 1;
      else branchEntry.passCount += 1;
    });

    Object.values(branchStats).forEach((entry) => {
      entry.avgMarks = entry.totalResults ? Number((entry.totalMarks / entry.totalResults).toFixed(2)) : 0;
      entry.passPercentage = entry.totalResults
        ? Number(((entry.passCount / entry.totalResults) * 100).toFixed(2))
        : 0;
    });

    res.status(200).json({ success: true, branchStats });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message || 'Failed to fetch branch stats' });
  }
};

export const getSemesterTrends = async (req, res) => {
  try {
    const results = await Result.find({ student: req.params.studentId }).sort({ semester: 1 }).lean();

    if (results.length === 0) {
      return res.status(404).json({ success: false, message: 'No results found for this student' });
    }

    const grouped = results.reduce((acc, result) => {
      acc[result.semester] ??= [];
      acc[result.semester].push(result);
      return acc;
    }, {});

    const trends = await Promise.all(
      Object.entries(grouped).map(async ([semester, semesterResults]) => ({
        semester: Number(semester),
        avgMarks: Number(
          (semesterResults.reduce((sum, result) => sum + (result.totalMarks || 0), 0) / semesterResults.length).toFixed(2)
        ),
        gpa: await calculateSemesterGPA(req.params.studentId, Number(semester)),
        subjectsCount: semesterResults.length,
      }))
    );

    res.status(200).json({ success: true, trends });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message || 'Failed to fetch semester trends' });
  }
};
