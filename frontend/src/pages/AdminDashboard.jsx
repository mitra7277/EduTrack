import { useContext, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import {
  BarChart, Bar, LineChart, Line,
  XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer,
} from 'recharts';
import { AuthContext } from '../context/AuthContext.jsx';
import { getDashboardAnalytics, getStudents, getSubjects } from '../services/api.js';
import { useBranches } from '../hooks/useBranches.js';
import FilterBar from '../components/FilterBar.jsx';

const TABS = ['overview', 'students', 'subjects', 'performance', 'branches'];

export default function AdminDashboard() {
  const navigate = useNavigate();
  const { user, isAuthenticated } = useContext(AuthContext);
  const { branches } = useBranches();

  const [students, setStudents] = useState([]);
  const [subjects, setSubjects] = useState([]);
  const [dashboard, setDashboard] = useState({
    totalStudents: 0, totalSubjects: 0, totalResults: 0,
    passPercentage: 0, failPercentage: 0, avgMarks: 0,
    subjectPerformance: [], topPerformers: [],
    attendance: { totalClasses: 0, presentCount: 0, absentCount: 0, leaveCount: 0, overallAttendancePercentage: 0 },
  });
  const [activeTab, setActiveTab] = useState('overview');
  const [loading, setLoading] = useState(true);
  const [selectedBranch, setSelectedBranch] = useState('');
  const [selectedSemester, setSelectedSemester] = useState('');
  const [selectedSection, setSelectedSection] = useState('');
  const [selectedSubject, setSelectedSubject] = useState('');

  const dashFilters = { branch: selectedBranch, semester: selectedSemester, section: selectedSection, subject: selectedSubject };

  useEffect(() => {
    if (!isAuthenticated || user?.role !== 'admin') { navigate('/login'); return; }
    const params = {};
    if (selectedBranch) params.branch = selectedBranch;
    if (selectedSemester) params.semester = selectedSemester;
    if (selectedSection) params.section = selectedSection;
    if (selectedSubject) params.subject = selectedSubject;

    const fetchData = async () => {
      try {
        setLoading(true);
        const [dashRes, studRes, subRes] = await Promise.all([
          getDashboardAnalytics(params),
          getStudents(params),
          getSubjects(params),
        ]);
        setDashboard(dashRes?.data?.dashboard || {});
        setStudents(studRes?.data?.students || []);
        setSubjects(subRes?.data?.subjects || []);
      } catch (error) {
        toast.error(error?.message || 'Failed to load admin dashboard');
        setDashboard((prev) => ({ ...prev, topPerformers: [], subjectPerformance: [] }));
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, [isAuthenticated, navigate, selectedBranch, selectedSemester, selectedSection, selectedSubject, user?.role]);

  const topStudentsChart = useMemo(
    () => (dashboard.topPerformers || []).map((e) => ({
      name: e.student?.name?.slice(0, 12) || 'N/A',
      avgMarks: e.avgMarks || 0,
      avgGpa: e.avgGpa || 0,
    })),
    [dashboard.topPerformers]
  );

  const subjectPerformanceChart = useMemo(
    () => (dashboard.subjectPerformance || []).slice(0, 8).map((e) => ({
      subject: e.subject || 'N/A',
      avgMarks: e.avgMarks || 0,
      passPercentage: e.passPercentage || 0,
    })),
    [dashboard.subjectPerformance]
  );

  if (loading) {
    return (
      <div className='flex min-h-screen items-center justify-center bg-slate-50'>
        <div className='text-lg font-semibold text-slate-600'>Loading admin dashboard...</div>
      </div>
    );
  }

  return (
    <div className='min-h-screen bg-gradient-to-br from-slate-50 via-white to-emerald-50'>
      <main className='mx-auto max-w-7xl p-6'>
        {/* Filters */}
        <FilterBar
          filters={dashFilters}
          onChange={(e) => {
            const { name, value } = e.target;
            if (name === 'branch') setSelectedBranch(value);
            else if (name === 'semester') setSelectedSemester(value);
            else if (name === 'section') setSelectedSection(value);
            else if (name === 'subject') setSelectedSubject(value);
          }}
          onClear={() => { setSelectedBranch(''); setSelectedSemester(''); setSelectedSection(''); setSelectedSubject(''); }}
          branches={branches}
          subjects={subjects}
          showSubject
        />

        {/* Stat Cards */}
        <div className='mb-8 grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-6'>
          {[
            ['Total Students', dashboard.totalStudents, 'text-blue-600', 'bg-blue-50'],
            ['Total Subjects', dashboard.totalSubjects || subjects.length, 'text-indigo-600', 'bg-indigo-50'],
            ['Total Results', dashboard.totalResults, 'text-emerald-600', 'bg-emerald-50'],
            ['Pass Rate', `${dashboard.passPercentage || 0}%`, 'text-green-600', 'bg-green-50'],
            ['Fail Rate', `${dashboard.failPercentage || 0}%`, 'text-rose-600', 'bg-rose-50'],
            ['Avg Marks', dashboard.avgMarks || 0, 'text-amber-600', 'bg-amber-50'],
          ].map(([label, value, color, bg]) => (
            <div key={label} className={`rounded-2xl border border-slate-200 ${bg} p-5 shadow-sm`}>
              <p className='text-xs font-semibold uppercase tracking-widest text-slate-500'>{label}</p>
              <p className={`mt-3 text-3xl font-extrabold ${color}`}>{value}</p>
            </div>
          ))}
        </div>

        {/* Tabs */}
        <div className='mb-6 flex flex-wrap gap-2 border-b border-slate-200'>
          {TABS.map((tab) => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={`rounded-t-xl px-5 py-3 text-sm font-semibold capitalize transition ${
                activeTab === tab ? 'bg-slate-900 text-white' : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              {tab}
            </button>
          ))}
        </div>

        {/* Overview Tab */}
        {activeTab === 'overview' && (
          <div className='grid grid-cols-1 gap-6 xl:grid-cols-2'>
            <div className='rounded-3xl border border-slate-200 bg-white p-6 shadow-sm'>
              <h2 className='mb-4 text-xl font-bold text-slate-900'>Top 5 Students</h2>
              {topStudentsChart.length ? (
                <ResponsiveContainer width='100%' height={320}>
                  <BarChart data={topStudentsChart}>
                    <CartesianGrid strokeDasharray='3 3' />
                    <XAxis dataKey='name' />
                    <YAxis />
                    <Tooltip />
                    <Legend />
                    <Bar dataKey='avgMarks' fill='#2563eb' name='Avg Marks' />
                    <Bar dataKey='avgGpa' fill='#10b981' name='GPA' />
                  </BarChart>
                </ResponsiveContainer>
              ) : (
                <p className='py-16 text-center text-slate-500'>No result data available yet.</p>
              )}
            </div>

            <div className='rounded-3xl border border-slate-200 bg-white p-6 shadow-sm'>
              <h2 className='mb-4 text-xl font-bold text-slate-900'>Attendance Overview</h2>
              <div className='grid grid-cols-2 gap-4'>
                {[
                  ['Total Classes', dashboard.attendance?.totalClasses || 0, 'bg-slate-50', 'text-slate-900'],
                  ['Present', dashboard.attendance?.presentCount || 0, 'bg-emerald-50', 'text-emerald-600'],
                  ['Absent', dashboard.attendance?.absentCount || 0, 'bg-rose-50', 'text-rose-600'],
                  ['Attendance %', `${dashboard.attendance?.overallAttendancePercentage || 0}%`, 'bg-amber-50', 'text-amber-600'],
                ].map(([label, val, bg, color]) => (
                  <div key={label} className={`rounded-2xl ${bg} p-4`}>
                    <p className='text-sm font-semibold text-slate-500'>{label}</p>
                    <p className={`mt-2 text-3xl font-extrabold ${color}`}>{val}</p>
                  </div>
                ))}
              </div>
            </div>

            <div className='rounded-3xl border border-slate-200 bg-white p-6 shadow-sm xl:col-span-2'>
              <h2 className='mb-4 text-xl font-bold text-slate-900'>Subject-wise Performance</h2>
              {subjectPerformanceChart.length ? (
                <ResponsiveContainer width='100%' height={340}>
                  <LineChart data={subjectPerformanceChart}>
                    <CartesianGrid strokeDasharray='3 3' />
                    <XAxis dataKey='subject' />
                    <YAxis />
                    <Tooltip />
                    <Legend />
                    <Line type='monotone' dataKey='avgMarks' stroke='#7c3aed' name='Avg Marks' strokeWidth={3} />
                    <Line type='monotone' dataKey='passPercentage' stroke='#059669' name='Pass %' strokeWidth={3} />
                  </LineChart>
                </ResponsiveContainer>
              ) : (
                <p className='py-16 text-center text-slate-500'>No subject performance data available.</p>
              )}
            </div>
          </div>
        )}

        {/* Students Tab */}
        {activeTab === 'students' && (
          <div className='rounded-3xl border border-slate-200 bg-white p-6 shadow-sm'>
            <div className='mb-4 flex items-center justify-between'>
              <h2 className='text-xl font-bold text-slate-900'>Students ({students.length})</h2>
              <button onClick={() => navigate('/students')} className='rounded-xl bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700'>
                Manage Students
              </button>
            </div>
            <div className='overflow-x-auto'>
              <table className='w-full text-sm'>
                <thead className='bg-slate-100 text-left text-slate-700'>
                  <tr>
                    <th className='px-4 py-3'>Roll Number</th>
                    <th className='px-4 py-3'>Name</th>
                    <th className='px-4 py-3'>Branch</th>
                    <th className='px-4 py-3'>Semester</th>
                    <th className='px-4 py-3'>GPA</th>
                    <th className='px-4 py-3'>CGPA</th>
                    <th className='px-4 py-3'>Profile</th>
                  </tr>
                </thead>
                <tbody>
                  {students.length ? students.map((student) => (
                    <tr key={student._id} className='border-b border-slate-100 hover:bg-slate-50'>
                      <td className='px-4 py-3 font-mono text-xs'>{student.rollNumber}</td>
                      <td className='px-4 py-3 font-semibold text-slate-900'>{student.name}</td>
                      <td className='px-4 py-3'>
                        <span className='rounded-md bg-indigo-50 px-2 py-0.5 text-xs font-semibold text-indigo-700'>{student.branch}</span>
                      </td>
                      <td className='px-4 py-3'>Sem {student.semester}</td>
                      <td className='px-4 py-3 font-semibold text-emerald-700'>{Number(student.gpa || 0).toFixed(2)}</td>
                      <td className='px-4 py-3'>{Number(student.cgpa || 0).toFixed(2)}</td>
                      <td className='px-4 py-3'>
                        <button onClick={() => navigate(`/student/${student._id}`)} className='font-semibold text-blue-600 hover:underline'>
                          View
                        </button>
                      </td>
                    </tr>
                  )) : (
                    <tr><td colSpan='7' className='px-4 py-10 text-center text-slate-500'>No students found for the selected filters.</td></tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Subjects Tab */}
        {activeTab === 'subjects' && (
          <div className='rounded-3xl border border-slate-200 bg-white p-6 shadow-sm'>
            <div className='mb-4 flex items-center justify-between'>
              <h2 className='text-xl font-bold text-slate-900'>Subjects ({subjects.length})</h2>
              <button onClick={() => navigate('/subjects')} className='rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700'>
                Manage Subjects
              </button>
            </div>
            <div className='overflow-x-auto'>
              <table className='w-full text-sm'>
                <thead className='bg-slate-100 text-left text-slate-700'>
                  <tr>
                    <th className='px-4 py-3'>Code</th>
                    <th className='px-4 py-3'>Subject</th>
                    <th className='px-4 py-3'>Semester</th>
                    <th className='px-4 py-3'>Branch</th>
                    <th className='px-4 py-3'>Credits</th>
                    <th className='px-4 py-3'>Teacher</th>
                  </tr>
                </thead>
                <tbody>
                  {subjects.length ? subjects.map((subject) => (
                    <tr key={subject._id} className='border-b border-slate-100 hover:bg-slate-50'>
                      <td className='px-4 py-3 font-mono text-xs font-semibold'>{subject.subjectCode}</td>
                      <td className='px-4 py-3 font-medium'>{subject.subjectName}</td>
                      <td className='px-4 py-3'>Sem {subject.semester}</td>
                      <td className='px-4 py-3'>
                        <span className='rounded-md bg-indigo-50 px-2 py-0.5 text-xs font-semibold text-indigo-700'>{subject.branch}</span>
                      </td>
                      <td className='px-4 py-3'>{subject.credits}</td>
                      <td className='px-4 py-3'>{subject.teacher?.name || 'Unassigned'}</td>
                    </tr>
                  )) : (
                    <tr><td colSpan='6' className='px-4 py-10 text-center text-slate-500'>No subjects available.</td></tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Performance Tab */}
        {activeTab === 'performance' && (
          <div className='rounded-3xl border border-slate-200 bg-white p-6 shadow-sm'>
            <h2 className='mb-4 text-xl font-bold text-slate-900'>Top Performer List</h2>
            <div className='space-y-3'>
              {(dashboard.topPerformers || []).length ? dashboard.topPerformers.map((entry) => (
                <div
                  key={entry.student?._id || `${entry.student?.rollNumber}-${entry.rank}`}
                  className='flex flex-wrap items-center justify-between rounded-2xl border border-slate-200 bg-slate-50 px-5 py-4'
                >
                  <div>
                    <p className='text-lg font-bold text-slate-900'>#{entry.rank} {entry.student?.name || 'N/A'}</p>
                    <p className='text-sm text-slate-500'>{entry.student?.rollNumber || 'N/A'} • {entry.student?.branch || 'N/A'}</p>
                  </div>
                  <div className='flex gap-6 text-sm font-semibold text-slate-700'>
                    <span>Avg Marks: {entry.avgMarks}</span>
                    <span>GPA: {entry.avgGpa}</span>
                    <span>Pass %: {entry.passPercentage}</span>
                  </div>
                </div>
              )) : (
                <p className='py-12 text-center text-slate-500'>No performer data available.</p>
              )}
            </div>
          </div>
        )}

        {/* Branches Tab */}
        {activeTab === 'branches' && (
          <div className='rounded-3xl border border-slate-200 bg-white p-6 shadow-sm'>
            <div className='mb-4 flex items-center justify-between'>
              <h2 className='text-xl font-bold text-slate-900'>Branches ({branches.length})</h2>
              <button onClick={() => navigate('/branches')} className='rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700'>
                Manage Branches
              </button>
            </div>
            <div className='grid gap-4 sm:grid-cols-2 lg:grid-cols-3'>
              {branches.map((branch) => (
                <div key={branch._id} className='rounded-2xl border border-slate-200 bg-slate-50 p-5'>
                  <span className='inline-block rounded-lg bg-indigo-100 px-3 py-1 text-sm font-bold text-indigo-700'>{branch.name}</span>
                  <p className='mt-2 font-semibold text-slate-800'>{branch.fullName}</p>
                  {branch.description && <p className='mt-1 text-sm text-slate-500'>{branch.description}</p>}
                  <div className='mt-3 flex items-center gap-2'>
                    <span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${branch.isActive ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-200 text-slate-500'}`}>
                      {branch.isActive ? 'Active' : 'Inactive'}
                    </span>
                    <span className='text-xs text-slate-400'>
                      {students.filter((s) => s.branch === branch.name).length} students
                    </span>
                  </div>
                </div>
              ))}
              {branches.length === 0 && (
                <div className='col-span-3 rounded-2xl border border-dashed border-slate-300 p-10 text-center text-slate-500'>
                  No branches configured yet.
                </div>
              )}
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
