import User from '../models/User.model.js';
import generateToken from '../utils/generateToken.js';
import { uploadProfilePic } from '../middlewares/upload.middleware.js';

const buildUserProfile = (user) => ({
  id: user._id,
  name: user.name,
  email: user.email,
  role: user.role || 'teacher',
  department: user.department || '',
  semester: user.semester || null,
  teacherId: user.teacherId || null,
  studentId: user.studentId || null,
  profilePic: user.profilePic || '',
  lastLogin: user.lastLogin || null,
});

const getAuthPayload = (user) => ({
  id: user._id,
  role: user.role,
  teacherId: user.teacherId || undefined,
  studentId: user.studentId || undefined,
});

// Register User
export const registerTeacher = async (req, res) => {
  try {
    const { name, email, password, role, department, semester } = req.body;

    const normalizedRole = role || 'teacher';
    // Accept semester as number or numeric string
    const semesterValue = semester !== undefined && semester !== null && semester !== ''
      ? Number(semester)
      : undefined;

    console.log(`[REGISTER] Payload: email=${email}, role=${normalizedRole}, department=${department}, semester=${semesterValue}`);

    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(409).json({ success: false, message: 'Email already registered' });
    }

    const user = new User({
      name,
      email,
      password,
      role: normalizedRole,
      department: normalizedRole === 'teacher' ? department : undefined,
      semester: normalizedRole === 'student' ? semesterValue : undefined,
    });

    const saved = await user.save();
    console.log(`[REGISTER] Saved user _id=${saved._id}, role=${saved.role}`);

    const token = generateToken(getAuthPayload(saved));
    const profile = buildUserProfile(saved);

    return res.status(201).json({
      success: true,
      message: 'Account created successfully',
      token,
      user: profile,
    });
  } catch (error) {
    console.error('❌ Registration error:', error.message, error.errors || '');
    // Surface Mongoose validation errors clearly
    if (error.name === 'ValidationError') {
      const messages = Object.values(error.errors).map((e) => e.message);
      return res.status(400).json({ success: false, message: messages.join(', '), errors: messages });
    }
    if (error.code === 11000) {
      return res.status(409).json({ success: false, message: 'Email already registered' });
    }
    res.status(500).json({ success: false, message: error.message || 'Registration failed. Please try again.' });
  }
};

// Login User
export const loginTeacher = async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ success: false, message: 'Please provide email and password' });
    }

    console.log(`[LOGIN] email="${email}" password_length=${password.length}`);

    // Primary lookup: User collection
    const user = await User.findOne({ email }).select('+password');
    console.log(`[LOGIN] User found: ${!!user} | hash: ${user?.password?.substring(0, 20)}...`);

    if (user) {
      const match = await user.comparePassword(password);
      console.log(`[LOGIN] bcrypt.compare result: ${match}`);

      if (!match) {
        return res.status(401).json({ success: false, message: 'Invalid credentials' });
      }

      await User.findByIdAndUpdate(user._id, { lastLogin: new Date() });
      const token = generateToken(getAuthPayload(user));
      return res.status(200).json({
        success: true,
        message: 'Logged in successfully',
        token,
        user: buildUserProfile(user),
      });
    }

    // Fallback: Teacher collection (legacy / seeded accounts)
    const Teacher = (await import('../models/Teacher.model.js')).default;
    const teacher = await Teacher.findOne({ email }).select('+password');
    console.log(`[LOGIN] Teacher fallback found: ${!!teacher} | hash: ${teacher?.password?.substring(0, 20)}...`);

    if (!teacher) {
      return res.status(401).json({ success: false, message: 'Invalid credentials' });
    }

    const teacherMatch = await teacher.comparePassword(password);
    console.log(`[LOGIN] Teacher bcrypt.compare result: ${teacherMatch}`);

    if (!teacherMatch) {
      return res.status(401).json({ success: false, message: 'Invalid credentials' });
    }

    // Migrate into User collection using raw insertOne to preserve the existing hash
    await User.collection.insertOne({
      _id: new (await import('mongoose')).default.Types.ObjectId(),
      name: teacher.name,
      email: teacher.email,
      password: teacher.password,   // already-hashed — skip pre-save hook via raw insert
      role: 'teacher',
      department: teacher.department || 'General',
      teacherId: teacher._id,
      profilePic: '',
      status: 'active',
      lastLogin: new Date(),
      createdAt: new Date(),
      updatedAt: new Date(),
      __v: 0,
    });
    console.log(`[LOGIN] Migrated teacher ${email} → users collection`);

    const migratedUser = await User.findOne({ email });
    const token = generateToken(getAuthPayload(migratedUser));
    return res.status(200).json({
      success: true,
      message: 'Logged in successfully',
      token,
      user: buildUserProfile(migratedUser),
    });
  } catch (error) {
    console.error('[LOGIN ERROR]:', error.message);
    res.status(500).json({ success: false, message: error.message });
  }
};

// Get Authenticated Profile
export const getTeacherProfile = async (req, res) => {
  try {
    const user = await User.findById(req.user?._id || req.user?.id).select('-password');

    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    const profile = buildUserProfile(user);

    res.status(200).json({
      success: true,
      user: profile,
      teacher: profile,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// Update Profile (name, department, phone)
export const updateProfile = async (req, res) => {
  try {
    const userId = req.user?._id || req.user?.id;
    const { name, department, phone } = req.body;

    const user = await User.findById(userId);
    if (!user) return res.status(404).json({ success: false, message: 'User not found' });

    if (name) user.name = name.trim();
    if (department && user.role === 'teacher') user.department = department.trim();
    if (phone) user.phone = phone.trim();

    await user.save();
    const profile = buildUserProfile(user);

    res.status(200).json({ success: true, message: 'Profile updated successfully', user: profile });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// Upload Profile Picture
export const uploadProfilePicController = (req, res) => {
  uploadProfilePic(req, res, async (err) => {
    if (err) return res.status(400).json({ success: false, message: err.message });
    if (!req.file) return res.status(400).json({ success: false, message: 'No file uploaded' });

    try {
      const userId = req.user?._id || req.user?.id;
      const user = await User.findById(userId);
      if (!user) return res.status(404).json({ success: false, message: 'User not found' });

      const baseUrl = `${req.protocol}://${req.get('host')}`;
      user.profilePic = `${baseUrl}/uploads/${req.file.filename}`;
      await user.save();

      const profile = buildUserProfile(user);
      res.status(200).json({ success: true, message: 'Profile picture updated', user: profile });
    } catch (error) {
      res.status(500).json({ success: false, message: error.message });
    }
  });
};
