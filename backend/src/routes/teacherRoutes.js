import express from 'express';
import {
  registerTeacher,
  loginTeacher,
  getTeacherProfile,
  getAllTeachers,
  getTeacher,
  createTeacher,
  updateTeacher,
  deleteTeacher,
} from '../controllers/teacherController.js';

import { protect, authorize } from '../middlewares/rbacMiddleware.js';
import { validateObjectId, sanitizeInput } from '../middlewares/validation.middleware.js';

const router = express.Router();

// Public auth routes
router.post('/register', sanitizeInput, registerTeacher);
router.post('/login', sanitizeInput, loginTeacher);

// Protected profile route
router.get('/profile', protect, getTeacherProfile);

// ============================================
// ADMIN MANAGEMENT ROUTES
// ============================================

// Get all teachers (Protected - Admin only)
router.get(
  '/',
  sanitizeInput,
  protect,
  authorize('admin'),
  getAllTeachers
);

// Get single teacher (Protected - Admin only)
router.get(
  '/:id',
  sanitizeInput,
  validateObjectId,
  protect,
  authorize('admin'),
  getTeacher
);

// Create teacher (Protected - Admin only)
router.post(
  '/',
  sanitizeInput,
  protect,
  authorize('admin'),
  createTeacher
);

// Update teacher (Protected - Admin only)
router.put(
  '/:id',
  sanitizeInput,
  validateObjectId,
  protect,
  authorize('admin'),
  updateTeacher
);

// Delete teacher (Protected - Admin only)
router.delete(
  '/:id',
  sanitizeInput,
  validateObjectId,
  protect,
  authorize('admin'),
  deleteTeacher
);

export default router;