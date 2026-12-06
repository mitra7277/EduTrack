import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import {
  BarChart,
  Bar,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
} from 'recharts';
import { generateStudentReport, getStudentProfile, getStudentPerformance } from '../services/api.js';

const GRADE_COLORS = ['#2563eb', '#10b981', '#f59e0b', '#ef4444', '#7c3aed', '#0f766e'];

export default function StudentProfile() {
  const { studentId } = useParams();
  const navigate = useNavigate();
  const [profile, setProfile] = useState(null);
  const [performance, setPerformance] = useState(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('overview');

  useEffect(() => {
    const fetchStudentData = async () => {
      try {
        setLoading(true);
        const [profileRes, performanceRes] = await Promise.all([
          getStudentProfile(studentId),
          getStudentPerformance(studentId),
        ]);

        setProfile(profileRes?.data?.profile || null);
        setPerformance(performanceRes?.data || null);
      } catch (error) {
        toast.error(error?.message || 'Failed to load student data');
        setProfile(null);
      } finally {
        setLoading(false);
      }
    };

    if (studentId) {
      fetchStudentData();
    }
  }, [studentId]);

  const gradeData = useMemo(
    () =>
      Object.entries(performance?.gradeDistribution || {}).map(([grade, count]) => ({
        name: grade,
        value: count,
      })),
    [performance]
  );

  const trendData = useMemo(() => {
    const results = profile?.results || [];
    const grouped = results.reduce((acc, result) => {
      acc[result.semester] ??= [];
      acc[result.semester].push(result);
      return acc;
    }, {});

    return Object.entries(grouped).map(([semester, semesterResults]) => ({
      semester,
      avgMarks:
        semesterResults.reduce((sum, result) => sum + (result.totalMarks || 0), 0) / semesterResults.length,
      gpa:
        semesterResults.reduce((sum, result) => sum + (result.gradePoint || 0), 0) / semesterResults.length,
    }));
  }, [profile]);

  const handleDownloadReport = async () => {
    try {
      const response = await generateStudentReport(studentId);
      const blobUrl = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = blobUrl;
      link.download = `student_report_${profile?.student?.rollNumber || studentId}.pdf`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(blobUrl);
      toast.success('Report downloaded successfully');
    } catch (error) {
      toast.error(error?.message || 'Failed to download report');
    }
  };

  if (loading) {
    return (
      <div className='flex min-h-screen items-center justify-center bg-slate-50'>
        <div className='text-lg font-semibold text-slate-600'>Loading student profile...</div>
      </div>
    );
  }

  if (!profile?.student) {
    return (
      <div className='flex min-h-screen flex-col items-center justify-center gap-4 bg-slate-50'>
        <div className='text-xl font-bold text-rose-600'>Student not found</div>
        <button
          onClick={() => navigate(-1)}
          className='rounded-xl bg-slate-900 px-4 py-2 font-semibold text-white'
        >
          Go Back
        </button>
      </div>
    );
  }

  const { student, attendance, results } = profile;

  return (
    <div className='min-h-screen bg-gradient-to-br from-slate-50 via-white to-blue-50'>
      <header className='border-b border-slate-200 bg-white/90 backdrop-blur'>
        <div className='mx-auto flex max-w-7xl items-center justify-between px-6 py-5'>
          <div>
            <h1 className='text-3xl font-extrabold text-slate-900'>{student.name}</h1>
            <p className='mt-1 text-sm text-slate-500'>
              {student.rollNumber} • {student.branch} • Semester {student.semester}
            </p>
          </div>
          <div className='flex items-center gap-3'>
            <button
              onClick={() => navigate(-1)}
              className='rounded-xl border border-slate-300 px-4 py-2 font-semibold text-slate-700'
            >
              Back
            </button>
            <button
              onClick={handleDownloadReport}
              className='rounded-xl bg-blue-600 px-4 py-2 font-semibold text-white hover:bg-blue-700'
            >
              Download PDF
            </button>
          </div>
        </div>
      </header>

      <main className='mx-auto max-w-7xl p-6'>
        <div className='mb-8 grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-6'>
          {[
            ['Average Marks', profile.performance?.averageMarks || 0, 'text-blue-600'],
            ['Percentage', `${profile.performance?.percentage || 0}%`, 'text-emerald-600'],
            ['GPA', Number(profile.performance?.gpa || 0).toFixed(2), 'text-violet-600'],
            ['CGPA', Number(profile.performance?.cgpa || 0).toFixed(2), 'text-indigo-600'],
            ['Rank', profile.performance?.rank || 'N/A', 'text-amber-600'],
            ['Attendance', `${attendance?.attendancePercentage || 0}%`, 'text-rose-600'],
          ].map(([label, value, color]) => (
            <div key={label} className='rounded-3xl border border-slate-200 bg-white p-5 shadow-sm'>
              <p className='text-sm font-semibold uppercase tracking-[0.18em] text-slate-500'>{label}</p>
              <p className={`mt-3 text-3xl font-extrabold ${color}`}>{value}</p>
            </div>
          ))}
        </div>

        <div className='mb-6 flex flex-wrap gap-3 border-b border-slate-200'>
          {['overview', 'results', 'attendance', 'trends'].map((tab) => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={`rounded-t-xl px-5 py-3 text-sm font-semibold capitalize ${
                activeTab === tab ? 'bg-slate-900 text-white' : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              {tab}
            </button>
          ))}
        </div>

        {activeTab === 'overview' && (
          <div className='grid grid-cols-1 gap-6 xl:grid-cols-2'>
            <div className='rounded-3xl border border-slate-200 bg-white p-6 shadow-sm'>
              <h2 className='mb-4 text-xl font-bold text-slate-900'>Student Details</h2>
              <div className='grid grid-cols-1 gap-4 md:grid-cols-2'>
                <div>
                  <p className='text-sm font-semibold text-slate-500'>Email</p>
                  <p className='mt-1 font-semibold text-slate-900'>{student.email || 'N/A'}</p>
                </div>
                <div>
                  <p className='text-sm font-semibold text-slate-500'>Phone</p>
                  <p className='mt-1 font-semibold text-slate-900'>{student.phone || 'N/A'}</p>
                </div>
                <div>
                  <p className='text-sm font-semibold text-slate-500'>Section</p>
                  <p className='mt-1 font-semibold text-slate-900'>{student.section || 'N/A'}</p>
                </div>
                <div>
                  <p className='text-sm font-semibold text-slate-500'>Status</p>
                  <p className='mt-1 font-semibold text-slate-900'>{student.status || 'active'}</p>
                </div>
              </div>
            </div>

            <div className='rounded-3xl border border-slate-200 bg-white p-6 shadow-sm'>
              <h2 className='mb-4 text-xl font-bold text-slate-900'>Attendance Summary</h2>
              <div className='grid grid-cols-2 gap-4'>
                <div className='rounded-2xl bg-slate-50 p-4'>
                  <p className='text-sm font-semibold text-slate-500'>Total Classes</p>
                  <p className='mt-2 text-3xl font-extrabold text-slate-900'>{attendance?.totalClasses || 0}</p>
                </div>
                <div className='rounded-2xl bg-emerald-50 p-4'>
                  <p className='text-sm font-semibold text-emerald-700'>Present</p>
                  <p className='mt-2 text-3xl font-extrabold text-emerald-600'>{attendance?.presentCount || 0}</p>
                </div>
                <div className='rounded-2xl bg-rose-50 p-4'>
                  <p className='text-sm font-semibold text-rose-700'>Absent</p>
                  <p className='mt-2 text-3xl font-extrabold text-rose-600'>{attendance?.absentCount || 0}</p>
                </div>
                <div className='rounded-2xl bg-amber-50 p-4'>
                  <p className='text-sm font-semibold text-amber-700'>Leave</p>
                  <p className='mt-2 text-3xl font-extrabold text-amber-600'>{attendance?.leaveCount || 0}</p>
                </div>
              </div>
            </div>

            <div className='rounded-3xl border border-slate-200 bg-white p-6 shadow-sm xl:col-span-2'>
              <h2 className='mb-4 text-xl font-bold text-slate-900'>Grade Distribution</h2>
              {gradeData.length ? (
                <ResponsiveContainer width='100%' height={320}>
                  <PieChart>
                    <Pie data={gradeData} dataKey='value' nameKey='name' outerRadius={110} label>
                      {gradeData.map((entry, index) => (
                        <Cell key={entry.name} fill={GRADE_COLORS[index % GRADE_COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip />
                  </PieChart>
                </ResponsiveContainer>
              ) : (
                <p className='py-16 text-center text-slate-500'>No grades recorded yet.</p>
              )}
            </div>
          </div>
        )}

        {activeTab === 'results' && (
          <div className='rounded-3xl border border-slate-200 bg-white p-6 shadow-sm'>
            <h2 className='mb-4 text-xl font-bold text-slate-900'>Results</h2>
            <div className='overflow-x-auto'>
              <table className='w-full text-sm'>
                <thead className='bg-slate-100 text-left text-slate-700'>
                  <tr>
                    <th className='px-4 py-3'>Semester</th>
                    <th className='px-4 py-3'>Subject</th>
                    <th className='px-4 py-3'>Teacher</th>
                    <th className='px-4 py-3'>Marks</th>
                    <th className='px-4 py-3'>Grade</th>
                    <th className='px-4 py-3'>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {results.length ? (
                    results.map((result) => {
                      const isPass = result.grade !== 'F';
                      return (
                        <tr key={result._id} className='border-b border-slate-100'>
                          <td className='px-4 py-3'>{result.semester}</td>
                          <td className='px-4 py-3'>
                            {result.subject?.subjectName || 'N/A'} ({result.subject?.subjectCode || 'N/A'})
                          </td>
                          <td className='px-4 py-3'>{result.subject?.teacher?.name || 'Unassigned'}</td>
                          <td className='px-4 py-3'>{result.totalMarks ?? 'N/A'}</td>
                          <td className='px-4 py-3 font-bold'>{result.grade || 'N/A'}</td>
                          <td className='px-4 py-3'>
                            <span
                              className={`rounded-full px-3 py-1 text-xs font-bold ${
                                isPass ? 'bg-emerald-100 text-emerald-700' : 'bg-rose-100 text-rose-700'
                              }`}
                            >
                              {isPass ? 'Pass' : 'Fail'}
                            </span>
                          </td>
                        </tr>
                      );
                    })
                  ) : (
                    <tr>
                      <td colSpan='6' className='px-4 py-10 text-center text-slate-500'>
                        No results recorded yet.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {activeTab === 'attendance' && (
          <div className='rounded-3xl border border-slate-200 bg-white p-6 shadow-sm'>
            <h2 className='mb-4 text-xl font-bold text-slate-900'>Attendance Records</h2>
            <div className='overflow-x-auto'>
              <table className='w-full text-sm'>
                <thead className='bg-slate-100 text-left text-slate-700'>
                  <tr>
                    <th className='px-4 py-3'>Date</th>
                    <th className='px-4 py-3'>Subject</th>
                    <th className='px-4 py-3'>Status</th>
                    <th className='px-4 py-3'>Remarks</th>
                  </tr>
                </thead>
                <tbody>
                  {attendance?.records?.length ? (
                    attendance.records.map((record) => (
                      <tr key={record._id} className='border-b border-slate-100'>
                        <td className='px-4 py-3'>{new Date(record.date).toLocaleDateString()}</td>
                        <td className='px-4 py-3'>
                          {record.subject?.subjectName || record.subject?.subjectCode || 'N/A'}
                        </td>
                        <td className='px-4 py-3'>
                          <span
                            className={`rounded-full px-3 py-1 text-xs font-bold ${
                              record.status === 'present'
                                ? 'bg-emerald-100 text-emerald-700'
                                : record.status === 'absent'
                                ? 'bg-rose-100 text-rose-700'
                                : 'bg-amber-100 text-amber-700'
                            }`}
                          >
                            {record.status}
                          </span>
                        </td>
                        <td className='px-4 py-3'>{record.remarks || '-'}</td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan='4' className='px-4 py-10 text-center text-slate-500'>
                        No attendance records found.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {activeTab === 'trends' && (
          <div className='rounded-3xl border border-slate-200 bg-white p-6 shadow-sm'>
            <h2 className='mb-4 text-xl font-bold text-slate-900'>Semester Trends</h2>
            {trendData.length ? (
              <ResponsiveContainer width='100%' height={360}>
                <LineChart data={trendData}>
                  <CartesianGrid strokeDasharray='3 3' />
                  <XAxis dataKey='semester' />
                  <YAxis />
                  <Tooltip />
                  <Legend />
                  <Line type='monotone' dataKey='avgMarks' stroke='#2563eb' strokeWidth={3} name='Avg Marks' />
                  <Line type='monotone' dataKey='gpa' stroke='#10b981' strokeWidth={3} name='GPA' />
                </LineChart>
              </ResponsiveContainer>
            ) : (
              <p className='py-16 text-center text-slate-500'>Not enough result data to build trends.</p>
            )}
          </div>
        )}
      </main>
    </div>
  );
}
