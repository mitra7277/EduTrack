import { useContext, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { AuthContext } from '../context/AuthContext.jsx';
import { getBranches, addBranch, updateBranch, deleteBranch } from '../services/api.js';

const emptyForm = { name: '', fullName: '', description: '' };

export default function BranchManagement() {
  const { user } = useContext(AuthContext);
  const navigate = useNavigate();
  const [branches, setBranches] = useState([]);
  const [loading, setLoading] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [editId, setEditId] = useState(null);
  const [formData, setFormData] = useState(emptyForm);

  useEffect(() => {
    if (user?.role !== 'admin') navigate('/dashboard');
    else fetchBranches();
  }, []);

  const fetchBranches = async () => {
    try {
      setLoading(true);
      const res = await getBranches({ all: 'true' });
      setBranches(res.data.branches || []);
    } catch {
      toast.error('Failed to load branches');
    } finally {
      setLoading(false);
    }
  };

  const resetForm = () => {
    setFormData(emptyForm);
    setEditId(null);
    setShowForm(false);
  };

  const handleEdit = (branch) => {
    setFormData({ name: branch.name, fullName: branch.fullName, description: branch.description || '' });
    setEditId(branch._id);
    setShowForm(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      if (editId) {
        await updateBranch(editId, { fullName: formData.fullName, description: formData.description });
        toast.success('Branch updated');
      } else {
        await addBranch(formData);
        toast.success('Branch added');
      }
      resetForm();
      fetchBranches();
    } catch (err) {
      toast.error(err?.message || 'Failed to save branch');
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this branch? Students and subjects using it will not be affected.')) return;
    try {
      await deleteBranch(id);
      toast.success('Branch deleted');
      fetchBranches();
    } catch {
      toast.error('Failed to delete branch');
    }
  };

  const handleToggleActive = async (branch) => {
    try {
      await updateBranch(branch._id, { isActive: !branch.isActive });
      toast.success(`Branch ${branch.isActive ? 'deactivated' : 'activated'}`);
      fetchBranches();
    } catch {
      toast.error('Failed to update branch status');
    }
  };

  return (
    <div className='min-h-screen bg-gradient-to-br from-slate-50 via-white to-indigo-50 p-6'>
      <div className='mx-auto max-w-5xl'>
        <div className='mb-6 flex items-center justify-between'>
          <div>
            <button
              onClick={() => navigate('/admin-dashboard')}
              className='mb-2 text-sm font-semibold text-slate-500 hover:text-slate-800'
            >
              ← Back to Dashboard
            </button>
            <h1 className='text-3xl font-extrabold text-slate-900'>Branch Management</h1>
            <p className='mt-1 text-sm text-slate-500'>Add, edit, or deactivate academic branches.</p>
          </div>
          <button
            onClick={() => { setShowForm((p) => !p); setEditId(null); setFormData(emptyForm); }}
            className='rounded-xl bg-indigo-600 px-5 py-2.5 font-semibold text-white hover:bg-indigo-700'
          >
            {showForm ? 'Cancel' : '+ Add Branch'}
          </button>
        </div>

        {showForm && (
          <form
            onSubmit={handleSubmit}
            className='mb-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm'
          >
            <h2 className='mb-4 text-lg font-bold text-slate-800'>{editId ? 'Edit Branch' : 'New Branch'}</h2>
            <div className='grid gap-4 md:grid-cols-3'>
              <div>
                <label className='mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-500'>
                  Short Name (e.g. CSE)
                </label>
                <input
                  name='name'
                  value={formData.name}
                  onChange={(e) => setFormData((p) => ({ ...p, name: e.target.value.toUpperCase() }))}
                  placeholder='CSE'
                  required
                  disabled={!!editId}
                  className='w-full rounded-lg border border-slate-300 px-3 py-2 text-sm disabled:bg-slate-100'
                />
              </div>
              <div>
                <label className='mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-500'>
                  Full Name
                </label>
                <input
                  name='fullName'
                  value={formData.fullName}
                  onChange={(e) => setFormData((p) => ({ ...p, fullName: e.target.value }))}
                  placeholder='Computer Science & Engineering'
                  required
                  className='w-full rounded-lg border border-slate-300 px-3 py-2 text-sm'
                />
              </div>
              <div>
                <label className='mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-500'>
                  Description
                </label>
                <input
                  name='description'
                  value={formData.description}
                  onChange={(e) => setFormData((p) => ({ ...p, description: e.target.value }))}
                  placeholder='Brief description...'
                  className='w-full rounded-lg border border-slate-300 px-3 py-2 text-sm'
                />
              </div>
            </div>
            <div className='mt-4 flex gap-3'>
              <button type='submit' className='rounded-lg bg-emerald-600 px-5 py-2 font-semibold text-white hover:bg-emerald-700'>
                {editId ? 'Update Branch' : 'Save Branch'}
              </button>
              <button type='button' onClick={resetForm} className='rounded-lg border border-slate-300 px-5 py-2 font-semibold text-slate-600 hover:bg-slate-50'>
                Cancel
              </button>
            </div>
          </form>
        )}

        {loading ? (
          <p className='py-12 text-center text-slate-500'>Loading branches...</p>
        ) : (
          <div className='grid gap-4 sm:grid-cols-2 lg:grid-cols-3'>
            {branches.map((branch) => (
              <div
                key={branch._id}
                className={`rounded-2xl border p-5 shadow-sm transition ${
                  branch.isActive ? 'border-slate-200 bg-white' : 'border-slate-200 bg-slate-50 opacity-60'
                }`}
              >
                <div className='mb-2 flex items-start justify-between'>
                  <div>
                    <span className='inline-block rounded-lg bg-indigo-100 px-3 py-1 text-sm font-bold text-indigo-700'>
                      {branch.name}
                    </span>
                    {!branch.isActive && (
                      <span className='ml-2 rounded-full bg-slate-200 px-2 py-0.5 text-xs text-slate-500'>Inactive</span>
                    )}
                  </div>
                </div>
                <p className='mt-2 font-semibold text-slate-800'>{branch.fullName}</p>
                {branch.description && (
                  <p className='mt-1 text-sm text-slate-500'>{branch.description}</p>
                )}
                <div className='mt-4 flex gap-2'>
                  <button
                    onClick={() => handleEdit(branch)}
                    className='rounded-lg bg-blue-50 px-3 py-1.5 text-xs font-semibold text-blue-700 hover:bg-blue-100'
                  >
                    Edit
                  </button>
                  <button
                    onClick={() => handleToggleActive(branch)}
                    className='rounded-lg bg-amber-50 px-3 py-1.5 text-xs font-semibold text-amber-700 hover:bg-amber-100'
                  >
                    {branch.isActive ? 'Deactivate' : 'Activate'}
                  </button>
                  <button
                    onClick={() => handleDelete(branch._id)}
                    className='rounded-lg bg-rose-50 px-3 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-100'
                  >
                    Delete
                  </button>
                </div>
              </div>
            ))}
            {branches.length === 0 && (
              <div className='col-span-3 rounded-2xl border border-dashed border-slate-300 p-10 text-center text-slate-500'>
                No branches yet. Add your first branch above.
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
