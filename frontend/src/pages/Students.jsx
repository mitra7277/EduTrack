import { useContext, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import * as XLSX from 'xlsx';
import { AuthContext } from '../context/AuthContext.jsx';
import { getStudents, addStudent, bulkImportStudents, deleteStudent, updateStudent } from '../services/api.js';
import { useBranches } from '../hooks/useBranches.js';
import FilterBar from '../components/FilterBar.jsx';

const SECTION_OPTIONS = ['A', 'B', 'C', 'D', 'E'];

const getErrorMessage = (error, fallbackMessage) => {
  if (Array.isArray(error?.errors) && error.errors.length > 0) return error.errors.join('\n');
  if (Array.isArray(error?.response?.data?.errors) && error.response.data.errors.length > 0)
    return error.response.data.errors.join('\n');
  return error?.message || error?.response?.data?.message || fallbackMessage;
};

const initialFormData = {
  rollNumber: '',
  name: '',
  email: '',
  semester: '1',
  branch: '',
  section: 'A',
  phone: '',
  address: '',
};

export default function Students() {
  const { user } = useContext(AuthContext);
  const navigate = useNavigate();
  const isAdmin = user?.role === 'admin';
  const canManageStudents = user?.role === 'admin' || user?.role === 'teacher';
  const { branches } = useBranches();

  const [students, setStudents] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [editId, setEditId] = useState(null);
  const [loading, setLoading] = useState(false);
  const [importing, setImporting] = useState(false);
  const [filters, setFilters] = useState({ semester: '', branch: '', section: '', subject: '' });
  const [formData, setFormData] = useState(initialFormData);

  useEffect(() => { fetchStudents(); }, [filters]);

  const fetchStudents = async () => {
    try {
      setLoading(true);
      const response = await getStudents(filters);
      setStudents(response.data.students || []);
    } catch (error) {
      toast.error(getErrorMessage(error, 'Error fetching students'));
    } finally {
      setLoading(false);
    }
  };

  const handleChange = (e) => setFormData((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  const handleFilterChange = (e) => setFilters((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  const clearFilters = () => setFilters({ semester: '', branch: '', section: '', subject: '' });

  const resetForm = () => { setFormData(initialFormData); setEditId(null); setShowForm(false); };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const payload = { ...formData, semester: Number(formData.semester) };
    try {
      if (editId) {
        await updateStudent(editId, payload);
        toast.success('Student updated successfully');
      } else {
        await addStudent(payload);
        toast.success('Student added successfully');
      }
      resetForm();
      fetchStudents();
    } catch (error) {
      toast.error(getErrorMessage(error, 'Error saving student'));
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Are you sure you want to delete this student?')) return;
    try {
      const response = await deleteStudent(id);
      const cleanup = response?.data?.cleanup;
      toast.success(
        cleanup
          ? `Student deleted. Removed ${cleanup.removedResults || 0} results and ${cleanup.removedAttendance || 0} attendance records.`
          : 'Student deleted successfully'
      );
      fetchStudents();
    } catch (error) {
      toast.error(getErrorMessage(error, 'Error deleting student'));
    }
  };

  const handleImportStudents = async (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    try {
      setImporting(true);
      const buffer = await file.arrayBuffer();
      const workbook = XLSX.read(buffer, { type: 'array' });
      const sheet = workbook.Sheets[workbook.SheetNames[0]];
      const rows = XLSX.utils.sheet_to_json(sheet, { defval: '' });
      const studentsPayload = rows.map((row) => ({
        rollNumber: row.rollNumber || row['Roll Number'] || row.roll || '',
        name: row.name || row.Name || '',
        email: row.email || row.Email || '',
        phone: row.phone || row.Phone || '',
        semester: Number(row.semester || row.Semester || 1),
        branch: row.branch || row.Branch || '',
        section: row.section || row.Section || 'A',
        address: row.address || row.Address || '',
      }));
      const response = await bulkImportStudents({ students: studentsPayload });
      toast.success(
        `Imported ${response?.data?.count || 0} students${response?.data?.failedCount ? `, ${response.data.failedCount} failed` : ''}.`
      );
      fetchStudents();
    } catch (error) {
      toast.error(getErrorMessage(error, 'Failed to import students'));
    } finally {
      setImporting(false);
      event.target.value = '';
    }
  };

  const handleEdit = (student) => {
    setFormData({
      rollNumber: student.rollNumber || '',
      name: student.name || '',
      email: student.email || '',
      semester: String(student.semester || '1'),
      branch: student.branch || '',
      section: student.section || 'A',
      phone: student.phone || '',
      address: student.address || '',
    });
    setEditId(student._id);
    setShowForm(true);
  };

  return (
    <div className='min-h-screen bg-gradient-to-br from-slate-50 via-white to-blue-50 p-6'>
      <button
        onClick={() => navigate('/dashboard')}
        className='mb-4 text-sm font-semibold text-slate-500 hover:text-slate-800'
      >
        ← Back to Dashboard
      </button>

      <div className='rounded-2xl border border-slate-200 bg-white p-6 shadow-sm'>
        <div className='mb-6 flex flex-wrap items-center justify-between gap-4'>
          <div>
            <h1 className='text-3xl font-extrabold text-slate-900'>Students Management</h1>
            <p className='mt-1 text-sm text-slate-500'>Manage student records, branches, and semesters.</p>
          </div>
          <div className='flex flex-wrap gap-3'>
            {canManageStudents && (
              <>
                <button
                  onClick={() => { if (showForm) resetForm(); else setShowForm(true); }}
                  className='rounded-xl bg-blue-600 px-4 py-2 font-semibold text-white hover:bg-blue-700'
                >
                  {showForm ? 'Cancel' : editId ? 'Edit Student' : '+ Add Student'}
                </button>
                <label className='cursor-pointer rounded-xl bg-emerald-600 px-4 py-2 text-center font-semibold text-white hover:bg-emerald-700'>
                  {importing ? 'Importing...' : 'Import Excel'}
                  <input type='file' accept='.csv,.xlsx,.xls' className='hidden' onChange={handleImportStudents} disabled={importing} />
                </label>
              </>
            )}
          </div>
        </div>

        {!isAdmin && (
          <div className='mb-6 rounded-2xl border border-amber-300 bg-amber-50 p-4 text-amber-900'>
            <p className='font-semibold'>Teacher view</p>
            <p className='text-sm'>Teachers can review and manage student information here.</p>
          </div>
        )}

        {/* Filters */}
        <FilterBar
          filters={filters}
          onChange={handleFilterChange}
          onClear={clearFilters}
          branches={branches}
        />

        {/* Form */}
        {showForm && canManageStudents && (
          <form onSubmit={handleSubmit} className='mb-6 grid grid-cols-1 gap-4 rounded-2xl border border-slate-200 bg-slate-50 p-5 md:grid-cols-2'>
            <input name='rollNumber' value={formData.rollNumber} onChange={handleChange} placeholder='Roll Number' className='rounded-lg border border-slate-300 px-3 py-2 text-sm' minLength={4} maxLength={20} required />
            <input name='name' value={formData.name} onChange={handleChange} placeholder='Full Name' className='rounded-lg border border-slate-300 px-3 py-2 text-sm' minLength={3} maxLength={100} required />
            <input name='email' type='email' value={formData.email} onChange={handleChange} placeholder='Email' className='rounded-lg border border-slate-300 px-3 py-2 text-sm' required />
            <input name='phone' value={formData.phone} onChange={handleChange} placeholder='Phone' className='rounded-lg border border-slate-300 px-3 py-2 text-sm' inputMode='numeric' minLength={10} pattern='\d{10,}' title='Phone must contain at least 10 digits' required />
            <select name='semester' value={formData.semester} onChange={handleChange} className='rounded-lg border border-slate-300 px-3 py-2 text-sm' required>
              {[1,2,3,4,5,6,7,8].map((s) => <option key={s} value={s}>Semester {s}</option>)}
            </select>
            <select name='branch' value={formData.branch} onChange={handleChange} className='rounded-lg border border-slate-300 px-3 py-2 text-sm' required>
              <option value=''>Select Branch</option>
              {branches.map((b) => <option key={b.name} value={b.name}>{b.name} — {b.fullName}</option>)}
            </select>
            <select name='section' value={formData.section} onChange={handleChange} className='rounded-lg border border-slate-300 px-3 py-2 text-sm' required>
              {SECTION_OPTIONS.map((s) => <option key={s} value={s}>Section {s}</option>)}
            </select>
            <input name='address' value={formData.address} onChange={handleChange} placeholder='Address (optional)' className='rounded-lg border border-slate-300 px-3 py-2 text-sm' minLength={5} maxLength={200} />
            <div className='flex gap-3 md:col-span-2'>
              <button type='submit' className='rounded-lg bg-emerald-600 px-6 py-2 font-semibold text-white hover:bg-emerald-700'>
                {editId ? 'Update Student' : 'Save Student'}
              </button>
              <button type='button' onClick={resetForm} className='rounded-lg border border-slate-300 px-6 py-2 font-semibold text-slate-600 hover:bg-slate-100'>
                Cancel
              </button>
            </div>
          </form>
        )}

        {/* Table */}
        {loading ? (
          <p className='py-8 text-center text-slate-500'>Loading students...</p>
        ) : (
          <div className='overflow-x-auto'>
            <table className='w-full text-sm'>
              <thead className='bg-slate-100 text-left text-slate-700'>
                <tr>
                  <th className='px-4 py-3'>Roll No.</th>
                  <th className='px-4 py-3'>Name</th>
                  <th className='px-4 py-3'>Branch</th>
                  <th className='px-4 py-3'>Semester</th>
                  <th className='px-4 py-3'>Section</th>
                  <th className='px-4 py-3'>GPA</th>
                  <th className='px-4 py-3'>Actions</th>
                </tr>
              </thead>
              <tbody>
                {students.map((student) => (
                  <tr key={student._id} className='border-b border-slate-100 hover:bg-slate-50'>
                    <td className='px-4 py-3 font-mono text-xs text-slate-600'>{student.rollNumber}</td>
                    <td className='px-4 py-3 font-semibold text-slate-900'>{student.name}</td>
                    <td className='px-4 py-3'>
                      <span className='rounded-md bg-indigo-50 px-2 py-0.5 text-xs font-semibold text-indigo-700'>{student.branch}</span>
                    </td>
                    <td className='px-4 py-3 text-slate-600'>Sem {student.semester}</td>
                    <td className='px-4 py-3 text-slate-600'>{student.section || 'N/A'}</td>
                    <td className='px-4 py-3 font-semibold text-emerald-700'>{Number(student.gpa || 0).toFixed(2)}</td>
                    <td className='px-4 py-3'>
                      {canManageStudents && (
                        <button onClick={() => handleEdit(student)} className='mr-3 text-blue-600 hover:underline'>Edit</button>
                      )}
                      {isAdmin && (
                        <button onClick={() => handleDelete(student._id)} className='text-rose-600 hover:underline'>Delete</button>
                      )}
                    </td>
                  </tr>
                ))}
                {students.length === 0 && (
                  <tr>
                    <td colSpan='7' className='px-4 py-10 text-center text-slate-500'>No students found.</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
