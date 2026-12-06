export const getDefaultRouteForRole = (role) => {
  if (role === 'admin') return '/admin-dashboard';
  if (role === 'teacher') return '/teacher-dashboard';
  if (role === 'student') return '/student-dashboard';
  return '/dashboard';
};

export const getRoleLabel = (role) => {
  if (role === 'admin') return 'Admin';
  if (role === 'student') return 'Student';
  if (role === 'teacher') return 'Teacher';
  return 'User';
};
