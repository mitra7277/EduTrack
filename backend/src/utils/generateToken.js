import jwt from 'jsonwebtoken';

const serializeId = (value) => {
  if (!value) return undefined;
  if (typeof value === 'string') return value;
  if (typeof value.toString === 'function') return value.toString();
  return value;
};

const generateToken = (subject, role = 'teacher', extra = {}) => {
  const secret = process.env.JWT_SECRET || 'change_this_secret';
  const expiresIn = process.env.JWT_EXPIRES_IN || '1d';

  const payload =
    subject && typeof subject === 'object' && !Array.isArray(subject)
      ? {
          id: serializeId(subject.id || subject._id),
          role: subject.role || role,
          ...(subject.teacherId ? { teacherId: serializeId(subject.teacherId) } : {}),
          ...(subject.studentId ? { studentId: serializeId(subject.studentId) } : {}),
        }
      : {
          id: serializeId(subject),
          role,
          ...extra,
        };

  if (!process.env.JWT_SECRET) {
    console.warn('JWT_SECRET is not defined. Using a development fallback. Set JWT_SECRET in .env for production.');
  }

  return jwt.sign(payload, secret, {
    expiresIn,
  });
};

export default generateToken;
