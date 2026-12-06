import jwt from 'jsonwebtoken';
import mongoose from 'mongoose';
import User from '../models/User.model.js';

/**
 * Legacy auth middleware — now resolves against the User model so that
 * admin, teacher, and student accounts all authenticate correctly.
 * Previously used Teacher.findById which failed for non-teacher roles.
 */
const auth = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({ success: false, message: 'No token provided' });
    }

    const token = authHeader.split(' ')[1];

    if (!token) {
      return res.status(401).json({ success: false, message: 'No token provided' });
    }

    let decoded;
    try {
      decoded = jwt.verify(token, process.env.JWT_SECRET || 'change_this_secret');
    } catch (err) {
      if (err.name === 'TokenExpiredError') {
        return res.status(401).json({ success: false, message: 'Token has expired. Please log in again.' });
      }
      return res.status(401).json({ success: false, message: 'Invalid token. Please log in again.' });
    }

    // Check DB connectivity before querying
    if (mongoose.connection.readyState !== 1) {
      return res.status(503).json({ success: false, message: 'Database unavailable. Please try again shortly.' });
    }

    const userId = decoded._id || decoded.id;
    const user = await User.findById(userId).select('-password');

    if (!user) {
      return res.status(401).json({ success: false, message: 'Account not found. Please log in again.' });
    }

    if (user.status === 'inactive') {
      return res.status(403).json({ success: false, message: 'Your account has been deactivated.' });
    }

    // Normalise req.user so all downstream code can use either ._id or .id
    req.user = {
      _id: user._id,
      id: user._id.toString(),
      name: user.name,
      email: user.email,
      role: user.role,
      teacherId: user.teacherId || null,
      studentId: user.studentId || null,
      department: user.department || '',
    };

    // Keep legacy req.teacher populated for any old controllers that still read it
    req.teacher = req.user;

    next();
  } catch (error) {
    if (error.name === 'MongoServerSelectionError' || error.name === 'MongoNetworkError') {
      console.error('AUTH DB ERROR:', error.message);
      return res.status(503).json({ success: false, message: 'Database unavailable. Please try again shortly.' });
    }
    console.error('AUTH ERROR:', error);
    res.status(500).json({ success: false, message: 'Authentication error' });
  }
};

export default auth;
