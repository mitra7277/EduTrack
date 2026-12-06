import express from 'express';
import {
  addResult,
  bulkImportResults,
  downloadStudentResultPdf,
  getResultGradePreview,
  getResults,
  getResult,
  updateResult,
  deleteResult,
} from '../controllers/result.controller.js';
import { protect, authorize, teacherOrAdmin } from '../middlewares/rbacMiddleware.js';
import { validateResult, validateObjectId, sanitizeInput } from '../middlewares/validation.middleware.js';

const router = express.Router();

// ============================================
// RESULT ROUTES
// ============================================

// Add Result (Protected - Teacher/Admin only)
router.post(
  '/',
  sanitizeInput,
  protect,
  teacherOrAdmin,
  validateResult,
  addResult
);

router.post(
  '/bulk-import',
  sanitizeInput,
  protect,
  teacherOrAdmin,
  bulkImportResults
);

router.get(
  '/grade-preview',
  sanitizeInput,
  protect,
  teacherOrAdmin,
  getResultGradePreview
);

router.get(
  '/:studentId/pdf',
  sanitizeInput,
  protect,
  downloadStudentResultPdf
);

// Get All Results
router.get(
  '/',
  sanitizeInput,
  protect,
  getResults
);

// Get Single Result
router.get(
  '/:id',
  sanitizeInput,
  validateObjectId,
  protect,
  getResult
);

// Update Result (Protected - Teacher/Admin only)
router.put(
  '/:id',
  sanitizeInput,
  validateObjectId,
  protect,
  teacherOrAdmin,
  validateResult,
  updateResult
);

// Delete Result (Protected - Admin only)
router.delete(
  '/:id',
  sanitizeInput,
  validateObjectId,
  protect,
  authorize('admin'),
  deleteResult
);

export default router;
