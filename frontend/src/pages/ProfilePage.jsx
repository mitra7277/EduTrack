import { useContext, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { AuthContext } from '../context/AuthContext.jsx';
import { updateAuthProfile, uploadProfilePic } from '../services/api.js';

function Avatar({ src, name, size = 'lg' }) {
  const initials = (name || '?')
    .split(' ')
    .map((w) => w[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();
  const dim = size === 'lg' ? 'h-28 w-28 text-3xl' : 'h-10 w-10 text-sm';
  if (src)
    return (
      <img
        src={src}
        alt={name}
        className={`${dim} rounded-full object-cover ring-4 ring-white shadow-lg`}
      />
    );
  return (
    <span
      className={`${dim} inline-flex items-center justify-center rounded-full bg-gradient-to-br from-blue-500 to-indigo-600 font-bold text-white ring-4 ring-white shadow-lg`}
    >
      {initials}
    </span>
  );
}

function Field({ label, value }) {
  return (
    <div className='rounded-xl border border-slate-100 bg-slate-50 px-5 py-4'>
      <p className='text-xs font-semibold uppercase tracking-wide text-slate-400'>{label}</p>
      <p className='mt-1 text-sm font-semibold text-slate-800'>{value || '—'}</p>
    </div>
  );
}

const ROLE_BADGE = {
  admin:   'bg-rose-100 text-rose-700',
  teacher: 'bg-blue-100 text-blue-700',
  student: 'bg-emerald-100 text-emerald-700',
};

export default function ProfilePage() {
  const navigate = useNavigate();
  const { user, updateUser } = useContext(AuthContext);
  const fileRef = useRef(null);

  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState({ name: user?.name || '', department: user?.department || '' });
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);

  // Profile completion %
  const fields = [user?.name, user?.email, user?.profilePic, user?.department || user?.semester];
  const filled = fields.filter(Boolean).length;
  const completion = Math.round((filled / fields.length) * 100);

  const handleSave = async () => {
    if (!form.name.trim()) { toast.error('Name is required'); return; }
    try {
      setSaving(true);
      const res = await updateAuthProfile(form);
      updateUser(res.data.user);
      toast.success('Profile updated');
      setEditing(false);
    } catch (err) {
      toast.error(err?.message || 'Failed to update profile');
    } finally {
      setSaving(false);
    }
  };

  const handlePhotoChange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const fd = new FormData();
    fd.append('profilePic', file);
    try {
      setUploading(true);
      const res = await uploadProfilePic(fd);
      updateUser({ profilePic: res.data.user.profilePic });
      toast.success('Profile picture updated');
    } catch (err) {
      toast.error(err?.message || 'Upload failed');
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  const dashboardPath =
    user?.role === 'admin'   ? '/admin-dashboard' :
    user?.role === 'teacher' ? '/teacher-dashboard' :
                               '/student-dashboard';

  return (
    <div className='min-h-screen bg-gradient-to-br from-slate-50 via-white to-blue-50'>
      {/* Header */}
      <header className='border-b border-slate-200 bg-white shadow-sm'>
        <div className='mx-auto flex max-w-3xl items-center justify-between px-6 py-4'>
          <button
            onClick={() => navigate(dashboardPath)}
            className='text-sm font-semibold text-slate-500 hover:text-slate-800 transition'
          >
            ← Back to Dashboard
          </button>
          <span className='text-sm font-bold text-slate-700'>My Profile</span>
        </div>
      </header>

      <main className='mx-auto max-w-3xl px-6 py-10 space-y-6'>

        {/* Profile Card */}
        <div className='rounded-2xl border border-slate-200 bg-white shadow-sm overflow-hidden'>
          {/* Cover */}
          <div className='h-24 bg-gradient-to-r from-blue-600 via-indigo-600 to-purple-600' />

          <div className='px-8 pb-8'>
            {/* Avatar + upload */}
            <div className='-mt-14 mb-4 flex items-end justify-between'>
              <div className='relative'>
                <Avatar src={user?.profilePic} name={user?.name} size='lg' />
                <button
                  onClick={() => fileRef.current?.click()}
                  disabled={uploading}
                  className='absolute bottom-0 right-0 flex h-8 w-8 items-center justify-center rounded-full bg-blue-600 text-white shadow-md hover:bg-blue-700 transition disabled:opacity-60'
                  title='Change photo'
                >
                  {uploading ? (
                    <span className='h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent' />
                  ) : (
                    <span className='text-xs'>📷</span>
                  )}
                </button>
                <input
                  ref={fileRef}
                  type='file'
                  accept='image/jpeg,image/png,image/webp'
                  className='hidden'
                  onChange={handlePhotoChange}
                />
              </div>

              {!editing ? (
                <button
                  onClick={() => setEditing(true)}
                  className='rounded-xl border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 transition'
                >
                  ✏️ Edit Profile
                </button>
              ) : (
                <div className='flex gap-2'>
                  <button
                    onClick={() => { setEditing(false); setForm({ name: user?.name || '', department: user?.department || '' }); }}
                    className='rounded-xl border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-50 transition'
                  >
                    Cancel
                  </button>
                  <button
                    onClick={handleSave}
                    disabled={saving}
                    className='rounded-xl bg-blue-600 px-4 py-2 text-sm font-bold text-white hover:bg-blue-700 transition disabled:opacity-60'
                  >
                    {saving ? 'Saving…' : 'Save'}
                  </button>
                </div>
              )}
            </div>

            {/* Name + role */}
            {editing ? (
              <div className='mb-4 space-y-3'>
                <div>
                  <label className='mb-1 block text-xs font-semibold text-slate-500'>Full Name</label>
                  <input
                    value={form.name}
                    onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
                    className='w-full rounded-xl border border-slate-300 px-4 py-2 text-sm focus:border-blue-500 focus:outline-none'
                  />
                </div>
                {user?.role === 'teacher' && (
                  <div>
                    <label className='mb-1 block text-xs font-semibold text-slate-500'>Department</label>
                    <input
                      value={form.department}
                      onChange={(e) => setForm((p) => ({ ...p, department: e.target.value }))}
                      className='w-full rounded-xl border border-slate-300 px-4 py-2 text-sm focus:border-blue-500 focus:outline-none'
                    />
                  </div>
                )}
              </div>
            ) : (
              <div className='mb-4'>
                <div className='flex items-center gap-3'>
                  <h1 className='text-2xl font-extrabold text-slate-900'>{user?.name}</h1>
                  <span className={`rounded-full px-3 py-0.5 text-xs font-bold capitalize ${ROLE_BADGE[user?.role] || 'bg-slate-100 text-slate-600'}`}>
                    {user?.role}
                  </span>
                </div>
                <p className='mt-1 text-sm text-slate-500'>{user?.email}</p>
              </div>
            )}

            {/* Profile completion bar */}
            <div className='mb-6'>
              <div className='mb-1 flex items-center justify-between text-xs font-semibold text-slate-500'>
                <span>Profile completion</span>
                <span>{completion}%</span>
              </div>
              <div className='h-2 w-full overflow-hidden rounded-full bg-slate-100'>
                <div
                  className={`h-2 rounded-full transition-all ${completion === 100 ? 'bg-emerald-500' : 'bg-blue-500'}`}
                  style={{ width: `${completion}%` }}
                />
              </div>
              {completion < 100 && (
                <p className='mt-1 text-xs text-slate-400'>
                  {!user?.profilePic && 'Add a profile photo · '}
                  {!user?.department && user?.role === 'teacher' && 'Add department · '}
                  to complete your profile.
                </p>
              )}
            </div>

            {/* Info grid */}
            <div className='grid grid-cols-1 gap-3 sm:grid-cols-2'>
              <Field label='Email'      value={user?.email} />
              <Field label='Role'       value={user?.role?.charAt(0).toUpperCase() + user?.role?.slice(1)} />
              {user?.role === 'teacher' && <Field label='Department' value={user?.department} />}
              {user?.role === 'student' && <Field label='Semester'   value={user?.semester ? `Semester ${user.semester}` : null} />}
              <Field
                label='Last Login'
                value={
                  user?.lastLogin
                    ? new Date(user.lastLogin).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })
                    : 'N/A'
                }
              />
              <Field label='Account Status' value='Active' />
            </div>
          </div>
        </div>

        {/* Photo upload hint */}
        <p className='text-center text-xs text-slate-400'>
          Accepted formats: JPG, PNG, WEBP · Max size: 2 MB
        </p>
      </main>
    </div>
  );
}
