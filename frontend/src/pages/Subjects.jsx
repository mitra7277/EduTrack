import { useContext, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { AuthContext } from '../context/AuthContext.jsx';
import { getSubjects, addSubject, updateSubject, deleteSubject } from '../services/api.js';
import { useBranches } from '../hooks/useBranches.js';

const emptyForm = { subjectName: '', subjectCode: '', semester: '1', branch: '', credits: 3 };

export default function Subjects() {
  const { user } = useContext(AuthContext);
  const canManageSubjects = ['admin', 'teacher'].includes(user?.role);
  const isAdmin = user?.role === 'admin';
  const navigate = useNavigate();
  const { branches } = useBranches();

  const [subjects, setSubjects] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [editId, setEditId] = useState(null);
  const [loading, setLoading] = useState(false);
  const [filters, setFilters] = useState({ semester: '', branch: '' });
  const [searchQuery, setSearchQuery] = useState('');
  const [formData, setFormData] = useState(emptyForm);

  // Resolve the logged-in user's ID from all possible locations in the stored profile/JWT
  const getTeacherId = () =>
    user?._id || user?.id || user?.teacherId || '';

  useEffect(() => { fetchSubjects(); }, [filters]);

  const fetchSubjects = async () => {
    try {
      setLoading(true);
      const response = await getSubjects(filters);
      setSubjects(response.data.subjects || []);
    } catch {
      toast.error('Error fetching subjects');
    } finally {
      setLoading(false);
    }
  };

  const handleFilterChange = (e) => setFilters((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  const handleChange = (e) => setFormData((prev) => ({ ...prev, [e.target.name]: e.target.value }));

  const filteredSubjects = subjects.filter((s) => {
    const q = searchQuery.toLowerCase();
    return s.subjectName.toLowerCase().includes(q) || s.subjectCode.toLowerCase().includes(q);
  });

  const resetForm = () => { setFormData(emptyForm); setEditId(null); setShowForm(false); };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const payload = { ...formData, semester: Number(formData.semester), credits: Number(formData.credits), teacher: getTeacherId() };
    try {
      if (editId) {
        const res = await updateSubject(editId, payload);
        const updated = res.data.subject;
        setSubjects((prev) => prev.map((s) => (s._id === editId ? updated : s)));
        toast.success('Subject updated successfully');
      } else {
        const res = await addSubject(payload);
        const created = res.data.subject;
        setSubjects((prev) => [created, ...prev]);
        toast.success('Subject added successfully');
      }
      resetForm();
    } catch (error) {
      toast.error(error?.message || 'Error saving subject');
    }
  };

  const handleEdit = (subject) => {
    setFormData({
      subjectName: subject.subjectName || '',
      subjectCode: subject.subjectCode || '',
      semester: String(subject.semester || '1'),
      branch: subject.branch || '',
      credits: subject.credits || 3,
    });
    setEditId(subject._id);
    setShowForm(true);
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this subject?')) return;
    try {
      await deleteSubject(id);
      setSubjects((prev) => prev.filter((s) => s._id !== id));
      toast.success('Subject deleted');
    } catch (error) {
      toast.error(error?.message || 'Error deleting subject');
    }
  };

  return (
    <div className='min-h-screen bg-gradient-to-br from-slate-50 via-white to-indigo-50 p-6'>
      <button onClick={() => navigate('/dashboard')} className='mb-4 text-sm font-semibold text-slate-500 hover:text-slate-800'>
        ← Back to Dashboard
      </button>

      <div className='rounded-2xl border border-slate-200 bg-white p-6 shadow-sm'>
        <div className='mb-6 flex flex-wrap items-center justify-between gap-4'>
          <div>
            <h1 className='text-3xl font-extrabold text-slate-900'>Subjects</h1>
            <p className='mt-1 text-sm text-slate-500'>Manage subject codes, titles, branches, and semesters.</p>
          </div>
          <div className='flex flex-wrap items-center gap-3'>
            <span className='rounded-xl bg-slate-100 px-4 py-2 text-sm font-medium text-slate-700'>
              {filteredSubjects.length} / {subjects.length} subjects
            </span>
            {canManageSubjects ? (
              <button
                onClick={() => { setShowForm((p) => !p); setEditId(null); setFormData(emptyForm); }}
                className='rounded-xl bg-blue-600 px-4 py-2 font-semibold text-white hover:bg-blue-700'
              >
                {showForm ? 'Cancel' : '+ Add Subject'}
              </button>
            ) : (
              <div className='rounded-xl border border-amber-300 bg-amber-50 px-4 py-2 text-sm text-amber-900'>
                Login as teacher or admin to manage subjects
              </div>
            )}
          </div>
        </div>

        {/* Form */}
        {showForm && canManageSubjects && (
          <form onSubmit={handleSubmit} className='mb-6 grid gap-4 rounded-2xl border border-slate-200 bg-slate-50 p-5 md:grid-cols-3'>
            <input
              type='text' name='subjectName' value={formData.subjectName} onChange={handleChange}
              placeholder='Subject Name' required
              className='rounded-lg border border-slate-300 px-3 py-2 text-sm'
            />
            <input
              type='text' name='subjectCode' value={formData.subjectCode} onChange={handleChange}
              placeholder='Subject Code (e.g. CS301)' required
              className='rounded-lg border border-slate-300 px-3 py-2 text-sm'
            />
            <select name='semester' value={formData.semester} onChange={handleChange} className='rounded-lg border border-slate-300 px-3 py-2 text-sm'>
              {[1,2,3,4,5,6,7,8].map((s) => <option key={s} value={s}>Semester {s}</option>)}
            </select>
            <select name='branch' value={formData.branch} onChange={handleChange} className='rounded-lg border border-slate-300 px-3 py-2 text-sm' required>
              <option value=''>Select Branch</option>
              {branches.map((b) => <option key={b.name} value={b.name}>{b.name} — {b.fullName}</option>)}
            </select>
            <input
              type='number' name='credits' value={formData.credits} onChange={handleChange}
              placeholder='Credits' min='1' max='4' required
              className='rounded-lg border border-slate-300 px-3 py-2 text-sm'
            />
            <div className='flex gap-3'>
              <button type='submit' className='rounded-lg bg-emerald-600 px-5 py-2 font-semibold text-white hover:bg-emerald-700'>
                {editId ? 'Update' : 'Save'}
              </button>
              <button type='button' onClick={resetForm} className='rounded-lg border border-slate-300 px-5 py-2 font-semibold text-slate-600 hover:bg-slate-100'>
                Cancel
              </button>
            </div>
          </form>
        )}

        {/* Filters */}
        <div className='mb-5 grid gap-3 md:grid-cols-3'>
          <input
            type='text' value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)}
            placeholder='Search by subject name or code'
            className='rounded-lg border border-slate-300 px-3 py-2 text-sm'
          />
          <select name='semester' value={filters.semester} onChange={handleFilterChange} className='rounded-lg border border-slate-300 px-3 py-2 text-sm'>
            <option value=''>All Semesters</option>
            {[1,2,3,4,5,6,7,8].map((s) => <option key={s} value={s}>Semester {s}</option>)}
          </select>
          <select name='branch' value={filters.branch} onChange={handleFilterChange} className='rounded-lg border border-slate-300 px-3 py-2 text-sm'>
            <option value=''>All Branches</option>
            {branches.map((b) => <option key={b.name} value={b.name}>{b.name} — {b.fullName}</option>)}
          </select>
        </div>

        {/* Table */}
        {loading ? (
          <p className='py-8 text-center text-slate-500'>Loading subjects…</p>
        ) : filteredSubjects.length === 0 ? (
          <div className='rounded-2xl border border-dashed border-slate-300 bg-slate-50 p-10 text-center'>
            <p className='text-lg font-semibold text-slate-700'>No subjects found</p>
            <p className='mt-1 text-sm text-slate-500'>Try adjusting your filters or add a new subject.</p>
            {canManageSubjects && (
              <button onClick={() => setShowForm(true)} className='mt-4 rounded-xl bg-blue-600 px-5 py-2 font-semibold text-white hover:bg-blue-700'>
                Add Subject
              </button>
            )}
          </div>
        ) : (
          <div className='overflow-x-auto'>
            <table className='w-full text-sm'>
              <thead className='bg-slate-100 text-left text-slate-700'>
                <tr>
                  <th className='px-4 py-3'>Code</th>
                  <th className='px-4 py-3'>Name</th>
                  <th className='px-4 py-3'>Semester</th>
                  <th className='px-4 py-3'>Branch</th>
                  <th className='px-4 py-3'>Credits</th>
                  <th className='px-4 py-3'>Teacher</th>
                  <th className='px-4 py-3 text-right'>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredSubjects.map((subject) => (
                  <tr key={subject._id} className='border-b border-slate-100 hover:bg-slate-50'>
                    <td className='px-4 py-3 font-mono text-xs font-semibold text-slate-700'>{subject.subjectCode}</td>
                    <td className='px-4 py-3 font-medium text-slate-800'>{subject.subjectName}</td>
                    <td className='px-4 py-3 text-slate-600'>Sem {subject.semester}</td>
                    <td className='px-4 py-3'>
                      <span className='rounded-md bg-indigo-50 px-2 py-0.5 text-xs font-semibold text-indigo-700'>{subject.branch}</span>
                    </td>
                    <td className='px-4 py-3 text-slate-600'>{subject.credits}</td>
                    <td className='px-4 py-3 text-slate-600'>{subject.teacher?.name || 'Unassigned'}</td>
                    <td className='px-4 py-3 text-right'>
                      {isAdmin ? (
                        <>
                          <button onClick={() => handleEdit(subject)} className='mr-2 rounded-lg bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-700 hover:bg-blue-100'>
                            Edit
                          </button>
                          <button onClick={() => handleDelete(subject._id)} className='rounded-lg bg-rose-50 px-3 py-1 text-xs font-semibold text-rose-700 hover:bg-rose-100'>
                            Delete
                          </button>
                        </>
                      ) : (
                        <span className='text-xs font-semibold uppercase tracking-wide text-slate-400'>Read only</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
