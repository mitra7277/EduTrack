import { useContext, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import toast from 'react-hot-toast';
import { AuthContext } from '../context/AuthContext.jsx';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';
const DEPARTMENT_OPTIONS = ['CSE', 'IT', 'ECE', 'ME', 'CE', 'EE'];

export default function TeacherManagement() {
  const navigate = useNavigate();
  const { user } = useContext(AuthContext);
  const [teachers, setTeachers] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    department: 'CSE',
    qualification: '',
    experience: '',
  });

  // Check if user is admin
  useEffect(() => {
    if (user?.role !== 'admin') {
      toast.error('Only admins can manage teachers');
      navigate('/dashboard');
      return;
    }

    fetchTeachers();
  }, [user, navigate]);

  const fetchTeachers = async () => {
    try {
      setLoading(true);
      const token = localStorage.getItem('token') || sessionStorage.getItem('token');

      const response = await axios.get(`${API_URL}/teachers`, {
        headers: { Authorization: `Bearer ${token}` },
      });

      setTeachers(response.data.teachers || []);
    } catch (error) {
      console.error('Error fetching teachers:', error);
      toast.error('Failed to load teachers');
    } finally {
      setLoading(false);
    }
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const resetForm = () => {
    setFormData({
      name: '',
      email: '',
      department: 'CSE',
      qualification: '',
      experience: '',
    });
    setEditingId(null);
    setShowForm(false);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    try {
      const token = localStorage.getItem('token') || sessionStorage.getItem('token');

      if (!formData.name || !formData.email || !formData.department) {
        toast.error('Please fill in all required fields');
        return;
      }

      if (editingId) {
        await axios.put(`${API_URL}/teachers/${editingId}`, formData, {
          headers: { Authorization: `Bearer ${token}` },
        });
        toast.success('Teacher updated successfully!');
      } else {
        await axios.post(`${API_URL}/teachers`, formData, {
          headers: { Authorization: `Bearer ${token}` },
        });
        toast.success('Teacher added successfully!');
      }

      resetForm();
      fetchTeachers();
    } catch (error) {
      console.error('Error saving teacher:', error);
      toast.error(error.response?.data?.message || 'Failed to save teacher');
    }
  };

  const handleEdit = (teacher) => {
    setFormData({
      name: teacher.name,
      email: teacher.email,
      department: teacher.department || 'CSE',
      qualification: teacher.qualification || '',
      experience: teacher.experience || '',
    });
    setEditingId(teacher._id);
    setShowForm(true);
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Are you sure you want to delete this teacher?')) {
      return;
    }

    try {
      const token = localStorage.getItem('token') || sessionStorage.getItem('token');

      await axios.delete(`${API_URL}/teachers/${id}`, {
        headers: { Authorization: `Bearer ${token}` },
      });

      toast.success('Teacher deleted successfully!');
      fetchTeachers();
    } catch (error) {
      console.error('Error deleting teacher:', error);
      toast.error('Failed to delete teacher');
    }
  };

  if (loading) {
    return (
      <div className='flex items-center justify-center min-h-screen'>
        <div className='text-xl text-gray-600'>Loading teachers...</div>
      </div>
    );
  }

  return (
    <div className='min-h-screen bg-gray-100'>
      {/* Header */}
      <header className='bg-gradient-to-r from-indigo-600 to-blue-600 text-white p-8 shadow-lg'>
        <div className='max-w-7xl mx-auto flex items-center justify-between'>
          <div>
            <h1 className='text-4xl font-bold mb-2'>Manage Teachers</h1>
            <p className='text-indigo-100'>Add, edit, or remove teachers from the system</p>
          </div>
          <button
            onClick={() => navigate(-1)}
            className='bg-white/20 hover:bg-white/30 text-white px-5 py-2 rounded-lg font-semibold transition'
          >
            ← Back
          </button>
        </div>
      </header>

      {/* Main Content */}
      <main className='max-w-7xl mx-auto p-6'>
        {/* Add Teacher Button */}
        <div className='mb-8'>
          {!showForm && (
            <button
              onClick={() => setShowForm(true)}
              className='bg-indigo-600 text-white px-6 py-3 rounded-lg hover:bg-indigo-700 font-semibold'
            >
              + Add New Teacher
            </button>
          )}
        </div>

        {/* Add/Edit Form */}
        {showForm && (
          <div className='bg-white rounded-lg shadow mb-8 p-8'>
            <h2 className='text-2xl font-bold text-gray-800 mb-6'>
              {editingId ? 'Edit Teacher' : 'Add New Teacher'}
            </h2>

            {editingId && (
              <button
                type='button'
                onClick={resetForm}
                className='mb-6 flex items-center gap-1 text-sm font-semibold text-indigo-600 hover:text-indigo-800 transition'
              >
                ← Back to Teachers List
              </button>
            )}

            <form onSubmit={handleSubmit}>
              <div className='grid grid-cols-1 md:grid-cols-2 gap-6 mb-6'>
                <div>
                  <label className='block text-sm font-semibold text-gray-700 mb-2'>
                    Name *
                  </label>
                  <input
                    type='text'
                    name='name'
                    value={formData.name}
                    onChange={handleChange}
                    className='w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500'
                    required
                  />
                </div>

                <div>
                  <label className='block text-sm font-semibold text-gray-700 mb-2'>
                    Email *
                  </label>
                  <input
                    type='email'
                    name='email'
                    value={formData.email}
                    onChange={handleChange}
                    className='w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500'
                    required
                  />
                </div>

                {!editingId && (
                  <div>
                    <label htmlFor='initial-password' className='block text-sm font-semibold text-gray-700 mb-2'>
                      Initial password *
                    </label>
                    <input id='initial-password' type='password' autoComplete='new-password'
                      name='password' value={formData.password || ''} onChange={handleChange}
                      className='w-full px-4 py-2 border border-gray-300 rounded-lg'
                      minLength={12} required />
                  </div>
                )}

                <div>
                  <label className='block text-sm font-semibold text-gray-700 mb-2'>
                    Department *
                  </label>
                  <select
                    name='department'
                    value={formData.department}
                    onChange={handleChange}
                    className='w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500'
                    required
                  >
                    {DEPARTMENT_OPTIONS.map((dept) => (
                      <option key={dept} value={dept}>
                        {dept}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className='block text-sm font-semibold text-gray-700 mb-2'>
                    Qualification
                  </label>
                  <input
                    type='text'
                    name='qualification'
                    value={formData.qualification}
                    onChange={handleChange}
                    placeholder='e.g., B.Tech, M.Tech'
                    className='w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500'
                  />
                </div>

                <div>
                  <label className='block text-sm font-semibold text-gray-700 mb-2'>
                    Experience (Years)
                  </label>
                  <input
                    type='number'
                    name='experience'
                    value={formData.experience}
                    onChange={handleChange}
                    min='0'
                    className='w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500'
                  />
                </div>
              </div>

              <div className='flex gap-4'>
                <button
                  type='submit'
                  className='flex-1 bg-indigo-600 text-white py-2 rounded-lg hover:bg-indigo-700 font-semibold'
                >
                  {editingId ? 'Update Teacher' : 'Add Teacher'}
                </button>
                <button
                  type='button'
                  onClick={resetForm}
                  className='flex-1 bg-gray-500 text-white py-2 rounded-lg hover:bg-gray-600 font-semibold'
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        )}

        {/* Teachers Table */}
        <div className='bg-white rounded-lg shadow'>
          <div className='border-b p-6'>
            <h2 className='text-2xl font-bold text-gray-800'>
              Teachers List ({teachers.length})
            </h2>
          </div>

          {teachers.length > 0 ? (
            <div className='overflow-x-auto'>
              <table className='w-full'>
                <thead className='bg-gray-50 border-b'>
                  <tr>
                    <th className='px-6 py-3 text-left text-sm font-semibold text-gray-700'>
                      Name
                    </th>
                    <th className='px-6 py-3 text-left text-sm font-semibold text-gray-700'>
                      Email
                    </th>
                    <th className='px-6 py-3 text-left text-sm font-semibold text-gray-700'>
                      Department
                    </th>
                    <th className='px-6 py-3 text-left text-sm font-semibold text-gray-700'>
                      Qualification
                    </th>
                    <th className='px-6 py-3 text-left text-sm font-semibold text-gray-700'>
                      Experience
                    </th>
                    <th className='px-6 py-3 text-left text-sm font-semibold text-gray-700'>
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {teachers.map((teacher) => (
                    <tr key={teacher._id} className='border-b hover:bg-gray-50'>
                      <td className='px-6 py-4 text-sm text-gray-700'>{teacher.name}</td>
                      <td className='px-6 py-4 text-sm text-gray-700'>{teacher.email}</td>
                      <td className='px-6 py-4 text-sm'>
                        <span className='px-3 py-1 rounded-full text-xs font-semibold bg-blue-100 text-blue-800'>
                          {teacher.department || 'N/A'}
                        </span>
                      </td>
                      <td className='px-6 py-4 text-sm text-gray-700'>
                        {teacher.qualification || '-'}
                      </td>
                      <td className='px-6 py-4 text-sm text-gray-700'>
                        {teacher.experience ? `${teacher.experience} years` : '-'}
                      </td>
                      <td className='px-6 py-4 text-sm'>
                        <div className='flex gap-2'>
                          <button
                            onClick={() => handleEdit(teacher)}
                            className='bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700 font-semibold text-xs'
                          >
                            Edit
                          </button>
                          <button
                            onClick={() => handleDelete(teacher._id)}
                            className='bg-red-600 text-white px-4 py-2 rounded hover:bg-red-700 font-semibold text-xs'
                          >
                            Delete
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className='p-8 text-center text-gray-500'>
              No teachers added yet
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
