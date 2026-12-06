import { useContext, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import toast from 'react-hot-toast';
import { AuthContext } from '../context/AuthContext.jsx';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';
const SECTIONS = ['A', 'B', 'C', 'D', 'E'];

export default function ViewAttendance() {
  const navigate = useNavigate();
  const { user } = useContext(AuthContext);
  const [filters, setFilters] = useState({
    section: '',
    subject: '',
    dateFrom: '',
    dateTo: '',
  });
  const [attendance, setAttendance] = useState([]);
  const [subjects, setSubjects] = useState([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const fetchSubjects = async () => {
      try {
        const token = localStorage.getItem('token') || sessionStorage.getItem('token');
        const subjectsRes = await axios.get(`${API_URL}/subjects`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        setSubjects(subjectsRes.data.subjects || []);
      } catch (error) {
        console.error('Error fetching subjects:', error);
      }
    };

    fetchSubjects();
  }, []);

  const fetchAttendance = async () => {
    try {
      setLoading(true);
      const token = localStorage.getItem('token') || sessionStorage.getItem('token');

      let url = `${API_URL}/attendance`;
      const params = new URLSearchParams();

      if (filters.section) params.append('section', filters.section);
      if (filters.subject) params.append('subject', filters.subject);
      if (filters.dateFrom) params.append('dateFrom', filters.dateFrom);
      if (filters.dateTo) params.append('dateTo', filters.dateTo);

      // If student, fetch their attendance
      if (user?.role === 'student') {
        const studentId = user?.studentId || user?._id || user?.id;
        if (!studentId || String(studentId).length !== 24) {
          toast.error('Student ID not found. Please log in again.');
          return;
        }
        url = `${API_URL}/attendance/student/${studentId}`;
      }

      const response = await axios.get(`${url}${params.toString() ? '?' + params.toString() : ''}`, {
        headers: { Authorization: `Bearer ${token}` },
      });

      setAttendance(response.data.records || []);
    } catch (error) {
      console.error('Error fetching attendance:', error);
      toast.error('Failed to load attendance data');
    } finally {
      setLoading(false);
    }
  };

  const handleFilterChange = (e) => {
    const { name, value } = e.target;
    setFilters((prev) => ({ ...prev, [name]: value }));
  };

  const handleApplyFilters = (e) => {
    e.preventDefault();
    fetchAttendance();
  };

  const handleReset = () => {
    setFilters({
      section: '',
      subject: '',
      dateFrom: '',
      dateTo: '',
    });
    setAttendance([]);
  };

  const getAttendanceSummary = () => {
    if (attendance.length === 0) return null;

    const summary = {
      total: attendance.length,
      present: attendance.filter((a) => a.status === 'present').length,
      absent: attendance.filter((a) => a.status === 'absent').length,
      leave: attendance.filter((a) => a.status === 'leave').length,
    };

    summary.percentage = ((summary.present / summary.total) * 100).toFixed(2);
    return summary;
  };

  const summary = getAttendanceSummary();

  return (
    <div className='min-h-screen bg-gray-100'>
      {/* Header */}
      <header className='bg-gradient-to-r from-blue-600 to-teal-600 text-white p-8 shadow-lg'>
        <div className='max-w-7xl mx-auto'>
          <h1 className='text-4xl font-bold mb-2'>View Attendance</h1>
          <p className='text-blue-100'>Check attendance records and statistics</p>
        </div>
      </header>

      {/* Main Content */}
      <main className='max-w-7xl mx-auto p-6'>
        {/* Filters */}
        {user?.role === 'teacher' && (
          <div className='bg-white rounded-lg shadow mb-8 p-6'>
            <h2 className='text-xl font-bold text-gray-800 mb-4'>Filters</h2>
            <form onSubmit={handleApplyFilters}>
              <div className='grid grid-cols-1 md:grid-cols-5 gap-4 mb-4'>
                <div>
                  <label className='block text-sm font-semibold text-gray-700 mb-2'>Section</label>
                  <select
                    name='section'
                    value={filters.section}
                    onChange={handleFilterChange}
                    className='w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500'
                  >
                    <option value=''>All Sections</option>
                    {SECTIONS.map((section) => (
                      <option key={section} value={section}>
                        Section {section}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className='block text-sm font-semibold text-gray-700 mb-2'>Subject</label>
                  <select
                    name='subject'
                    value={filters.subject}
                    onChange={handleFilterChange}
                    className='w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500'
                  >
                    <option value=''>All Subjects</option>
                    {subjects.map((subject) => (
                      <option key={subject._id} value={subject._id}>
                        {subject.subjectName}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className='block text-sm font-semibold text-gray-700 mb-2'>From Date</label>
                  <input
                    type='date'
                    name='dateFrom'
                    value={filters.dateFrom}
                    onChange={handleFilterChange}
                    className='w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500'
                  />
                </div>

                <div>
                  <label className='block text-sm font-semibold text-gray-700 mb-2'>To Date</label>
                  <input
                    type='date'
                    name='dateTo'
                    value={filters.dateTo}
                    onChange={handleFilterChange}
                    className='w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500'
                  />
                </div>

                <div className='flex items-end gap-2'>
                  <button
                    type='submit'
                    className='flex-1 bg-blue-600 text-white py-2 rounded-lg hover:bg-blue-700 font-semibold'
                  >
                    Search
                  </button>
                  <button
                    type='button'
                    onClick={handleReset}
                    className='flex-1 bg-gray-500 text-white py-2 rounded-lg hover:bg-gray-600 font-semibold'
                  >
                    Reset
                  </button>
                </div>
              </div>
            </form>
          </div>
        )}

        {/* Summary Stats */}
        {summary && (
          <div className='grid grid-cols-1 md:grid-cols-4 gap-4 mb-8'>
            <div className='bg-white rounded-lg shadow p-6 border-l-4 border-blue-600'>
              <p className='text-gray-600 text-sm font-semibold'>Total Classes</p>
              <p className='text-3xl font-bold text-blue-600 mt-2'>{summary.total}</p>
            </div>
            <div className='bg-white rounded-lg shadow p-6 border-l-4 border-green-600'>
              <p className='text-gray-600 text-sm font-semibold'>Present</p>
              <p className='text-3xl font-bold text-green-600 mt-2'>{summary.present}</p>
            </div>
            <div className='bg-white rounded-lg shadow p-6 border-l-4 border-red-600'>
              <p className='text-gray-600 text-sm font-semibold'>Absent</p>
              <p className='text-3xl font-bold text-red-600 mt-2'>{summary.absent}</p>
            </div>
            <div className='bg-white rounded-lg shadow p-6 border-l-4 border-yellow-600'>
              <p className='text-gray-600 text-sm font-semibold'>Attendance %</p>
              <p className='text-3xl font-bold text-yellow-600 mt-2'>{summary.percentage}%</p>
            </div>
          </div>
        )}

        {/* Attendance Table */}
        <div className='bg-white rounded-lg shadow'>
          <div className='border-b p-6'>
            <h2 className='text-2xl font-bold text-gray-800'>Attendance Records</h2>
          </div>

          {loading ? (
            <div className='p-8 text-center text-gray-500'>Loading...</div>
          ) : attendance.length > 0 ? (
            <div className='overflow-x-auto'>
              <table className='w-full'>
                <thead className='bg-gray-50 border-b'>
                  <tr>
                    <th className='px-6 py-3 text-left text-sm font-semibold text-gray-700'>Roll #</th>
                    <th className='px-6 py-3 text-left text-sm font-semibold text-gray-700'>Student Name</th>
                    <th className='px-6 py-3 text-left text-sm font-semibold text-gray-700'>Subject</th>
                    <th className='px-6 py-3 text-left text-sm font-semibold text-gray-700'>Date</th>
                    <th className='px-6 py-3 text-left text-sm font-semibold text-gray-700'>Status</th>
                    <th className='px-6 py-3 text-left text-sm font-semibold text-gray-700'>Remarks</th>
                  </tr>
                </thead>
                <tbody>
                  {attendance.map((record) => (
                    <tr key={record._id} className='border-b hover:bg-gray-50'>
                      <td className='px-6 py-4 text-sm text-gray-700'>{record.rollNumber}</td>
                      <td className='px-6 py-4 text-sm text-gray-700'>
                        {record.student?.name || 'N/A'}
                      </td>
                      <td className='px-6 py-4 text-sm text-gray-700'>
                        {record.subject?.subjectName || 'N/A'}
                      </td>
                      <td className='px-6 py-4 text-sm text-gray-700'>
                        {new Date(record.date).toLocaleDateString()}
                      </td>
                      <td className='px-6 py-4 text-sm'>
                        <span
                          className={`px-3 py-1 rounded-full text-xs font-semibold ${
                            record.status === 'present'
                              ? 'bg-green-100 text-green-800'
                              : record.status === 'absent'
                                ? 'bg-red-100 text-red-800'
                                : 'bg-yellow-100 text-yellow-800'
                          }`}
                        >
                          {record.status?.charAt(0).toUpperCase() + record.status?.slice(1)}
                        </span>
                      </td>
                      <td className='px-6 py-4 text-sm text-gray-700'>{record.remarks || '-'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className='p-8 text-center text-gray-500'>
              {user?.role === 'student'
                ? 'No attendance records found for your account.'
                : 'No attendance records found. Try adjusting your filters.'}
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
