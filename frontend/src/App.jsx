import { createBrowserRouter, RouterProvider, Navigate } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';

import Landing from './pages/Landing';
import Login from './pages/Login';
import Register from './pages/Register';
import Dashboard from './pages/Dashboard';
import Students from './pages/Students';
import Results from './pages/Results';
import Subjects from './pages/Subjects';
import Analytics from './pages/Analytics';
import NotFound from './pages/NotFound';
import StudentProfile from './pages/StudentProfile';
import Attendance from './pages/Attendance';
import AnalyticsPage from './pages/AnalyticsPage';
import AdminDashboard from './pages/AdminDashboard';
import StudentDashboard from './pages/StudentDashboard';
import TeacherDashboard from './pages/TeacherDashboard';
import ViewAttendance from './pages/ViewAttendance';
import StudentAttendance from './pages/StudentAttendance';
import StudentResults from './pages/StudentResults';
import TeacherManagement from './pages/TeacherManagement';
import BranchManagement from './pages/BranchManagement';
import ProfilePage from './pages/ProfilePage';

import Layout from './components/Layout';
import RoleRoute from './routes/RoleRoute.jsx';
import { AuthProvider } from './context/AuthContext.jsx';

const router = createBrowserRouter(
  [
    // Public routes — no Layout
    { path: '/', element: <Landing /> },
    { path: '/login', element: <Login /> },
    { path: '/register', element: <Register /> },

    // Admin routes — all wrapped in Layout
    {
      path: '/admin-dashboard',
      element: (
        <RoleRoute allowedRoles={['admin']}>
          <Layout><AdminDashboard /></Layout>
        </RoleRoute>
      ),
    },
    {
      path: '/teachers',
      element: (
        <RoleRoute allowedRoles={['admin']}>
          <Layout><TeacherManagement /></Layout>
        </RoleRoute>
      ),
    },
    {
      path: '/branches',
      element: (
        <RoleRoute allowedRoles={['admin']}>
          <Layout><BranchManagement /></Layout>
        </RoleRoute>
      ),
    },

    // Teacher routes — all wrapped in Layout
    {
      path: '/teacher-dashboard',
      element: (
        <RoleRoute allowedRoles={['teacher']}>
          <Layout><TeacherDashboard /></Layout>
        </RoleRoute>
      ),
    },
    {
      path: '/dashboard',
      element: (
        <RoleRoute allowedRoles={['teacher', 'admin']}>
          <Layout><Dashboard /></Layout>
        </RoleRoute>
      ),
    },

    // Student routes — all wrapped in Layout
    {
      path: '/student-dashboard',
      element: (
        <RoleRoute allowedRoles={['student']}>
          <Layout><StudentDashboard /></Layout>
        </RoleRoute>
      ),
    },
    {
      path: '/student-attendance',
      element: (
        <RoleRoute allowedRoles={['student']}>
          <Layout><StudentAttendance /></Layout>
        </RoleRoute>
      ),
    },
    {
      path: '/student-results',
      element: (
        <RoleRoute allowedRoles={['student']}>
          <Layout><StudentResults /></Layout>
        </RoleRoute>
      ),
    },

    // Shared authenticated routes — all wrapped in Layout
    {
      path: '/students',
      element: (
        <RoleRoute allowedRoles={['teacher', 'admin']}>
          <Layout><Students /></Layout>
        </RoleRoute>
      ),
    },
    {
      path: '/student/:studentId',
      element: (
        <RoleRoute allowedRoles={['admin', 'teacher', 'student']}>
          <Layout><StudentProfile /></Layout>
        </RoleRoute>
      ),
    },
    {
      path: '/attendance',
      element: (
        <RoleRoute allowedRoles={['teacher', 'admin']}>
          <Layout><Attendance /></Layout>
        </RoleRoute>
      ),
    },
    {
      path: '/mark-attendance',
      element: <Navigate to='/attendance' replace />,
    },
    {
      path: '/view-attendance',
      element: (
        <RoleRoute allowedRoles={['teacher', 'admin', 'student']}>
          <Layout><ViewAttendance /></Layout>
        </RoleRoute>
      ),
    },
    {
      path: '/results',
      element: (
        <RoleRoute allowedRoles={['teacher', 'admin']}>
          <Layout><Results /></Layout>
        </RoleRoute>
      ),
    },
    {
      path: '/subjects',
      element: (
        <RoleRoute allowedRoles={['teacher', 'admin']}>
          <Layout><Subjects /></Layout>
        </RoleRoute>
      ),
    },
    {
      path: '/analytics',
      element: (
        <RoleRoute allowedRoles={['teacher', 'admin']}>
          <Layout><Analytics /></Layout>
        </RoleRoute>
      ),
    },
    {
      path: '/analytics-dashboard',
      element: (
        <RoleRoute allowedRoles={['teacher', 'admin']}>
          <Layout><AnalyticsPage /></Layout>
        </RoleRoute>
      ),
    },
    {
      path: '/profile',
      element: (
        <RoleRoute allowedRoles={['admin', 'teacher', 'student']}>
          <Layout><ProfilePage /></Layout>
        </RoleRoute>
      ),
    },

    // 404 — no Layout
    { path: '*', element: <NotFound /> },
  ],
  {
    future: {
      v7_startTransition: true,
      v7_relativeSplatPath: true,
    },
  }
);

function App() {
  return (
    <AuthProvider>
      <Toaster position='top-right' toastOptions={{ duration: 4000, success: { icon: '✅' }, error: { icon: '⚠️' } }} />
      <RouterProvider router={router} />
    </AuthProvider>
  );
}

export default App;
