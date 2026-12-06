import { useContext, useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext.jsx';

function ProfileAvatar({ src, name }) {
  const initials = (name || '?')
    .split(' ')
    .map((w) => w[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();
  if (src)
    return (
      <img
        src={src}
        alt={name}
        className='h-8 w-8 rounded-full object-cover ring-2 ring-blue-400'
      />
    );
  return (
    <span className='flex h-8 w-8 items-center justify-center rounded-full bg-gradient-to-br from-blue-400 to-cyan-400 text-xs font-bold text-slate-950'>
      {initials}
    </span>
  );
}

const Navbar = () => {
  const { isAuthenticated, user, logout } = useContext(AuthContext);
  const navigate = useNavigate();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const dropdownRef = useRef(null);

  const role = user?.role || 'guest';
  const isAdmin   = role === 'admin';
  const isTeacher = role === 'teacher';
  const isStudent = role === 'student';

  // Close dropdown on outside click
  useEffect(() => {
    const handler = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target))
        setDropdownOpen(false);
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  const handleLogout = () => {
    logout();
    navigate('/login');
    setMobileMenuOpen(false);
    setDropdownOpen(false);
  };

  const navLinks = [
    { to: '/', label: 'Home', show: true },
    // Admin
    { to: '/admin-dashboard',   label: 'Dashboard',       show: isAuthenticated && isAdmin },
    { to: '/students',          label: 'Students',         show: isAuthenticated && isAdmin },
    { to: '/teachers',          label: 'Teachers',         show: isAuthenticated && isAdmin },
    { to: '/attendance',        label: 'Attendance',       show: isAuthenticated && isAdmin },
    { to: '/analytics',         label: 'Analytics',        show: isAuthenticated && isAdmin },
    // Teacher
    { to: '/teacher-dashboard', label: 'Dashboard',        show: isAuthenticated && isTeacher },
    { to: '/attendance',        label: 'Attendance',       show: isAuthenticated && isTeacher },
    { to: '/students',          label: 'Students',         show: isAuthenticated && isTeacher },
    { to: '/subjects',          label: 'Subjects',         show: isAuthenticated && isTeacher },
    { to: '/results',           label: 'Results',          show: isAuthenticated && isTeacher },
    // Student
    { to: '/student-dashboard', label: 'Dashboard',        show: isAuthenticated && isStudent },
    { to: '/student-attendance',label: 'Attendance',       show: isAuthenticated && isStudent },
    { to: '/student-results',   label: 'Results',          show: isAuthenticated && isStudent },
  ];

  return (
    <nav className='sticky top-0 z-50 border-b border-blue-800/30 bg-slate-950/95 backdrop-blur-lg text-white shadow-lg'>
      <div className='max-w-7xl mx-auto px-4 sm:px-6'>
        <div className='flex items-center justify-between h-16'>

          {/* Logo */}
          <Link to='/' className='flex items-center gap-2 flex-shrink-0'>
            <span className='text-xl font-bold bg-gradient-to-r from-blue-400 to-cyan-300 bg-clip-text text-transparent'>
              📚 EduTrack
            </span>
          </Link>

          {/* Desktop nav links */}
          <div className='hidden md:flex items-center gap-1'>
            {navLinks.map((link) =>
              link.show ? (
                <Link
                  key={link.to + link.label}
                  to={link.to}
                  className='px-3 py-2 rounded-lg text-sm font-medium text-slate-300 hover:text-white hover:bg-blue-500/20 transition'
                >
                  {link.label}
                </Link>
              ) : null
            )}
          </div>

          {/* Right section */}
          <div className='hidden md:flex items-center gap-3'>
            {isAuthenticated ? (
              /* Profile dropdown */
              <div className='relative' ref={dropdownRef}>
                <button
                  onClick={() => setDropdownOpen((o) => !o)}
                  className='flex items-center gap-2 rounded-xl border border-blue-500/30 bg-blue-500/10 px-3 py-1.5 hover:bg-blue-500/20 transition'
                >
                  <ProfileAvatar src={user?.profilePic} name={user?.name} />
                  <div className='text-left'>
                    <p className='text-sm font-semibold text-white leading-tight'>{user?.name || 'User'}</p>
                    <p className='text-xs text-slate-400 capitalize'>{role}</p>
                  </div>
                  <span className='ml-1 text-slate-400 text-xs'>{dropdownOpen ? '▲' : '▼'}</span>
                </button>

                {dropdownOpen && (
                  <div className='absolute right-0 mt-2 w-52 rounded-2xl border border-slate-700 bg-slate-900 shadow-xl py-1 z-50'>
                    <div className='flex items-center gap-3 px-4 py-3 border-b border-slate-700'>
                      <ProfileAvatar src={user?.profilePic} name={user?.name} />
                      <div className='min-w-0'>
                        <p className='truncate text-sm font-semibold text-white'>{user?.name}</p>
                        <p className='truncate text-xs text-slate-400'>{user?.email}</p>
                      </div>
                    </div>

                    <button
                      onClick={() => { navigate('/profile'); setDropdownOpen(false); }}
                      className='flex w-full items-center gap-2 px-4 py-2.5 text-sm text-slate-300 hover:bg-slate-800 hover:text-white transition'
                    >
                      <span>👤</span> My Profile
                    </button>

                    <div className='my-1 border-t border-slate-700' />

                    <button
                      onClick={handleLogout}
                      className='flex w-full items-center gap-2 px-4 py-2.5 text-sm text-rose-400 hover:bg-slate-800 hover:text-rose-300 transition'
                    >
                      <span>🚪</span> Sign Out
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <>
                <Link
                  to='/login'
                  className='px-4 py-2 text-sm font-semibold text-white border border-blue-400/50 rounded-lg hover:border-blue-400 hover:bg-blue-500/10 transition'
                >
                  Sign In
                </Link>
                <Link
                  to='/register'
                  className='px-4 py-2 text-sm font-semibold text-slate-950 bg-gradient-to-r from-blue-400 to-cyan-400 rounded-lg hover:shadow-lg hover:shadow-blue-500/50 transition'
                >
                  Get Started
                </Link>
              </>
            )}
          </div>

          {/* Mobile menu button */}
          <button
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className='md:hidden p-2 rounded-lg hover:bg-blue-500/20 transition'
          >
            {mobileMenuOpen ? '✕' : '☰'}
          </button>
        </div>

        {/* Mobile menu */}
        {mobileMenuOpen && (
          <div className='md:hidden pb-4 border-t border-blue-800/30'>
            <div className='space-y-1 py-4'>
              {navLinks.map((link) =>
                link.show ? (
                  <Link
                    key={link.to + link.label}
                    to={link.to}
                    onClick={() => setMobileMenuOpen(false)}
                    className='block px-4 py-2 rounded-lg text-sm font-medium text-slate-300 hover:text-white hover:bg-blue-500/20 transition'
                  >
                    {link.label}
                  </Link>
                ) : null
              )}
            </div>

            {isAuthenticated && (
              <div className='px-4 pt-3 border-t border-blue-800/30 space-y-2'>
                <div className='flex items-center gap-3 mb-3'>
                  <ProfileAvatar src={user?.profilePic} name={user?.name} />
                  <div>
                    <p className='text-sm font-semibold text-white'>{user?.name}</p>
                    <p className='text-xs text-slate-400 capitalize'>{role}</p>
                  </div>
                </div>
                <button
                  onClick={() => { navigate('/profile'); setMobileMenuOpen(false); }}
                  className='block w-full text-left px-4 py-2 rounded-lg text-sm text-slate-300 hover:bg-blue-500/20 transition'
                >
                  👤 View / Edit Profile
                </button>
                <button
                  onClick={handleLogout}
                  className='w-full px-4 py-2 text-sm font-semibold text-white border border-red-400/50 rounded-lg hover:bg-red-500/10 transition'
                >
                  Sign Out
                </button>
              </div>
            )}

            {!isAuthenticated && (
              <div className='flex gap-2 px-4 pt-4 border-t border-blue-800/30'>
                <Link
                  to='/login'
                  onClick={() => setMobileMenuOpen(false)}
                  className='flex-1 px-4 py-2 text-sm font-semibold text-white border border-blue-400/50 rounded-lg text-center'
                >
                  Sign In
                </Link>
                <Link
                  to='/register'
                  onClick={() => setMobileMenuOpen(false)}
                  className='flex-1 px-4 py-2 text-sm font-semibold text-slate-950 bg-gradient-to-r from-blue-400 to-cyan-400 rounded-lg text-center'
                >
                  Get Started
                </Link>
              </div>
            )}
          </div>
        )}
      </div>
    </nav>
  );
};

export default Navbar;
