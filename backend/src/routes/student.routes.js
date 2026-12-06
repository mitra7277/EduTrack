import express from 'express';
import {
  addStudent,
  bulkImportStudents,
  getStudents,
  getStudent,
  getStudentProfile,
  updateStudent,
  updateStudentSection,
  deleteStudent,
} from '../controllers/student.controller.js';
import auth from '../middlewares/authMiddleware.js';
import { protect, authorize } from '../middlewares/rbacMiddleware.js';
import { validateStudent, validateObjectId, sanitizeInput } from '../middlewares/validation.middleware.js';

const router = express.Router();

// ============================================
// STUDENT ROUTES
// ============================================

// Add Student (Protected - Admin/Teacher only)
router.post(
  '/',
  sanitizeInput,
  validateStudent,
  protect,
  authorize('teacher', 'admin'),
  addStudent
);

router.post(
  '/bulk-import',
  sanitizeInput,
  protect,
  authorize('teacher', 'admin'),
  bulkImportStudents
);

// Get All Students
router.get(
  '/',
  sanitizeInput,
  getStudents
);

// Get Single Student
router.get(
  '/:id/profile',
  sanitizeInput,
  validateObjectId,
  getStudentProfile
);

router.get(
  '/:id',
  sanitizeInput,
  validateObjectId,
  getStudent
);

// Update Student Section (Protected)
router.put(
  '/:id/section',
  sanitizeInput,
  validateObjectId,
  protect,
  authorize('teacher', 'admin'),
  updateStudentSection
);

// Update Student (Protected)
router.put(
  '/:id',
  sanitizeInput,
  validateObjectId,
  validateStudent,
  protect,
  authorize('teacher', 'admin'),
  updateStudent
);

// Delete Student (Protected - Admin only)
router.delete(
  '/:id',
  sanitizeInput,
  validateObjectId,
  protect,
  authorize('admin'),
  deleteStudent
);

export default router;
