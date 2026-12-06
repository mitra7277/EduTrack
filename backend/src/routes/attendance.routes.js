import express from 'express';
import {
  addAttendance,
  getAttendance,
  saveAttendance,
  getStudentAttendance,
  getSubjectAttendance,
  updateAttendance,
  bulkAddAttendance,
  getAttendanceStats,
} from '../controllers/attendance.controller.js';
import { protect, teacherOrAdmin } from '../middlewares/rbacMiddleware.js';
import { validateAttendance, validateObjectId, sanitizeInput } from '../middlewares/validation.middleware.js';

const router = express.Router();

// ============================================
// ATTENDANCE ROUTES
// ============================================

// Add single attendance record (Protected - Teacher/Admin only)
router.post(
  '/add',
  sanitizeInput,
  protect,
  teacherOrAdmin,
  validateAttendance,
  addAttendance
);

// Save attendance records (Protected - Teacher/Admin only)
router.post(
  '/',
  sanitizeInput,
  protect,
  teacherOrAdmin,
  saveAttendance
);

// Get attendance records with filters (Protected - Teacher/Admin only)
router.get(
  '/',
  sanitizeInput,
  protect,
  teacherOrAdmin,
  getAttendance
);

// Get student attendance — student can only fetch their own; teacher/admin can fetch any
router.get(
  '/student/:studentId',
  sanitizeInput,
  validateObjectId,
  protect,
  getStudentAttendance
);

// Get subject attendance (Protected - Teacher/Admin only)
router.get(
  '/subject/:subjectId',
  sanitizeInput,
  validateObjectId,
  protect,
  teacherOrAdmin,
  getSubjectAttendance
);

// Update attendance (Protected - Teacher/Admin only)
router.put(
  '/update/:id',
  sanitizeInput,
  validateObjectId,
  protect,
  teacherOrAdmin,
  validateAttendance,
  updateAttendance
);

// Bulk add attendance (Protected - Teacher/Admin only)
router.post(
  '/bulk-add',
  sanitizeInput,
  protect,
  teacherOrAdmin,
  bulkAddAttendance
);

// Get attendance statistics (Protected - Teacher/Admin only)
router.get(
  '/stats',
  sanitizeInput,
  protect,
  teacherOrAdmin,
  getAttendanceStats
);

export default router;
