import express from 'express';
import {
  registerTeacher,
  loginTeacher,
  getTeacherProfile,
  updateProfile,
  uploadProfilePicController,
} from '../controllers/auth.controller.js';
import { protect } from '../middlewares/rbacMiddleware.js';
import { validateAuthCredentials, validateUserRegistration, sanitizeInput } from '../middlewares/validation.middleware.js';

const router = express.Router();

router.post('/register', sanitizeInput, validateUserRegistration, registerTeacher);
router.post('/login', sanitizeInput, validateAuthCredentials, loginTeacher);
router.get('/profile', sanitizeInput, protect, getTeacherProfile);
router.put('/profile', sanitizeInput, protect, updateProfile);
router.post('/profile/upload-pic', protect, uploadProfilePicController);

export default router;
