import { createContext, useEffect, useMemo, useState } from 'react';
import { jwtDecode } from 'jwt-decode';

export const AuthContext = createContext(null);

const getStoredToken = () => {
  if (typeof window === 'undefined') return null;
  return sessionStorage.getItem('token') || localStorage.getItem('token');
};

const getStoredProfile = () => {
  if (typeof window === 'undefined') return null;
  try {
    const stored =
      sessionStorage.getItem('user') ||
      localStorage.getItem('user') ||
      sessionStorage.getItem('teacher') ||
      localStorage.getItem('teacher');
    return JSON.parse(stored || 'null');
  } catch {
    return null;
  }
};

const decodeToken = (token) => {
  if (!token) return null;
  try {
    return jwtDecode(token);
  } catch {
    return null;
  }
};

export const AuthProvider = ({ children }) => {
  const [token, setToken] = useState(getStoredToken());
  const [user, setUser] = useState(() => {
    const storedProfile = getStoredProfile();
    const payload = decodeToken(getStoredToken());
    if (!payload && !storedProfile) return null;
    const resolvedId = payload?.id || payload?._id || storedProfile?._id || storedProfile?.id;
    return {
      ...storedProfile,
      ...payload,
      _id: resolvedId,
      id: resolvedId,
      role: payload?.role || storedProfile?.role || 'teacher',
    };
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const storedToken = getStoredToken();
    if (!storedToken) {
      setToken(null);
      setUser(null);
      setLoading(false);
      return;
    }

    const payload = decodeToken(storedToken);
    const profile = getStoredProfile();

    if (!payload) {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      localStorage.removeItem('teacher');
      sessionStorage.removeItem('token');
      sessionStorage.removeItem('user');
      sessionStorage.removeItem('teacher');
      setToken(null);
      setUser(null);
      setLoading(false);
      return;
    }

    const resolvedId = payload.id || payload._id || profile?._id || profile?.id;
    const resolvedUser = {
      ...profile,
      ...payload,
      _id: resolvedId,
      id: resolvedId,
      role: payload.role || profile?.role || 'teacher',
    };

    setToken(storedToken);
    setUser(resolvedUser);
    setLoading(false);
  }, []);

  useEffect(() => {
    if (!token) return;
    const payload = decodeToken(token);
    const profile = getStoredProfile();
    const resolvedId = payload?.id || payload?._id || profile?._id || profile?.id;
    setUser({
      ...profile,
      ...payload,
      _id: resolvedId,
      id: resolvedId,
      role: payload?.role || profile?.role || 'teacher',
    });
  }, [token]);

  // Merge updated fields (e.g. profilePic, name) into user state + storage
  const updateUser = (updatedFields) => {
    setUser((prev) => {
      const merged = { ...prev, ...updatedFields };
      const stored = {
        ...JSON.parse(
          localStorage.getItem('user') ||
          sessionStorage.getItem('user') ||
          localStorage.getItem('teacher') ||
          sessionStorage.getItem('teacher') ||
          'null'
        ),
        ...updatedFields,
      };
      const key = merged.role === 'teacher' ? 'teacher' : 'user';
      if (localStorage.getItem('token')) {
        localStorage.setItem('user', JSON.stringify(stored));
        if (merged.role === 'teacher') localStorage.setItem('teacher', JSON.stringify(stored));
      } else {
        sessionStorage.setItem('user', JSON.stringify(stored));
        if (merged.role === 'teacher') sessionStorage.setItem('teacher', JSON.stringify(stored));
      }
      return merged;
    });
  };

  const login = (newToken, profile, remember = true) => {
    if (!newToken) return;

    if (remember) {
      localStorage.setItem('token', newToken);
      if (profile) {
        localStorage.setItem('user', JSON.stringify(profile));
        if (profile.role === 'teacher') {
          localStorage.setItem('teacher', JSON.stringify(profile));
        } else {
          localStorage.removeItem('teacher');
        }
      }
      sessionStorage.removeItem('token');
      sessionStorage.removeItem('user');
      sessionStorage.removeItem('teacher');
    } else {
      sessionStorage.setItem('token', newToken);
      if (profile) {
        sessionStorage.setItem('user', JSON.stringify(profile));
        if (profile.role === 'teacher') {
          sessionStorage.setItem('teacher', JSON.stringify(profile));
        } else {
          sessionStorage.removeItem('teacher');
        }
      }
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      localStorage.removeItem('teacher');
    }

    const payload = decodeToken(newToken);
    const resolvedId = payload?.id || payload?._id || profile?._id || profile?.id;
    const resolvedUser = {
      ...profile,
      ...payload,
      _id: resolvedId,
      id: resolvedId,
      role: payload?.role || profile?.role || 'teacher',
    };

    setToken(newToken);
    setUser(resolvedUser);
  };

  const logout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    localStorage.removeItem('teacher');
    sessionStorage.removeItem('token');
    sessionStorage.removeItem('user');
    sessionStorage.removeItem('teacher');
    setToken(null);
    setUser(null);
  };

  const isAuthenticated = Boolean(token);

  const value = useMemo(
    () => ({ token, user, role: user?.role || null, login, logout, updateUser, isAuthenticated, loading }),
    [token, user, loading]
  );

  if (loading) {
    return (
      <div className='min-h-screen grid place-items-center bg-slate-50 text-slate-900'>
        <div className='rounded-3xl border border-slate-200 bg-white px-8 py-6 shadow-lg'>
          <p className='text-lg font-semibold'>Checking your session...</p>
          <p className='mt-2 text-sm text-slate-500'>Please wait while we validate your credentials.</p>
        </div>
      </div>
    );
  }

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};
