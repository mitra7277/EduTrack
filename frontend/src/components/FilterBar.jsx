/**
 * Reusable FilterBar for Results, Attendance, and Students pages.
 * Supports: course (branch), department, semester, section, subject
 */
export default function FilterBar({ filters, onChange, onClear, subjects = [], branches = [], showSubject = false }) {
  const hasActive = Object.values(filters).some(Boolean);

  const select = (name, value, label, options) => (
    <div className='flex flex-col gap-1'>
      <label className='text-xs font-semibold text-slate-500 uppercase tracking-wide'>{label}</label>
      <select
        name={name}
        value={value}
        onChange={onChange}
        className='rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-blue-500 focus:outline-none'
      >
        <option value=''>All</option>
        {options.map((o) => (
          <option key={o.value} value={o.value}>{o.label}</option>
        ))}
      </select>
    </div>
  );

  const branchOptions = branches.map((b) => ({ value: b.name ?? b, label: b.fullName ? `${b.name} — ${b.fullName}` : (b.name ?? b) }));
  const semesterOptions = [1,2,3,4,5,6,7,8].map((s) => ({ value: String(s), label: `Semester ${s}` }));
  const sectionOptions = ['A','B','C','D','E'].map((s) => ({ value: s, label: `Section ${s}` }));
  const subjectOptions = subjects.map((s) => ({ value: s._id, label: `${s.subjectCode} — ${s.subjectName}` }));

  return (
    <div className='mb-6 rounded-2xl border border-slate-200 bg-slate-50 p-4 shadow-sm'>
      <div className='grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5 xl:grid-cols-6'>
        {select('branch', filters.branch || '', 'Department / Branch', branchOptions)}
        {select('semester', filters.semester || '', 'Semester', semesterOptions)}
        {select('section', filters.section || '', 'Section', sectionOptions)}
        {showSubject && select('subject', filters.subject || '', 'Subject', subjectOptions)}
        <div className='flex items-end'>
          <button
            onClick={onClear}
            disabled={!hasActive}
            className='w-full rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-600 transition hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-40'
          >
            Clear Filters
          </button>
        </div>
      </div>
    </div>
  );
}
