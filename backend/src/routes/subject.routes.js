import express from 'express';
import {
  addSubject,
  getSubjects,
  getSubject,
  updateSubject,
  deleteSubject,
} from '../controllers/subject.controller.js';
import { protect, authorize } from '../middlewares/rbacMiddleware.js';

const router = express.Router();

router.post('/', protect, authorize('admin', 'teacher'), addSubject);
router.get('/', getSubjects);
router.get('/:id', getSubject);
router.put('/:id', protect, authorize('admin', 'teacher'), updateSubject);
router.delete('/:id', protect, authorize('admin'), deleteSubject);

export default router;
