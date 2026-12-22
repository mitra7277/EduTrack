import Teacher from '../models/Teacher.model.js';
import generateToken from '../utils/generateToken.js';

// ✅ Register
export const registerTeacher = async (req, res) => {
  try {
    const { name, email, password, department } = req.body;

    if (!name || !email || !password || !department) {
      return res.status(400).json({ message: 'Please fill all fields' });
    }

    const existing = await Teacher.findOne({ email });
    if (existing) {
      return res.status(400).json({ message: 'Email already exists' });
    }

    const teacher = await Teacher.create({ name, email, password, department });
    const token = generateToken({ id: teacher._id, role: 'teacher' });
    const teacherData = teacher.toObject();
    delete teacherData.password;

    res.status(201).json({ success: true, token, teacher: teacherData });
  } catch (error) {
    console.error('❌ Teacher registration error:', error);
    res.status(500).json({ message: error.message || 'Registration failed' });
  }
};

// ✅ Login
export const loginTeacher = async (req, res) => {
  try {
    const { email, password } = req.body;

    const teacher = await Teacher.findOne({ email }).select('+password');

    if (!teacher || !(await teacher.comparePassword(password))) {
      return res.status(401).json({ message: 'Invalid credentials' });
    }

    const token = generateToken({ id: teacher._id, role: 'teacher' });
    const teacherData = teacher.toObject();
    delete teacherData.password;

    res.json({ success: true, token, teacher: teacherData });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// ✅ Profile
export const getTeacherProfile = async (req, res) => {
  res.json({ success: true, teacher: req.teacher });
};

// ============================================
// ADMIN MANAGEMENT ENDPOINTS
// ============================================

// ✅ Get All Teachers
export const getAllTeachers = async (req, res) => {
  try {
    const { department } = req.query;
    const filter = {};

    if (department) {
      filter.department = department;
    }

    const teachers = await Teacher.find(filter).select('-password').sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      count: teachers.length,
      teachers,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// ✅ Get Single Teacher
export const getTeacher = async (req, res) => {
  try {
    const teacher = await Teacher.findById(req.params.id).select('-password');

    if (!teacher) {
      return res.status(404).json({ success: false, message: 'Teacher not found' });
    }

    res.status(200).json({
      success: true,
      teacher,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// ✅ Create Teacher (Admin)
export const createTeacher = async (req, res) => {
  try {
    const { name, email, department, qualification, experience, password } = req.body;
    if (typeof password !== 'string' || password.length < 12) {
      return res.status(400).json({ success: false, message: 'Choose an initial password of at least 12 characters.' });
    }

    if (!name || !email || !department) {
      return res.status(400).json({
        success: false,
        message: 'Name, email, and department are required',
      });
    }

    const existingTeacher = await Teacher.findOne({ email });
    if (existingTeacher) {
      return res.status(409).json({
        success: false,
        message: 'Teacher with this email already exists',
      });
    }

    const teacher = new Teacher({
      name,
      email,
      department,
      qualification: qualification || '',
      experience: experience || 0,
      password,
    });

    await teacher.save();

    const teacherData = teacher.toObject();
    delete teacherData.password;

    res.status(201).json({
      success: true,
      message: 'Teacher created successfully',
      teacher: teacherData,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// ✅ Update Teacher (Admin)
export const updateTeacher = async (req, res) => {
  try {
    const { name, email, department, qualification, experience } = req.body;

    const teacher = await Teacher.findByIdAndUpdate(
      req.params.id,
      {
        name,
        email,
        department,
        qualification,
        experience,
      },
      { new: true, runValidators: true }
    ).select('-password');

    if (!teacher) {
      return res.status(404).json({ success: false, message: 'Teacher not found' });
    }

    res.status(200).json({
      success: true,
      message: 'Teacher updated successfully',
      teacher,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// ✅ Delete Teacher (Admin)
export const deleteTeacher = async (req, res) => {
  try {
    const teacher = await Teacher.findByIdAndDelete(req.params.id);

    if (!teacher) {
      return res.status(404).json({ success: false, message: 'Teacher not found' });
    }

    res.status(200).json({
      success: true,
      message: 'Teacher deleted successfully',
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};
