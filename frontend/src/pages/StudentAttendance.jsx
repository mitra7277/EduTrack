import { useContext, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { AuthContext } from '../context/AuthContext.jsx';
import { getStudentAttendance } from '../services/api.js';

const PAGE_SIZE = 15;

const STATUS_STYLES = {
  present: 'bg-emerald-100 text-emerald-700',
  absent: 'bg-rose-100 text-rose-700',
  leave: 'bg-amber-100 text-amber-700',
};

function SkeletonRow() {
  return (
    <tr className='border-b'>
      {[...Array(4)].map((_, i) => (
        <td key={i} className='px-6 py-4'>
          <div className='h-4 animate-pulse rounded bg-slate-200' />
        </td>
      ))}
    </tr>
  );
}

export default function StudentAttendance() {
  const navigate = useNavigate();
  const { user } = useContext(AuthContext);
  const [records, setRecords] = useState([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);

  // Resolve student's own MongoDB _id from JWT payload
  const studentId = user?.studentId || user?._id || user?.id;

  useEffect(() => {
    if (!studentId) {
      toast.error('Student ID not found. Please log in again.');
      navigate('/login');
      return;
    }

    const fetchAttendance = async () => {
      try {
        setLoading(true);
        const response = await getStudentAttendance(studentId);
        setRecords(response.data.records || []);
      } catch (error) {
        toast.error(error?.message || 'Failed to load attendance data');
      } finally {
        setLoading(false);
      }
    };

    fetchAttendance();
  }, [studentId, navigate]);

  const summary = useMemo(() => {
    const total = records.length;
    const present = records.filter((r) => r.status === 'present').length;
    const absent = records.filter((r) => r.status === 'absent').length;
    const leave = records.filter((r) => r.status === 'leave').length;
    const percentage = total > 0 ? ((present / total) * 100).toFixed(1) : 0;
    return { total, present, absent, leave, percentage };
  }, [records]);

  const totalPages = Math.ceil(records.length / PAGE_SIZE);
  const paginated = records.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  const attendancePct = Number(summary.percentage);
  const barColor = attendancePct >= 75 ? 'bg-emerald-500' : attendancePct >= 60 ? 'bg-amber-500' : 'bg-rose-500';

  return (
    <div className='min-h-screen bg-gradient-to-br from-blue-50 via-white to-indigo-50'>
      <header className='bg-gradient-to-r from-blue-600 to-indigo-600 px-8 py-8 text-white shadow-lg'>
        <div className='mx-auto max-w-5xl'>
          <button onClick={() => navigate('/student-dashboard')} className='mb-3 text-sm font-semibold text-blue-200 hover:text-white'>
            ← Back to Dashboard
          </button>
          <h1 className='text-3xl font-bold'>My Attendance</h1>
          <p className='mt-1 text-blue-100'>Track your class attendance records</p>
        </div>
      </header>

      <main className='mx-auto max-w-5xl p-6'>
        {/* Summary Cards */}
        <div className='mb-6 grid grid-cols-2 gap-4 md:grid-cols-4'>
          {[
            ['Total Classes', summary.total, 'border-blue-500 text-blue-600'],
            ['Present', summary.present, 'border-emerald-500 text-emerald-600'],
            ['Absent', summary.absent, 'border-rose-500 text-rose-600'],
            ['On Leave', summary.leave, 'border-amber-500 text-amber-600'],
          ].map(([label, value, cls]) => (
            <div key={label} className={`rounded-xl border-l-4 bg-white p-5 shadow-sm ${cls}`}>
              <p className='text-xs font-semibold uppercase tracking-wide text-slate-500'>{label}</p>
              <p className={`mt-2 text-3xl font-extrabold ${cls.split(' ')[1]}`}>{loading ? '—' : value}</p>
            </div>
          ))}
        </div>

        {/* Attendance % bar */}
        {!loading && summary.total > 0 && (
          <div className='mb-6 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm'>
            <div className='mb-2 flex items-center justify-between'>
              <span className='text-sm font-semibold text-slate-700'>Overall Attendance</span>
              <span className={`text-lg font-extrabold ${attendancePct >= 75 ? 'text-emerald-600' : attendancePct >= 60 ? 'text-amber-600' : 'text-rose-600'}`}>
                {summary.percentage}%
              </span>
            </div>
            <div className='h-3 w-full overflow-hidden rounded-full bg-slate-100'>
              <div className={`h-3 rounded-full transition-all ${barColor}`} style={{ width: `${summary.percentage}%` }} />
            </div>
            {attendancePct < 75 && (
              <p className='mt-2 text-xs font-semibold text-rose-600'>⚠️ Attendance below 75% — you may be at risk of being barred from exams.</p>
            )}
          </div>
        )}

        {/* Records Table */}
        <div className='overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm'>
          <div className='border-b px-6 py-4'>
            <h2 className='text-lg font-bold text-slate-800'>Attendance Records</h2>
          </div>
          <div className='overflow-x-auto'>
            <table className='w-full text-sm'>
              <thead className='bg-slate-50 text-left text-slate-600'>
                <tr>
                  <th className='px-6 py-3 font-semibold'>Subject</th>
                  <th className='px-6 py-3 font-semibold'>Date</th>
                  <th className='px-6 py-3 font-semibold'>Status</th>
                  <th className='px-6 py-3 font-semibold'>Remarks</th>
                </tr>
              </thead>
              <tbody>
                {loading
                  ? [...Array(6)].map((_, i) => <SkeletonRow key={i} />)
                  : paginated.length
                  ? paginated.map((record) => (
                      <tr key={record._id} className='border-b hover:bg-slate-50'>
                        <td className='px-6 py-4'>
                          <p className='font-medium text-slate-800'>{record.subject?.subjectName || 'N/A'}</p>
                          <p className='text-xs text-slate-400'>{record.subject?.subjectCode}</p>
                        </td>
                        <td className='px-6 py-4 text-slate-600'>
                          {new Date(record.date).toLocaleDateString('en-IN', { year: 'numeric', month: 'short', day: 'numeric' })}
                        </td>
                        <td className='px-6 py-4'>
                          <span className={`rounded-full px-3 py-1 text-xs font-bold capitalize ${STATUS_STYLES[record.status] || 'bg-slate-100 text-slate-600'}`}>
                            {record.status}
                          </span>
                        </td>
                        <td className='px-6 py-4 text-slate-500'>{record.remarks || '—'}</td>
                      </tr>
                    ))
                  : (
                    <tr>
                      <td colSpan='4' className='px-6 py-16 text-center'>
                        <div className='text-4xl mb-3 opacity-30'>📭</div>
                        <p className='font-semibold text-slate-600'>No attendance records yet</p>
                        <p className='mt-1 text-sm text-slate-400'>Once your attendance is marked, it will appear here.</p>
                      </td>
                    </tr>
                  )}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
          {!loading && totalPages > 1 && (
            <div className='flex items-center justify-between border-t px-6 py-4'>
              <p className='text-sm text-slate-500'>
                Showing {(page - 1) * PAGE_SIZE + 1}–{Math.min(page * PAGE_SIZE, records.length)} of {records.length}
              </p>
              <div className='flex gap-2'>
                <button
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  disabled={page === 1}
                  className='rounded-lg border border-slate-300 px-3 py-1.5 text-sm font-semibold text-slate-600 disabled:opacity-40 hover:bg-slate-50'
                >
                  Previous
                </button>
                <button
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  disabled={page === totalPages}
                  className='rounded-lg border border-slate-300 px-3 py-1.5 text-sm font-semibold text-slate-600 disabled:opacity-40 hover:bg-slate-50'
                >
                  Next
                </button>
              </div>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
