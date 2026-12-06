import jwt from 'jsonwebtoken';

/**
 * protect — verifies the JWT and sets req.user.
 * Does NOT hit the database; use authMiddleware when a DB lookup is needed.
 * Uses only process.env.JWT_SECRET — no insecure fallback.
 */
export const protect = (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({ success: false, message: 'No token provided' });
    }

    const token = authHeader.split(' ')[1];

    if (!token) {
      return res.status(401).json({ success: false, message: 'No token provided' });
    }

    const secret = process.env.JWT_SECRET;
    if (!secret) {
      console.error('JWT_SECRET is not set in environment variables');
      return res.status(500).json({ success: false, message: 'Server configuration error' });
    }

    let decoded;
    try {
      decoded = jwt.verify(token, secret);
    } catch (err) {
      if (err.name === 'TokenExpiredError') {
        return res.status(401).json({ success: false, message: 'Token has expired. Please log in again.' });
      }
      return res.status(401).json({ success: false, message: 'Invalid token. Please log in again.' });
    }

    // Normalise both _id and id so all controllers work regardless of which they read
    const resolvedId = decoded._id || decoded.id;
    req.user = {
      ...decoded,
      _id: resolvedId,
      id: resolvedId,
    };

    next();
  } catch (error) {
    console.error('PROTECT ERROR:', error);
    res.status(500).json({ success: false, message: 'Authentication error' });
  }
};

// Authorize specific roles
export const authorize = (...roles) => (req, res, next) => {
  if (!req.user?.role) {
    return res.status(401).json({ success: false, message: 'Not authenticated' });
  }
  if (!roles.includes(req.user.role)) {
    return res.status(403).json({
      success: false,
      message: `Access denied. Required role: ${roles.join(' or ')}. Your role: ${req.user.role}`,
    });
  }
  next();
};

// Admin only
export const adminOnly = (req, res, next) => {
  if (req.user?.role !== 'admin') {
    return res.status(403).json({ success: false, message: 'Admin access required' });
  }
  next();
};

// Teacher or Admin
export const teacherOrAdmin = (req, res, next) => {
  if (!['teacher', 'admin'].includes(req.user?.role)) {
    return res.status(403).json({ success: false, message: 'Teacher or admin access required' });
  }
  next();
};

// Student or Admin
export const studentOrAdmin = (req, res, next) => {
  if (!['student', 'admin'].includes(req.user?.role)) {
    return res.status(403).json({ success: false, message: 'Student or admin access required' });
  }
  next();
};
