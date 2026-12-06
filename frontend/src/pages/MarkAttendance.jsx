import { useContext, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { AuthContext } from '../context/AuthContext.jsx';
import { getStudents, getSubjects, saveAttendance } from '../services/api.js';

const SECTIONS = ['A', 'B', 'C', 'D', 'E'];

export default function MarkAttendance() {
  const navigate = useNavigate();
  const { user } = useContext(AuthContext);
  const [formData, setFormData] = useState({
    subject: '',
    section: '',
    date: new Date().toISOString().split('T')[0],
  });
  const [students, setStudents] = useState([]);
  const [subjects, setSubjects] = useState([]);
  const [attendance, setAttendance] = useState({});
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [remarks, setRemarks] = useState({});

  useEffect(() => {
    const fetchData = async () => {
      try {
        const token = localStorage.getItem('token') || sessionStorage.getItem('token');
        if (!token) {
          toast.error('Authentication required');
          navigate('/login');
          return;
        }

        const subjectsRes = await getSubjects();
        setSubjects(subjectsRes.data.subjects || []);

        if (formData.section) {
          const studentsRes = await getStudents({ section: formData.section });
          const list = studentsRes.data.students || [];
          setStudents(list);

          const initialAttendance = {};
          list.forEach((student) => {
            initialAttendance[student._id] = 'present';
          });
          setAttendance(initialAttendance);
        }
      } catch (error) {
        console.error('Error fetching data:', error);
        toast.error('Failed to load data');
      } finally {
        setLoading(false);
      }
    };

    setLoading(true);
    fetchData();
  }, [formData.section, navigate]);

  const handleFormChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleAttendanceChange = (studentId, status) => {
    setAttendance((prev) => ({ ...prev, [studentId]: status }));
  };

  const handleRemarksChange = (studentId, remark) => {
    setRemarks((prev) => ({ ...prev, [studentId]: remark }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!formData.subject) {
      toast.error('Please select a subject');
      return;
    }
    if (!formData.section || !formData.date) {
      toast.error('Please select section and date');
      return;
    }
    if (students.length === 0) {
      toast.error('No students found for the selected section');
      return;
    }

    setSubmitting(true);
    try {
      const records = students.map((student) => ({
        studentId: student._id,
        subject: formData.subject,    // required — ObjectId, never empty at this point
        subjectId: formData.subject,  // alias for backend compatibility
        rollNumber: student.rollNumber,
        section: formData.section,
        date: formData.date,
        status: attendance[student._id] || 'present',
        remarks: remarks[student._id] || '',
      }));

      const response = await saveAttendance({ records });
      toast.success(response?.data?.message || 'Attendance marked successfully!');

      setFormData({
        subject: '',
        section: '',
        date: new Date().toISOString().split('T')[0],
      });
      setStudents([]);
      setAttendance({});
      setRemarks({});
    } catch (error) {
      console.error('Error marking attendance:', error);
      toast.error(error?.message || error?.response?.data?.message || 'Failed to mark attendance');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading && students.length === 0 && formData.section) {
    return (
      <div className='flex items-center justify-center min-h-screen'>
        <div className='text-xl text-gray-600'>Loading...</div>
      </div>
    );
  }

  return (
    <div className='min-h-screen bg-gray-100'>
      <header className='bg-gradient-to-r from-orange-600 to-red-600 text-white p-8 shadow-lg'>
        <div className='max-w-7xl mx-auto'>
          <h1 className='text-4xl font-bold mb-2'>Mark Attendance</h1>
          <p className='text-orange-100'>Record attendance for your class</p>
        </div>
      </header>

      <main className='max-w-7xl mx-auto p-6'>
        <div className='bg-white rounded-lg shadow'>
          <form onSubmit={handleSubmit} className='p-8'>
            <div className='grid grid-cols-1 md:grid-cols-4 gap-4 mb-8'>
              <div>
                <label className='block text-sm font-semibold text-gray-700 mb-2'>Subject *</label>
                <select
                  name='subject'
                  value={formData.subject}
                  onChange={handleFormChange}
                  className='w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500'
                  required
                >
                  <option value=''>Select Subject</option>
                  {subjects.map((subject) => (
                    <option key={subject._id} value={subject._id}>
                      {subject.subjectName}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className='block text-sm font-semibold text-gray-700 mb-2'>Section *</label>
                <select
                  name='section'
                  value={formData.section}
                  onChange={handleFormChange}
                  className='w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500'
                  required
                >
                  <option value=''>Select Section</option>
                  {SECTIONS.map((section) => (
                    <option key={section} value={section}>
                      Section {section}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className='block text-sm font-semibold text-gray-700 mb-2'>Date *</label>
                <input
                  type='date'
                  name='date'
                  value={formData.date}
                  onChange={handleFormChange}
                  className='w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500'
                  required
                />
              </div>

              <div className='flex items-end'>
                <button
                  type='button'
                  onClick={() => {
                    setAttendance((prev) => {
                      const updated = { ...prev };
                      students.forEach((s) => { updated[s._id] = 'present'; });
                      return updated;
                    });
                  }}
                  className='w-full bg-green-600 text-white py-2 rounded-lg hover:bg-green-700 font-semibold'
                >
                  Mark All Present
                </button>
              </div>
            </div>

            {students.length > 0 ? (
              <div className='overflow-x-auto mb-8'>
                <table className='w-full'>
                  <thead className='bg-gray-100 border-b-2'>
                    <tr>
                      <th className='px-6 py-4 text-left text-sm font-semibold text-gray-700'>Roll #</th>
                      <th className='px-6 py-4 text-left text-sm font-semibold text-gray-700'>Student Name</th>
                      <th className='px-6 py-4 text-left text-sm font-semibold text-gray-700'>Attendance</th>
                      <th className='px-6 py-4 text-left text-sm font-semibold text-gray-700'>Remarks</th>
                    </tr>
                  </thead>
                  <tbody>
                    {students.map((student) => (
                      <tr key={student._id} className='border-b hover:bg-gray-50'>
                        <td className='px-6 py-4 text-sm text-gray-700'>{student.rollNumber}</td>
                        <td className='px-6 py-4 text-sm text-gray-700'>{student.name}</td>
                        <td className='px-6 py-4 text-sm'>
                          <select
                            value={attendance[student._id] || 'present'}
                            onChange={(e) => handleAttendanceChange(student._id, e.target.value)}
                            className='px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500'
                          >
                            <option value='present'>Present</option>
                            <option value='absent'>Absent</option>
                            <option value='leave'>Leave</option>
                          </select>
                        </td>
                        <td className='px-6 py-4 text-sm'>
                          <input
                            type='text'
                            value={remarks[student._id] || ''}
                            onChange={(e) => handleRemarksChange(student._id, e.target.value)}
                            placeholder='Add remarks'
                            className='w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500'
                          />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : formData.section ? (
              <div className='text-center py-8 text-gray-500'>
                No students found in selected section
              </div>
            ) : (
              <div className='text-center py-8 text-gray-500'>
                Select a section to view students
              </div>
            )}

            {students.length > 0 && (
              <div className='flex gap-4'>
                <button
                  type='submit'
                  disabled={submitting || !formData.subject}
                  className='flex-1 bg-orange-600 text-white py-3 rounded-lg hover:bg-orange-700 font-semibold disabled:opacity-50'
                >
                  {submitting ? 'Saving...' : 'Save Attendance'}
                </button>
                <button
                  type='button'
                  onClick={() => navigate(-1)}
                  className='flex-1 bg-gray-500 text-white py-3 rounded-lg hover:bg-gray-600 font-semibold'
                >
                  Cancel
                </button>
              </div>
            )}
          </form>
        </div>
      </main>
    </div>
  );
}
