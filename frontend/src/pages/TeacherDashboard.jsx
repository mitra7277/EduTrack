import { useContext, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { AuthContext } from '../context/AuthContext.jsx';
import { getStudents, getAttendance, getSubjects } from '../services/api.js';
import { useBranches } from '../hooks/useBranches.js';
import FilterBar from '../components/FilterBar.jsx';

const TODAY = new Date().toISOString().split('T')[0];
const TODAY_LABEL = new Date().toLocaleDateString('en-IN', {
  weekday: 'long', year: 'numeric', month: 'long', day: 'numeric',
});

function StatCard({ icon, label, value, color }) {
  const colors = {
    blue:   'border-blue-500   bg-blue-50   text-blue-600',
    green:  'border-green-500  bg-green-50  text-green-600',
    purple: 'border-purple-500 bg-purple-50 text-purple-600',
    orange: 'border-orange-500 bg-orange-50 text-orange-600',
  };
  return (
    <div className={`rounded-xl border-l-4 bg-white p-6 shadow-sm hover:shadow-md transition-shadow ${colors[color]}`}>
      <div className='flex items-center justify-between'>
        <div>
          <p className='text-xs font-semibold uppercase tracking-wide text-slate-500'>{label}</p>
          <p className={`mt-2 text-3xl font-extrabold ${colors[color].split(' ')[2]}`}>{value}</p>
        </div>
        <span className='text-3xl opacity-80'>{icon}</span>
      </div>
    </div>
  );
}

function ActionCard({ icon, title, description, onClick, accent }) {
  const accents = {
    blue:   'hover:border-blue-400   hover:bg-blue-50   group-hover:text-blue-600',
    green:  'hover:border-green-400  hover:bg-green-50  group-hover:text-green-600',
    purple: 'hover:border-purple-400 hover:bg-purple-50 group-hover:text-purple-600',
    amber:  'hover:border-amber-400  hover:bg-amber-50  group-hover:text-amber-600',
  };
  return (
    <button
      onClick={onClick}
      className={`group w-full rounded-xl border-2 border-slate-200 bg-white p-6 text-left shadow-sm transition-all duration-200 ${accents[accent]}`}
    >
      <span className='text-3xl'>{icon}</span>
      <h3 className='mt-3 text-base font-bold text-slate-800'>{title}</h3>
      <p className='mt-1 text-sm text-slate-500'>{description}</p>
    </button>
  );
}

function Avatar({ name }) {
  const initials = (name || '?')
    .split(' ')
    .map((w) => w[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();
  return (
    <span className='inline-flex h-8 w-8 items-center justify-center rounded-full bg-blue-100 text-xs font-bold text-blue-700'>
      {initials}
    </span>
  );
}

export default function TeacherDashboard() {
  const navigate = useNavigate();
  const { user, isAuthenticated } = useContext(AuthContext);
  const { branches } = useBranches();
  const [students, setStudents] = useState([]);
  const [subjects, setSubjects] = useState([]);
  const [recentAttendance, setRecentAttendance] = useState([]);
  const [todayStats, setTodayStats] = useState({ present: 0, absent: 0, leave: 0 });
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({ totalStudents: 0, totalSections: 0, attendanceRecords: 0 });
  const [filters, setFilters] = useState({ branch: '', semester: '', section: '', subject: '' });

  useEffect(() => {
    if (!isAuthenticated || (user?.role !== 'teacher' && user?.role !== 'admin')) {
      navigate('/login');
      return;
    }

    const fetchData = async () => {
      try {
        setLoading(true);
        const studentParams = {};
        if (filters.branch) studentParams.branch = filters.branch;
        if (filters.semester) studentParams.semester = filters.semester;
        if (filters.section) studentParams.section = filters.section;

        const [studentsRes, attendanceRes, subjectsRes] = await Promise.allSettled([
          getStudents(studentParams),
          getAttendance({ date: TODAY }),
          getSubjects(),
        ]);

        const studentsList =
          studentsRes.status === 'fulfilled'
            ? studentsRes.value.data?.students || []
            : [];

        const attendanceList =
          attendanceRes.status === 'fulfilled'
            ? attendanceRes.value.data?.records || []
            : [];

        setStudents(studentsList);
        setSubjects(subjectsRes.status === 'fulfilled' ? subjectsRes.value.data?.subjects || [] : []);
        setRecentAttendance(attendanceList.slice(0, 5));

        const sections = [...new Set(studentsList.map((s) => s.section).filter(Boolean))];
        setStats({
          totalStudents: studentsList.length,
          totalSections: sections.length,
          attendanceRecords: attendanceList.length,
        });

        setTodayStats({
          present: attendanceList.filter((r) => r.status === 'present').length,
          absent:  attendanceList.filter((r) => r.status === 'absent').length,
          leave:   attendanceList.filter((r) => r.status === 'leave').length,
        });
      } catch (err) {
        toast.error('Failed to load dashboard data');
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [isAuthenticated, user?.role, navigate, filters]);

  const handleLogout = () => { navigate('/login'); };

  if (loading) {
    return (
      <div className='flex min-h-screen items-center justify-center bg-slate-50'>
        <div className='flex flex-col items-center gap-3'>
          <div className='h-10 w-10 animate-spin rounded-full border-4 border-blue-600 border-t-transparent' />
          <p className='text-sm font-semibold text-slate-500'>Loading your dashboard…</p>
        </div>
      </div>
    );
  }

  return (
    <div className='flex min-h-screen flex-col bg-slate-50'>
      {/* ── Hero Header ── */}
      <div className='bg-gradient-to-r from-blue-600 via-indigo-600 to-purple-600 px-6 py-10 text-white shadow-md'>
        <div className='mx-auto max-w-7xl'>
          <p className='text-sm font-medium text-blue-200'>{TODAY_LABEL}</p>
          <h1 className='mt-1 text-3xl font-extrabold tracking-tight'>
            Welcome back, {user?.name?.split(' ')[0] || 'Teacher'} 👋
          </h1>
          <p className='mt-1 text-blue-100'>
            {user?.department} · Teacher Dashboard
          </p>
        </div>
      </div>

      {/* ── Main ── */}
      <main className='mx-auto w-full max-w-7xl flex-1 px-6 py-8 space-y-8'>

        {/* Filters */}
        <FilterBar
          filters={filters}
          onChange={(e) => setFilters((prev) => ({ ...prev, [e.target.name]: e.target.value }))}
          onClear={() => setFilters({ branch: '', semester: '', section: '', subject: '' })}
          branches={branches}
          subjects={subjects}
          showSubject
        />

        {/* Stat Cards */}
        <div className='grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4'>
          <StatCard icon='👥' label='Total Students'     value={stats.totalStudents}    color='blue'   />
          <StatCard icon='🏫' label='Sections'           value={stats.totalSections}    color='purple' />
          <StatCard icon='✅' label="Today's Attendance" value={stats.attendanceRecords} color='green'  />
          <StatCard icon='🏢' label='Department'         value={user?.department || '—'} color='orange' />
        </div>

        {/* Today's Attendance Quick-Add Banner */}
        <div className='rounded-2xl border border-blue-100 bg-gradient-to-r from-blue-50 to-indigo-50 p-6 shadow-sm'>
          <div className='flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between'>
            <div>
              <h2 className='text-base font-bold text-slate-800'>📅 Mark Today's Attendance</h2>
              <p className='mt-0.5 text-sm text-slate-500'>{TODAY_LABEL}</p>
              <div className='mt-3 flex flex-wrap gap-3 text-sm font-semibold'>
                <span className='rounded-full bg-emerald-100 px-3 py-1 text-emerald-700'>
                  ✅ Present: {todayStats.present}
                </span>
                <span className='rounded-full bg-rose-100 px-3 py-1 text-rose-700'>
                  ❌ Absent: {todayStats.absent}
                </span>
                <span className='rounded-full bg-amber-100 px-3 py-1 text-amber-700'>
                  🟡 Leave: {todayStats.leave}
                </span>
              </div>
            </div>
            <button
              onClick={() => navigate('/attendance')}
              className='shrink-0 rounded-xl bg-blue-600 px-6 py-3 text-sm font-bold text-white shadow hover:bg-blue-700 transition'
            >
              Go to Attendance →
            </button>
          </div>
        </div>

        {/* Quick Action Cards */}
        <div>
          <h2 className='mb-4 text-lg font-bold text-slate-700'>Quick Actions</h2>
          <div className='grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4'>
            <ActionCard
              icon='📝' accent='blue'
              title='Mark Attendance'
              description='Record student attendance for a class session'
              onClick={() => navigate('/mark-attendance')}
            />
            <ActionCard
              icon='📊' accent='green'
              title='View Attendance'
              description='Browse and filter all attendance records'
              onClick={() => navigate('/view-attendance')}
            />
            <ActionCard
              icon='👥' accent='purple'
              title='View Students'
              description='Manage and search your student roster'
              onClick={() => navigate('/students')}
            />
            <ActionCard
              icon='📈' accent='amber'
              title='Analytics'
              description='View performance trends and reports'
              onClick={() => navigate('/analytics')}
            />
          </div>
        </div>

        {/* Bottom Two-Column Section */}
        <div className='grid grid-cols-1 gap-6 lg:grid-cols-2'>

          {/* Recent Students */}
          <div className='rounded-2xl border border-slate-200 bg-white shadow-sm'>
            <div className='flex items-center justify-between border-b border-slate-100 px-6 py-4'>
              <h2 className='text-base font-bold text-slate-800'>Recent Students</h2>
              <button
                onClick={() => navigate('/students')}
                className='text-xs font-semibold text-blue-600 hover:underline'
              >
                View All →
              </button>
            </div>

            {students.length > 0 ? (
              <div className='overflow-x-auto'>
                <table className='w-full text-sm'>
                  <thead className='bg-slate-50 text-left text-xs font-semibold uppercase tracking-wide text-slate-500'>
                    <tr>
                      <th className='px-6 py-3'>Student</th>
                      <th className='px-6 py-3'>Section</th>
                      <th className='px-6 py-3'>Sem</th>
                    </tr>
                  </thead>
                  <tbody>
                    {students.slice(0, 8).map((student) => (
                      <tr key={student._id} className='border-t border-slate-100 hover:bg-slate-50 transition'>
                        <td className='flex items-center gap-3 px-6 py-3'>
                          <Avatar name={student.name} />
                          <div>
                            <p className='font-medium text-slate-800'>{student.name}</p>
                            <p className='text-xs text-slate-400'>{student.rollNumber}</p>
                          </div>
                        </td>
                        <td className='px-6 py-3'>
                          <span className='rounded-full bg-blue-100 px-2.5 py-0.5 text-xs font-semibold text-blue-700'>
                            {student.section || 'N/A'}
                          </span>
                        </td>
                        <td className='px-6 py-3 text-slate-600'>{student.semester ?? '—'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className='flex flex-col items-center py-14 text-center'>
                <span className='text-4xl opacity-30'>👤</span>
                <p className='mt-3 font-semibold text-slate-500'>No students yet</p>
                <p className='mt-1 text-xs text-slate-400'>Add students to see them here.</p>
                <button
                  onClick={() => navigate('/students')}
                  className='mt-4 rounded-lg bg-blue-600 px-4 py-2 text-xs font-bold text-white hover:bg-blue-700 transition'
                >
                  Add Students
                </button>
              </div>
            )}
          </div>

          {/* Recent Attendance */}
          <div className='rounded-2xl border border-slate-200 bg-white shadow-sm'>
            <div className='flex items-center justify-between border-b border-slate-100 px-6 py-4'>
              <h2 className='text-base font-bold text-slate-800'>Today's Attendance</h2>
              <button
                onClick={() => navigate('/view-attendance')}
                className='text-xs font-semibold text-blue-600 hover:underline'
              >
                View All →
              </button>
            </div>

            {recentAttendance.length > 0 ? (
              <div className='overflow-x-auto'>
                <table className='w-full text-sm'>
                  <thead className='bg-slate-50 text-left text-xs font-semibold uppercase tracking-wide text-slate-500'>
                    <tr>
                      <th className='px-6 py-3'>Student</th>
                      <th className='px-6 py-3'>Subject</th>
                      <th className='px-6 py-3'>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {recentAttendance.map((record) => {
                      const statusStyle =
                        record.status === 'present' ? 'bg-emerald-100 text-emerald-700' :
                        record.status === 'absent'  ? 'bg-rose-100 text-rose-700' :
                                                      'bg-amber-100 text-amber-700';
                      return (
                        <tr key={record._id} className='border-t border-slate-100 hover:bg-slate-50 transition'>
                          <td className='px-6 py-3 font-medium text-slate-800'>
                            {record.student?.name || record.studentId?.name || record.rollNumber || '—'}
                          </td>
                          <td className='px-6 py-3 text-slate-500'>
                            {record.subject?.subjectCode || '—'}
                          </td>
                          <td className='px-6 py-3'>
                            <span className={`rounded-full px-2.5 py-0.5 text-xs font-bold capitalize ${statusStyle}`}>
                              {record.status}
                            </span>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className='flex flex-col items-center py-14 text-center'>
                <span className='text-4xl opacity-30'>📋</span>
                <p className='mt-3 font-semibold text-slate-500'>No attendance marked today</p>
                <p className='mt-1 text-xs text-slate-400'>Mark attendance to see records here.</p>
                <button
                  onClick={() => navigate('/mark-attendance')}
                  className='mt-4 rounded-lg bg-green-600 px-4 py-2 text-xs font-bold text-white hover:bg-green-700 transition'
                >
                  Mark Now
                </button>
              </div>
            )}
          </div>

        </div>
      </main>
    </div>
  );
}
