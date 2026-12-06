import { useContext, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { AuthContext } from '../context/AuthContext.jsx';
import { getResults } from '../services/api.js';

const PAGE_SIZE = 10;

const GRADE_STYLES = {
  A: 'bg-emerald-100 text-emerald-800',
  'A+': 'bg-emerald-100 text-emerald-800',
  B: 'bg-blue-100 text-blue-800',
  'B+': 'bg-blue-100 text-blue-800',
  C: 'bg-yellow-100 text-yellow-800',
  'C+': 'bg-yellow-100 text-yellow-800',
  D: 'bg-orange-100 text-orange-800',
  F: 'bg-rose-100 text-rose-800',
};

function SkeletonRow() {
  return (
    <tr className='border-b'>
      {[...Array(6)].map((_, i) => (
        <td key={i} className='px-6 py-4'>
          <div className='h-4 animate-pulse rounded bg-slate-200' />
        </td>
      ))}
    </tr>
  );
}

export default function StudentResults() {
  const navigate = useNavigate();
  const { user } = useContext(AuthContext);
  const [results, setResults] = useState([]);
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

    const fetchResults = async () => {
      try {
        setLoading(true);
        // Backend enforces student can only see own results via role check
        const response = await getResults({ studentId });
        setResults(response.data.results || []);
      } catch (error) {
        toast.error(error?.message || 'Failed to load results');
      } finally {
        setLoading(false);
      }
    };

    fetchResults();
  }, [studentId, navigate]);

  const stats = useMemo(() => {
    if (!results.length) return null;
    const passed = results.filter((r) => r.grade !== 'F').length;
    const totalMarks = results.reduce((s, r) => s + (r.totalMarks || 0), 0);
    return {
      total: results.length,
      passed,
      failed: results.length - passed,
      passRate: ((passed / results.length) * 100).toFixed(1),
      avgMarks: results.length ? (totalMarks / results.length).toFixed(1) : 0,
    };
  }, [results]);

  const totalPages = Math.ceil(results.length / PAGE_SIZE);
  const paginated = results.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  return (
    <div className='min-h-screen bg-gradient-to-br from-purple-50 via-white to-pink-50'>
      <header className='bg-gradient-to-r from-purple-600 to-pink-600 px-8 py-8 text-white shadow-lg'>
        <div className='mx-auto max-w-5xl'>
          <button onClick={() => navigate('/student-dashboard')} className='mb-3 text-sm font-semibold text-purple-200 hover:text-white'>
            ← Back to Dashboard
          </button>
          <h1 className='text-3xl font-bold'>My Results</h1>
          <p className='mt-1 text-purple-100'>Your academic performance overview</p>
        </div>
      </header>

      <main className='mx-auto max-w-5xl p-6'>
        {/* Stats */}
        {stats && (
          <div className='mb-8 grid grid-cols-2 gap-4 md:grid-cols-5'>
            {[
              ['Subjects', stats.total, 'border-purple-500 text-purple-600'],
              ['Passed', stats.passed, 'border-emerald-500 text-emerald-600'],
              ['Failed', stats.failed, 'border-rose-500 text-rose-600'],
              ['Pass Rate', `${stats.passRate}%`, 'border-blue-500 text-blue-600'],
              ['Avg Marks', stats.avgMarks, 'border-amber-500 text-amber-600'],
            ].map(([label, value, cls]) => (
              <div key={label} className={`rounded-xl border-l-4 bg-white p-5 shadow-sm ${cls}`}>
                <p className='text-xs font-semibold uppercase tracking-wide text-slate-500'>{label}</p>
                <p className={`mt-2 text-3xl font-extrabold ${cls.split(' ')[1]}`}>{value}</p>
              </div>
            ))}
          </div>
        )}

        {/* Table */}
        <div className='overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm'>
          <div className='border-b px-6 py-4'>
            <h2 className='text-lg font-bold text-slate-800'>Result Details</h2>
          </div>
          <div className='overflow-x-auto'>
            <table className='w-full text-sm'>
              <thead className='bg-slate-50 text-left text-slate-600'>
                <tr>
                  <th className='px-6 py-3 font-semibold'>Subject</th>
                  <th className='px-6 py-3 font-semibold'>Semester</th>
                  <th className='px-6 py-3 font-semibold text-center'>Sessional</th>
                  <th className='px-6 py-3 font-semibold text-center'>Internal</th>
                  <th className='px-6 py-3 font-semibold text-center'>External</th>
                  <th className='px-6 py-3 font-semibold text-center'>Total</th>
                  <th className='px-6 py-3 font-semibold text-center'>Grade</th>
                  <th className='px-6 py-3 font-semibold text-center'>Status</th>
                </tr>
              </thead>
              <tbody>
                {loading
                  ? [...Array(5)].map((_, i) => <SkeletonRow key={i} />)
                  : paginated.length
                  ? paginated.map((result) => {
                      const isPass = result.grade !== 'F';
                      return (
                        <tr key={result._id} className='border-b hover:bg-slate-50'>
                          <td className='px-6 py-4'>
                            <p className='font-medium text-slate-800'>{result.subject?.subjectName || 'N/A'}</p>
                            <p className='text-xs text-slate-400'>{result.subject?.subjectCode}</p>
                          </td>
                          <td className='px-6 py-4 text-slate-600'>Sem {result.semester}</td>
                          <td className='px-6 py-4 text-center text-slate-700'>{result.sessionalMarks ?? '—'}</td>
                          <td className='px-6 py-4 text-center text-slate-700'>{result.internalMarks ?? '—'}</td>
                          <td className='px-6 py-4 text-center text-slate-700'>{result.externalMarks ?? '—'}</td>
                          <td className='px-6 py-4 text-center font-bold text-slate-800'>{result.totalMarks ?? '—'}</td>
                          <td className='px-6 py-4 text-center'>
                            <span className={`rounded-full px-3 py-1 text-xs font-bold ${GRADE_STYLES[result.grade] || 'bg-slate-100 text-slate-600'}`}>
                              {result.grade || 'N/A'}
                            </span>
                          </td>
                          <td className='px-6 py-4 text-center'>
                            <span className={`rounded-full px-3 py-1 text-xs font-bold ${isPass ? 'bg-emerald-100 text-emerald-700' : 'bg-rose-100 text-rose-700'}`}>
                              {isPass ? 'Pass' : 'Fail'}
                            </span>
                          </td>
                        </tr>
                      );
                    })
                  : (
                    <tr>
                      <td colSpan='8' className='px-6 py-16 text-center'>
                        <div className='text-4xl mb-3 opacity-30'>📄</div>
                        <p className='font-semibold text-slate-600'>No results published yet</p>
                        <p className='mt-1 text-sm text-slate-400'>Results will appear here once published by your instructor.</p>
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
                Showing {(page - 1) * PAGE_SIZE + 1}–{Math.min(page * PAGE_SIZE, results.length)} of {results.length}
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
