import { useContext, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { AuthContext } from '../context/AuthContext.jsx';
import { getResults, getStudentAttendance } from '../services/api.js';

export default function StudentDashboard() {
  const navigate = useNavigate();
  const { user, isAuthenticated } = useContext(AuthContext);
  const [attendance, setAttendance] = useState([]);
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(true);
  const [attendanceSummary, setAttendanceSummary] = useState({
    total: 0,
    present: 0,
    absent: 0,
    leave: 0,
    percentage: 0,
  });

  useEffect(() => {
    if (!isAuthenticated || user?.role !== 'student') {
      navigate('/login');
      return;
    }

    const fetchStudentData = async () => {
      try {
        setLoading(true);

        // Resolve student's own MongoDB _id from JWT payload
        const studentId = user?.studentId || user?._id || user?.id;
        if (!studentId) {
          toast.error('Student ID not found');
          return;
        }

        const [resultsRes, attendanceRes] = await Promise.all([
          getResults({ studentId }),
          getStudentAttendance(studentId),
        ]);

        const studentResults = resultsRes.data.results || [];
        setResults(studentResults);

        const attendanceRecords = attendanceRes.data.records || [];
        setAttendance(attendanceRecords);

        const total = attendanceRecords.length;
        const present = attendanceRecords.filter((r) => r.status === 'present').length;
        const absent = attendanceRecords.filter((r) => r.status === 'absent').length;
        const leave = attendanceRecords.filter((r) => r.status === 'leave').length;
        setAttendanceSummary({
          total,
          present,
          absent,
          leave,
          percentage: total > 0 ? ((present / total) * 100).toFixed(1) : 0,
        });
      } catch (error) {
        console.error('Dashboard data fetch failed:', error?.message);
      } finally {
        setLoading(false);
      }
    };

    fetchStudentData();
  }, [isAuthenticated, user?.email, user?.role, navigate]);

  if (loading) {
    return (
      <div className='flex items-center justify-center min-h-screen'>
        <div className='text-xl text-gray-600'>Loading your dashboard...</div>
      </div>
    );
  }

  return (
    <div className='min-h-screen bg-gradient-to-br from-slate-50 to-slate-100'>
      {/* Welcome Header Section */}
      <div className='bg-gradient-to-r from-blue-600 via-purple-600 to-indigo-600 text-white shadow-lg'>
        <div className='max-w-7xl mx-auto px-6 py-10'>
          <h1 className='text-4xl font-bold tracking-tight'>Welcome back, {user?.name}! 👋</h1>
          <p className='text-blue-100 mt-2 text-lg'>Semester {user?.semester} • Student Dashboard</p>
        </div>
      </div>

      {/* Main Content */}
      <main className='max-w-7xl mx-auto px-6 py-10'>
        {/* Attendance Overview Section */}
        <div className='mb-12'>
          <div className='flex items-center gap-3 mb-6'>
            <div className='text-3xl'>📚</div>
            <h2 className='text-2xl font-bold text-gray-800'>Attendance Overview</h2>
          </div>
          
          {/* Stats Grid */}
          <div className='grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5'>
            {/* Total Classes */}
            <div className='bg-white rounded-xl shadow-md hover:shadow-lg transition-shadow p-6 border-t-4 border-blue-500'>
              <div className='flex items-center justify-between'>
                <div>
                  <p className='text-gray-600 text-sm font-medium uppercase tracking-wide'>Total Classes</p>
                  <p className='text-4xl font-bold text-blue-600 mt-3'>{attendanceSummary.total}</p>
                </div>
                <div className='text-4xl opacity-20'>📖</div>
              </div>
            </div>

            {/* Present */}
            <div className='bg-white rounded-xl shadow-md hover:shadow-lg transition-shadow p-6 border-t-4 border-green-500'>
              <div className='flex items-center justify-between'>
                <div>
                  <p className='text-gray-600 text-sm font-medium uppercase tracking-wide'>Present</p>
                  <p className='text-4xl font-bold text-green-600 mt-3'>{attendanceSummary.present}</p>
                </div>
                <div className='text-4xl opacity-20'>✓</div>
              </div>
            </div>

            {/* Absent */}
            <div className='bg-white rounded-xl shadow-md hover:shadow-lg transition-shadow p-6 border-t-4 border-red-500'>
              <div className='flex items-center justify-between'>
                <div>
                  <p className='text-gray-600 text-sm font-medium uppercase tracking-wide'>Absent</p>
                  <p className='text-4xl font-bold text-red-600 mt-3'>{attendanceSummary.absent}</p>
                </div>
                <div className='text-4xl opacity-20'>✕</div>
              </div>
            </div>

            {/* Attendance Percentage */}
            <div className='bg-white rounded-xl shadow-md hover:shadow-lg transition-shadow p-6 border-t-4 border-amber-500'>
              <div className='flex items-center justify-between'>
                <div>
                  <p className='text-gray-600 text-sm font-medium uppercase tracking-wide'>Attendance %</p>
                  <p className='text-4xl font-bold text-amber-600 mt-3'>{attendanceSummary.percentage}%</p>
                </div>
                <div className='text-4xl opacity-20'>📊</div>
              </div>
            </div>
          </div>
        </div>

        {/* Academic Performance Section */}
        <div className='grid grid-cols-1 lg:grid-cols-2 gap-8 mb-12'>
          {/* Attendance Details Card */}
          <div className='bg-white rounded-xl shadow-md overflow-hidden hover:shadow-lg transition-shadow'>
            <div className='bg-gradient-to-r from-blue-50 to-blue-100 px-6 py-5 border-b-2 border-blue-200'>
              <div className='flex items-center gap-3'>
                <span className='text-2xl'>📋</span>
                <h3 className='text-xl font-bold text-gray-800'>Your Attendance</h3>
              </div>
              <p className='text-sm text-gray-600 mt-1'>Track your class attendance records</p>
            </div>
            
            <div className='p-6'>
              {attendance && attendance.length > 0 ? (
                <div className='overflow-x-auto'>
                  <table className='w-full'>
                    <thead>
                      <tr className='bg-gray-50 border-b'>
                        <th className='px-4 py-3 text-left text-xs font-bold text-gray-700 uppercase'>Subject</th>
                        <th className='px-4 py-3 text-left text-xs font-bold text-gray-700 uppercase'>Date</th>
                        <th className='px-4 py-3 text-left text-xs font-bold text-gray-700 uppercase'>Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {attendance.slice(0, 10).map((record) => (
                        <tr key={record._id} className='border-b hover:bg-blue-50 transition-colors'>
                          <td className='px-4 py-4 text-sm text-gray-700 font-medium'>
                            {record.subject?.subjectName || '—'}
                          </td>
                          <td className='px-4 py-4 text-sm text-gray-600'>
                            {new Date(record.date).toLocaleDateString('en-IN', {
                              year: 'numeric',
                              month: 'short',
                              day: 'numeric',
                            })}
                          </td>
                          <td className='px-4 py-4 text-sm'>
                            <span
                              className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold ${
                                record.status === 'present'
                                  ? 'bg-green-100 text-green-800'
                                  : record.status === 'absent'
                                    ? 'bg-red-100 text-red-800'
                                    : 'bg-amber-100 text-amber-800'
                              }`}
                            >
                              {record.status === 'present' && '✓ '}
                              {record.status === 'absent' && '✕ '}
                              {record.status?.charAt(0).toUpperCase() + record.status?.slice(1)}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <div className='py-12 text-center'>
                  <div className='text-5xl mb-4 opacity-30'>📭</div>
                  <p className='text-gray-600 font-medium mb-2'>No attendance records yet</p>
                  <p className='text-gray-500 text-sm'>Once your attendance is marked, it will appear here</p>
                </div>
              )}
            </div>

            <div className='bg-gray-50 px-6 py-4 border-t'>
              <button
                onClick={() => navigate('/student-attendance')}
                className='w-full bg-blue-600 hover:bg-blue-700 text-white font-semibold py-3 rounded-lg transition-colors flex items-center justify-center gap-2'
              >
                <span>📊</span>
                View Complete Attendance History
              </button>
            </div>
          </div>

          {/* Results Card */}
          <div className='bg-white rounded-xl shadow-md overflow-hidden hover:shadow-lg transition-shadow'>
            <div className='bg-gradient-to-r from-purple-50 to-purple-100 px-6 py-5 border-b-2 border-purple-200'>
              <div className='flex items-center gap-3'>
                <span className='text-2xl'>🎓</span>
                <h3 className='text-xl font-bold text-gray-800'>Your Results</h3>
              </div>
              <p className='text-sm text-gray-600 mt-1'>View your exam results and grades</p>
            </div>

            <div className='p-6'>
              {results && results.length > 0 ? (
                <div className='overflow-x-auto'>
                  <table className='w-full'>
                    <thead>
                      <tr className='bg-gray-50 border-b'>
                        <th className='px-4 py-3 text-left text-xs font-bold text-gray-700 uppercase'>Subject</th>
                        <th className='px-4 py-3 text-left text-xs font-bold text-gray-700 uppercase'>Grade</th>
                        <th className='px-4 py-3 text-left text-xs font-bold text-gray-700 uppercase'>Marks</th>
                      </tr>
                    </thead>
                    <tbody>
                      {results.slice(0, 10).map((result) => (
                        <tr key={result._id} className='border-b hover:bg-purple-50 transition-colors'>
                          <td className='px-4 py-4 text-sm text-gray-700 font-medium'>
                            {result.subject?.subjectName || '—'}
                          </td>
                          <td className='px-4 py-4 text-sm'>
                            <span className='inline-block px-3 py-1 rounded-full text-xs font-bold bg-purple-100 text-purple-800'>
                              {result.grade || '—'}
                            </span>
                          </td>
                          <td className='px-4 py-4 text-sm text-gray-700 font-medium'>
                            <span className='text-purple-600'>{result.marksObtained}</span>
                            <span className='text-gray-400'> / {result.totalMarks}</span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <div className='py-12 text-center'>
                  <div className='text-5xl mb-4 opacity-30'>📄</div>
                  <p className='text-gray-600 font-medium mb-2'>No results published yet</p>
                  <p className='text-gray-500 text-sm'>Results will be available once they are published by your instructors</p>
                </div>
              )}
            </div>

            <div className='bg-gray-50 px-6 py-4 border-t'>
              <button
                onClick={() => navigate('/student-results')}
                className='w-full bg-purple-600 hover:bg-purple-700 text-white font-semibold py-3 rounded-lg transition-colors flex items-center justify-center gap-2'
              >
                <span>📈</span>
                View All Results
              </button>
            </div>
          </div>
        </div>

        {/* Profile Card Section */}
        <div className='bg-white rounded-xl shadow-md overflow-hidden hover:shadow-lg transition-shadow'>
          <div className='bg-gradient-to-r from-indigo-50 to-indigo-100 px-6 py-5 border-b-2 border-indigo-200'>
            <div className='flex items-center gap-3'>
              <span className='text-2xl'>👤</span>
              <h3 className='text-xl font-bold text-gray-800'>Your Profile</h3>
            </div>
          </div>

          <div className='p-8'>
            <div className='grid grid-cols-1 md:grid-cols-3 gap-8'>
              {/* Name */}
              <div className='space-y-2'>
                <label className='text-sm font-bold text-gray-500 uppercase tracking-wide'>Full Name</label>
                <div className='flex items-center gap-3 p-4 bg-gray-50 rounded-lg'>
                  <span className='text-2xl'>👤</span>
                  <p className='text-lg font-semibold text-gray-800'>{user?.name}</p>
                </div>
              </div>

              {/* Email */}
              <div className='space-y-2'>
                <label className='text-sm font-bold text-gray-500 uppercase tracking-wide'>Email Address</label>
                <div className='flex items-center gap-3 p-4 bg-gray-50 rounded-lg'>
                  <span className='text-2xl'>✉️</span>
                  <p className='text-lg font-semibold text-gray-800'>{user?.email}</p>
                </div>
              </div>

              {/* Semester */}
              <div className='space-y-2'>
                <label className='text-sm font-bold text-gray-500 uppercase tracking-wide'>Current Semester</label>
                <div className='flex items-center gap-3 p-4 bg-gray-50 rounded-lg'>
                  <span className='text-2xl'>📚</span>
                  <p className='text-lg font-semibold text-gray-800'>Semester {user?.semester}</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
