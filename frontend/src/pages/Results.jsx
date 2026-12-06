import { useContext, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import SelectField from '../components/SelectField.jsx';
import ResultForm from '../components/ResultForm.jsx';
import { getResults, addResult, deleteResult, updateResult, getStudents, getSubjects, addSubject } from '../services/api.js';
import { AuthContext } from '../context/AuthContext.jsx';
import { useBranches } from '../hooks/useBranches.js';
import FilterBar from '../components/FilterBar.jsx';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import * as XLSX from 'xlsx';
import toast from 'react-hot-toast';

export default function Results() {
  const [results, setResults] = useState([]);
  const [students, setStudents] = useState([]);
  const [subjects, setSubjects] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [editId, setEditId] = useState(null);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [filters, setFilters] = useState({ student: '', subject: '', semester: '', branch: '', section: '' });
  const [searchQuery, setSearchQuery] = useState('');
  const [formData, setFormData] = useState({
    studentId: '',
    subjectId: '',
    semester: '1',
    sessionalMarks: '',
    putMarks: '',
    finalMarks: '',
  });
  const navigate = useNavigate();
  const { user } = useContext(AuthContext);
  const { branches } = useBranches();
  const canEdit = user?.role === 'admin' || user?.role === 'teacher';
  const [studentFilterInput, setStudentFilterInput] = useState('');
  const [subjectFilterInput, setSubjectFilterInput] = useState('');
  const [studentFormInput, setStudentFormInput] = useState('');
  const [subjectFormInput, setSubjectFormInput] = useState('');
  const [debouncedStudentFilterInput, setDebouncedStudentFilterInput] = useState('');
  const [debouncedSubjectFilterInput, setDebouncedSubjectFilterInput] = useState('');
  const [debouncedStudentFormInput, setDebouncedStudentFormInput] = useState('');
  const [debouncedSubjectFormInput, setDebouncedSubjectFormInput] = useState('');

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedStudentFilterInput(studentFilterInput), 300);
    return () => clearTimeout(timer);
  }, [studentFilterInput]);

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSubjectFilterInput(subjectFilterInput), 300);
    return () => clearTimeout(timer);
  }, [subjectFilterInput]);

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedStudentFormInput(studentFormInput), 300);
    return () => clearTimeout(timer);
  }, [studentFormInput]);

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSubjectFormInput(subjectFormInput), 300);
    return () => clearTimeout(timer);
  }, [subjectFormInput]);

  useEffect(() => {
    fetchData();
    // eslint-disable-next-line
  }, [filters]);

  // Calculate statistics
  const stats = useMemo(() => {
    const total = results.length;
    const passed = results.filter(r => r.grade && r.grade !== 'Fail').length;
    const failed = total - passed;
    const passPercentage = total > 0 ? ((passed / total) * 100).toFixed(1) : 0;
    return { total, passed, failed, passPercentage };
  }, [results]);

  // Filter results by search query
  const filteredResults = useMemo(() => {
    if (!searchQuery.trim()) return results;
    const query = searchQuery.toLowerCase();
    return results.filter(r => 
      r.student?.name?.toLowerCase().includes(query) ||
      r.student?.rollNumber?.toLowerCase().includes(query) ||
      r.subject?.subjectCode?.toLowerCase().includes(query) ||
      r.subject?.subjectName?.toLowerCase().includes(query)
    );
  }, [results, searchQuery]);

  const fetchData = async () => {
    try {
      setLoading(true);
      setErrorMsg('');
      setSuccessMsg('');
      const [resultsRes, studentsRes, subjectsRes] = await Promise.all([
        getResults(filters),
        getStudents(),
        getSubjects(),
      ]);
      setResults(resultsRes?.data?.results || resultsRes?.data || []);
      setStudents(studentsRes?.data?.students || studentsRes?.data || []);
      setSubjects(subjectsRes?.data?.subjects || subjectsRes?.data || []);
    } catch (error) {
      toast.error(error?.response?.data?.message || error?.message || 'Failed to load data');
      setResults([]);
      setStudents([]);
      setSubjects([]);
    } finally {
      setLoading(false);
    }
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData({ ...formData, [name]: value });
  };

  const handleStudentFilterChange = (selected) => {
    setFilters((prev) => ({ ...prev, student: selected?.value || '' }));
  };

  const handleSubjectFilterChange = (selected) => {
    setFilters((prev) => ({ ...prev, subject: selected?.value || '' }));
  };

  const handleStudentFormChange = (selected) => {
    setFormData((prev) => ({
      ...prev,
      studentId: selected?.value || '',
      semester:
        selected?.data?.semester && (!prev.semester || prev.semester === '1')
          ? String(selected.data.semester)
          : prev.semester,
    }));
    setStudentFormInput('');
  };

  const handleSubjectFormChange = (selected) => {
    setFormData((prev) => ({ ...prev, subjectId: selected?.value || '' }));
    setSubjectFormInput('');
  };

  const handleStudentFormInputChange = (value, actionMeta) => {
    if (actionMeta.action === 'input-change') setStudentFormInput(value);
    if (actionMeta.action === 'set-value' || actionMeta.action === 'clear') setStudentFormInput('');
    return value;
  };

  const handleSubjectFormInputChange = (value, actionMeta) => {
    if (actionMeta.action === 'input-change') setSubjectFormInput(value);
    if (actionMeta.action === 'set-value' || actionMeta.action === 'clear') setSubjectFormInput('');
    return value;
  };

  const filterOptions = (options, search) => {
    if (!search) return options;
    return options.filter((option) => option.label.toLowerCase().includes(search.trim().toLowerCase()));
  };

  const studentOptions = students.map((student) => ({
    value: student._id,
    label: `${student.name} (${student.rollNumber})`,
    data: { semester: student.semester },
  }));

  const subjectOptions = subjects.map((subject) => ({
    value: subject._id,
    label: `${subject.subjectCode} - ${subject.subjectName}`,
  }));

  const filteredStudentFilterOptions = useMemo(
    () => filterOptions(studentOptions, debouncedStudentFilterInput),
    [studentOptions, debouncedStudentFilterInput]
  );
  const filteredSubjectFilterOptions = useMemo(
    () => filterOptions(subjectOptions, debouncedSubjectFilterInput),
    [subjectOptions, debouncedSubjectFilterInput]
  );

  const filteredStudentFormOptions = useMemo(
    () => filterOptions(studentOptions, debouncedStudentFormInput),
    [studentOptions, debouncedStudentFormInput]
  );

  const filteredSubjectFormOptions = useMemo(
    () => filterOptions(subjectOptions, debouncedSubjectFormInput),
    [subjectOptions, debouncedSubjectFormInput]
  );

  const selectStyles = {
    control: (base, state) => ({
      ...base,
      minHeight: '44px',
      borderRadius: '0.75rem',
      borderColor: state.isFocused ? '#2563eb' : '#d1d5db',
      boxShadow: 'none',
      '&:hover': { borderColor: '#2563eb' },
    }),
    menu: (base) => ({ ...base, zIndex: 999 }),
  };

  const findOptionByValue = (options, value) => options.find((option) => option.value === value) || null;

  const getTeacherId = () => {
    const savedTeacher = JSON.parse(localStorage.getItem('teacher') || 'null');
    return user?._id || user?.id || savedTeacher?._id || savedTeacher?.id || '';
  };

  const generateSubjectCode = (name) => {
    const initials = (name.match(/\b\w/g) || []).join('').toUpperCase();
    return initials.slice(0, 6) || name.slice(0, 6).toUpperCase();
  };

  const BRANCH_LIST = ['CSE', 'IT', 'ECE', 'ME', 'CE', 'EE'];

  const handleCreateSubject = async (inputValue) => {
    const trimmed = inputValue.trim();
    if (!trimmed) return;

    const teacherId = getTeacherId();
    if (!teacherId) {
      alert('Unable to create a new subject because teacher identity is missing.');
      return;
    }

    const defaultCode = generateSubjectCode(trimmed);
    const subjectCodePrompt = window.prompt('Enter the new subject code', defaultCode);
    if (!subjectCodePrompt) {
      return;
    }

    const subjectCode = subjectCodePrompt.trim().toUpperCase();
    if (!subjectCode) {
      alert('Subject code is required to create a new subject.');
      return;
    }

    const defaultBranch = formData.branch || 'CSE';
    const branchPrompt = window.prompt(
      `Enter the subject branch (${BRANCH_LIST.join(', ')})`,
      defaultBranch
    );
    if (!branchPrompt) {
      return;
    }

    const branch = branchPrompt.trim().toUpperCase();
    if (!BRANCH_LIST.includes(branch)) {
      alert(`Branch must be one of: ${BRANCH_LIST.join(', ')}`);
      return;
    }

    try {
      const subjectPayload = {
        subjectCode,
        subjectName: trimmed,
        semester: formData.semester || '1',
        branch,
        credits: 3,
        teacher: teacherId,
      };
      const response = await addSubject(subjectPayload);
      const newSubject = response.data.subject;
      setSubjects((prev) => [newSubject, ...prev]);
      setFormData((prev) => ({ ...prev, subjectId: newSubject._id }));
      setSubjectFormInput('');
    } catch (error) {
      alert(error.response?.data?.message || 'Unable to create subject');
    }
  };

  const validateForm = () => {
    const errors = {};

    if (!formData.studentId) errors.studentId = 'Student selection is required.';
    if (!formData.subjectId) errors.subjectId = 'Subject selection is required.';

    const sessional = Number(formData.sessionalMarks);
    if (formData.sessionalMarks === '') {
      errors.sessionalMarks = 'Sessional marks are required.';
    } else if (Number.isNaN(sessional) || sessional < 0 || sessional > 20) {
      errors.sessionalMarks = 'Sessional marks must be between 0 and 20.';
    }

    const put = Number(formData.putMarks);
    if (formData.putMarks === '') {
      errors.putMarks = 'PUT marks are required.';
    } else if (Number.isNaN(put) || put < 0 || put > 30) {
      errors.putMarks = 'PUT marks must be between 0 and 30.';
    }

    const finalMark = Number(formData.finalMarks);
    if (formData.finalMarks === '') {
      errors.finalMarks = 'Final marks are required.';
    } else if (Number.isNaN(finalMark) || finalMark < 0 || finalMark > 50) {
      errors.finalMarks = 'Final marks must be between 0 and 50.';
    }

    return errors;
  };

  const formErrors = useMemo(() => validateForm(), [formData]);
  const isFormValid = Object.keys(formErrors).length === 0;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!isFormValid) return;
    setErrorMsg('');
    setSuccessMsg('');
    try {
      const payload = {
        student: formData.studentId,
        subject: formData.subjectId,
        semester: formData.semester,
        examType: 'Final',
        sessionalMarks: Number(formData.sessionalMarks),
        putMarks: Number(formData.putMarks),
        finalMarks: Number(formData.finalMarks),
      };
      if (editId) {
        await updateResult(editId, payload);
        toast.success('Result updated successfully');
      } else {
        await addResult(payload);
        toast.success('Result added successfully');
      }
      setFormData({
        studentId: '',
        subjectId: '',
        semester: '1',
        sessionalMarks: '',
        putMarks: '',
        finalMarks: '',
      });
      setEditId(null);
      setShowForm(false);
      fetchData();
    } catch (error) {
      toast.error(error?.response?.data?.message || 'Error saving result');
    }
  };

  const handleDelete = async (id) => {
    if (window.confirm('Are you sure?')) {
      setErrorMsg('');
      setSuccessMsg('');
      try {
        await deleteResult(id);
        toast.success('Result deleted successfully');
        fetchData();
      } catch (error) {
        toast.error(error?.response?.data?.message || 'Error deleting result');
      }
    }
  };

  const handleEdit = (result) => {
    setFormData({
      studentId: result.student?._id || '',
      subjectId: result.subject?._id || '',
      semester: result.semester || '1',
      sessionalMarks: result.sessionalMarks ?? '',
      putMarks: result.putMarks ?? '',
      finalMarks: result.finalMarks ?? '',
    });
    setEditId(result._id);
    setShowForm(true);
  };

  const [inlineMarks, setInlineMarks] = useState({});
  const [page, setPage] = useState(1);
  const PAGE_SIZE = 20;

  const calcGrade = (total) => {
    if (total >= 75) return 'A';
    if (total >= 60) return 'B';
    if (total >= 50) return 'C';
    if (total >= 40) return 'D';
    return 'F';
  };

  const getInlineRow = (result) =>
    inlineMarks[result._id] ?? {
      sessional: result.sessionalMarks ?? '',
      put: result.putMarks ?? result.internalMarks ?? '',
      final: result.finalMarks ?? result.externalMarks ?? '',
    };

  const handleInlineChange = (resultId, field, value, result) => {
    const raw = value === '' ? '' : Math.max(0, Math.min(100, Number(value)));
    setInlineMarks((prev) => ({
      ...prev,
      [resultId]: { ...getInlineRow(result), ...(prev[resultId] || {}), [field]: raw },
    }));
  };

  const calcInline = (row) => {
    if (row.sessional === '' || row.put === '' || row.final === '') return { total: '—', grade: '—' };
    const total = Number(row.sessional) + Number(row.put) + Number(row.final);
    return { total, grade: calcGrade(total) };
  };

  const handleSaveMarks = async (result) => {
    const row = getInlineRow(result);
    try {
      const payload = {
        student: result.student?._id,
        subject: result.subject?._id,
        semester: result.semester,
        examType: result.examType || 'Final',
        ...(row.sessional !== '' && { sessionalMarks: Number(row.sessional) }),
        ...(row.put !== '' && { putMarks: Number(row.put) }),
        ...(row.final !== '' && { finalMarks: Number(row.final) }),
      };
      await updateResult(result._id, payload);
      toast.success('Marks saved successfully');
      setInlineMarks((prev) => { const n = { ...prev }; delete n[result._id]; return n; });
      fetchData();
    } catch (err) {
      toast.error(err?.message || err?.response?.data?.message || 'Failed to save marks');
    }
  };

  // Reset page when filters/search change
  useEffect(() => { setPage(1); }, [filters, searchQuery]);

  const totalPages = Math.ceil(filteredResults.length / PAGE_SIZE);
  const paginatedResults = filteredResults.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  const clearFilters = () => {
    setFilters({ student: '', subject: '', semester: '', branch: '', section: '' });
    setSearchQuery('');
  };

  const exportResultsToPdf = () => {
    try {
      const doc = new jsPDF({ orientation: 'landscape' });
      doc.setFontSize(16);
      doc.text('EduTrack Results Export', 14, 16);

      const headers = ['Student', 'Roll Number', 'Subject', 'Semester', 'Sessional', 'PUT', 'Final', 'Total', 'Grade'];
      const rows = filteredResults.map((result) => [
        result.student?.name || 'N/A',
        result.student?.rollNumber || 'N/A',
        result.subject?.subjectCode || 'N/A',
        result.semester || 'N/A',
        result.sessionalMarks ?? 'N/A',
        result.putMarks ?? 'N/A',
        result.finalMarks ?? 'N/A',
        result.totalMarks ?? 'N/A',
        result.grade || 'N/A',
      ]);

      autoTable(doc, {
        startY: 24,
        head: [headers],
        body: rows,
        styles: { fontSize: 9, cellPadding: 3 },
        headStyles: { fillColor: [37, 99, 235], textColor: [255, 255, 255] },
        alternateRowStyles: { fillColor: [245, 245, 245] },
        columnStyles: { 0: { cellWidth: 40 }, 2: { cellWidth: 40 } },
      });

      doc.save(`EduTrack_Results_${new Date().toISOString().slice(0, 10)}.pdf`);
      toast.success('PDF exported successfully');
    } catch (err) {
      console.error('PDF export error:', err);
      toast.error('Failed to export PDF');
    }
  };

  const exportResultsToExcel = () => {
    try {
      const exportData = filteredResults.map((result) => ({
        Student: result.student?.name || 'N/A',
        'Roll Number': result.student?.rollNumber || 'N/A',
        Subject: result.subject?.subjectCode || 'N/A',
        'Subject Name': result.subject?.subjectName || 'N/A',
        Semester: result.semester || 'N/A',
        Sessional: result.sessionalMarks ?? 'N/A',
        PUT: result.putMarks ?? 'N/A',
        Final: result.finalMarks ?? 'N/A',
        Total: result.totalMarks ?? 'N/A',
        Grade: result.grade || 'N/A',
        Status: result.grade !== 'F' ? 'Pass' : 'Fail',
      }));

      const worksheet = XLSX.utils.json_to_sheet(exportData);
      const workbook = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(workbook, worksheet, 'Results');
      XLSX.writeFile(workbook, `EduTrack_Results_${new Date().toISOString().slice(0, 10)}.xlsx`);
      toast.success('Excel exported successfully');
    } catch (err) {
      console.error('Excel export error:', err);
      toast.error('Failed to export Excel');
    }
  };

  // Modern UI/UX, loading, empty state, color indicators, transitions
  return (
    <div className='min-h-screen bg-gradient-to-br from-blue-50 via-emerald-50 to-white p-4 md:p-8'>
      <div className='max-w-6xl mx-auto'>
        <button
          onClick={() => navigate('/dashboard')}
          className='mb-6 px-5 py-2 rounded-xl bg-gradient-to-r from-gray-500 to-gray-700 text-white font-semibold shadow hover:from-gray-600 hover:to-gray-800 transition'
        >
          ← Back
        </button>

        <div className='bg-white rounded-3xl shadow-xl p-6 md:p-10 border border-slate-100'>
          <h1 className='text-3xl md:text-4xl font-extrabold mb-8 text-gray-800 tracking-tight'>Results Management</h1>

          {/* Error/Success banners */}
          {errorMsg && (
            <div className='mb-6 rounded-xl border border-rose-200 bg-rose-50 px-6 py-4 text-rose-700 font-semibold flex items-center gap-2'>
              <span>⚠️</span> {errorMsg}
            </div>
          )}
          {successMsg && (
            <div className='mb-6 rounded-xl border border-emerald-200 bg-emerald-50 px-6 py-4 text-emerald-700 font-semibold flex items-center gap-2'>
              <span>✅</span> {successMsg}
            </div>
          )}

          {/* Filters */}
          <FilterBar
            filters={filters}
            onChange={(e) => setFilters((prev) => ({ ...prev, [e.target.name]: e.target.value }))}
            onClear={clearFilters}
            branches={branches}
            subjects={subjects}
            showSubject
          />

          {/* Student / action row */}
          <div className='mb-8 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4'>
            <div>
              <SelectField
                inputValue={studentFilterInput}
                onInputChange={(value, actionMeta) => {
                  if (actionMeta.action === 'input-change') setStudentFilterInput(value);
                  if (actionMeta.action === 'set-value' || actionMeta.action === 'clear') setStudentFilterInput('');
                  return value;
                }}
                options={filteredStudentFilterOptions}
                value={findOptionByValue(studentOptions, filters.student)}
                onChange={handleStudentFilterChange}
                isLoading={loading}
                placeholder='Filter student...'
                noOptionsMessage={() => (loading ? 'Loading students...' : 'No options found')}
                styles={selectStyles}
                ariaLabel='Filter student'
              />
            </div>

            {canEdit && (
              <button
                onClick={() => {
                  setShowForm(!showForm);
                  setEditId(null);
                  setFormData({ studentId: '', subjectId: '', semester: '1', sessionalMarks: '', putMarks: '', finalMarks: '' });
                }}
                className='bg-gradient-to-r from-blue-600 via-indigo-500 to-emerald-500 hover:from-blue-700 hover:via-indigo-600 hover:to-emerald-600 text-white font-bold py-2 px-4 rounded-xl shadow transition w-full'
              >
                {showForm ? 'Cancel' : 'Add Result'}
              </button>
            )}

            <button
              onClick={exportResultsToPdf}
              disabled={results.length === 0}
              className={'bg-gradient-to-r from-slate-900 to-slate-700 disabled:from-gray-300 disabled:to-gray-300 disabled:text-gray-400 hover:from-slate-800 hover:to-slate-900 text-white font-bold py-2 px-4 rounded-xl shadow transition w-full'}
            >
              Download PDF
            </button>

            <button
              onClick={exportResultsToExcel}
              disabled={results.length === 0}
              className={'bg-gradient-to-r from-emerald-600 to-blue-500 disabled:from-emerald-200 disabled:to-blue-200 disabled:text-gray-400 hover:from-emerald-700 hover:to-blue-700 text-white font-bold py-2 px-4 rounded-xl shadow transition w-full'}
            >
              Download Excel
            </button>
          </div>

          {/* Form */}
          {showForm && canEdit && (
            <ResultForm
              studentFormInput={studentFormInput}
              subjectFormInput={subjectFormInput}
              onStudentFormInputChange={handleStudentFormInputChange}
              onSubjectFormInputChange={handleSubjectFormInputChange}
              filteredStudentFormOptions={filteredStudentFormOptions}
              filteredSubjectFormOptions={filteredSubjectFormOptions}
              studentOptions={studentOptions}
              subjectOptions={subjectOptions}
              formData={formData}
              formErrors={formErrors}
              selectStyles={selectStyles}
              handleStudentFormChange={handleStudentFormChange}
              handleSubjectFormChange={handleSubjectFormChange}
              handleCreateSubject={handleCreateSubject}
              handleChange={handleChange}
              handleSubmit={handleSubmit}
              isFormValid={isFormValid}
              loading={loading}
              editId={editId}
            />
          )}

          {/* Table or Empty State */}
          <div className='overflow-x-auto mt-8'>
            {loading ? (
              <div className='flex flex-col items-center py-12'>
                <div className='animate-spin rounded-full h-10 w-10 border-b-2 border-blue-600 mb-4'></div>
                <p className='text-lg text-gray-500'>Loading...</p>
              </div>
            ) : results.length === 0 ? (
              <div className='flex flex-col items-center py-16'>
                <svg width='64' height='64' fill='none' viewBox='0 0 64 64' className='mb-4'>
                  <rect width='64' height='64' rx='16' fill='#e0e7ff'/>
                  <path d='M20 32h24M32 20v24' stroke='#6366f1' strokeWidth='3' strokeLinecap='round'/>
                </svg>
                <p className='text-xl font-semibold text-gray-400'>No results found</p>
                <p className='text-gray-400 mt-2'>Try adjusting your filters or add a new result.</p>
                {canEdit && (
                  <button
                    className='mt-6 px-6 py-2 rounded-xl bg-gradient-to-r from-blue-600 via-indigo-500 to-emerald-500 text-white font-bold shadow hover:from-blue-700 hover:via-indigo-600 hover:to-emerald-600 transition'
                    onClick={() => setShowForm(true)}
                  >
                    Add New Result
                  </button>
                )}
              </div>
            ) : (
              <div className='rounded-2xl shadow border border-slate-100 overflow-hidden bg-white'>
                <table className='w-full text-sm md:text-base'>
                  <thead className='bg-gradient-to-r from-blue-100 via-emerald-100 to-white'>
                    <tr>
                      <th className='px-4 py-3 text-left'>Student</th>
                      <th className='px-4 py-3 text-left'>Subject</th>
                      <th className='px-4 py-3 text-center'>Sessional</th>
                      <th className='px-4 py-3 text-center'>PUT</th>
                      <th className='px-4 py-3 text-center'>Final</th>
                      <th className='px-4 py-3 text-center'>Total</th>
                      <th className='px-4 py-3 text-center'>Grade</th>
                      <th className='px-4 py-3 text-center'>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {paginatedResults.map((result) => {
                      const row = getInlineRow(result);
                      const { total, grade } = calcInline(row);
                      const isDirty =
                        String(row.sessional) !== String(result.sessionalMarks ?? '') ||
                        String(row.put) !== String(result.putMarks ?? result.internalMarks ?? '') ||
                        String(row.final) !== String(result.finalMarks ?? result.externalMarks ?? '');
                      const gradeColor =
                        grade === 'A' ? 'text-emerald-600' :
                        grade === 'B' ? 'text-blue-600' :
                        grade === 'C' ? 'text-yellow-600' :
                        grade === 'D' ? 'text-orange-500' :
                        grade === 'F' ? 'text-rose-600' : 'text-gray-400';
                      return (
                        <tr key={result._id} className={`border-b transition ${isDirty ? 'bg-yellow-50' : 'hover:bg-blue-50/30'}`}>
                          <td className='px-4 py-3 font-medium'>{result.student?.name}<div className='text-xs text-gray-400'>{result.student?.rollNumber}</div></td>
                          <td className='px-4 py-3'>{result.subject?.subjectCode}<div className='text-xs text-gray-400'>Sem {result.semester}</div></td>
                          {canEdit ? (
                            <>
                              <td className='px-2 py-2 text-center'>
                                <input
                                  type='number' min='0' max='20'
                                  value={row.sessional}
                                  onChange={(e) => handleInlineChange(result._id, 'sessional', e.target.value, result)}
                                  placeholder='0–20'
                                  className='w-20 text-center border border-gray-300 rounded-lg px-2 py-1 text-sm focus:outline-none focus:border-blue-500'
                                />
                              </td>
                              <td className='px-2 py-2 text-center'>
                                <input
                                  type='number' min='0' max='30'
                                  value={row.put}
                                  onChange={(e) => handleInlineChange(result._id, 'put', e.target.value, result)}
                                  placeholder='0–30'
                                  className='w-20 text-center border border-gray-300 rounded-lg px-2 py-1 text-sm focus:outline-none focus:border-blue-500'
                                />
                              </td>
                              <td className='px-2 py-2 text-center'>
                                <input
                                  type='number' min='0' max='50'
                                  value={row.final}
                                  onChange={(e) => handleInlineChange(result._id, 'final', e.target.value, result)}
                                  placeholder='0–50'
                                  className='w-20 text-center border border-gray-300 rounded-lg px-2 py-1 text-sm focus:outline-none focus:border-blue-500'
                                />
                              </td>
                            </>
                          ) : (
                            <>
                              <td className='px-4 py-3 text-center'>{result.sessionalMarks ?? '—'}</td>
                              <td className='px-4 py-3 text-center'>{result.putMarks ?? result.internalMarks ?? '—'}</td>
                              <td className='px-4 py-3 text-center'>{result.finalMarks ?? result.externalMarks ?? '—'}</td>
                            </>
                          )}
                          <td className='px-4 py-3 text-center font-bold text-gray-700'>{total}</td>
                          <td className={`px-4 py-3 text-center font-bold ${gradeColor}`}>{grade}</td>
                          <td className='px-3 py-2 text-center'>
                            {canEdit ? (
                              <div className='flex flex-col gap-1 items-center'>
                                <button
                                  onClick={() => handleSaveMarks(result)}
                                  disabled={!isDirty}
                                  className='bg-emerald-500 hover:bg-emerald-600 disabled:bg-gray-200 disabled:text-gray-400 text-white px-3 py-1 rounded-lg text-xs font-bold shadow transition w-full'
                                >
                                  Save Marks
                                </button>
                                <div className='flex gap-1 w-full'>
                                  <button
                                    onClick={() => setInlineMarks((prev) => ({ ...prev, [result._id]: { sessional: 0, put: 0, final: 0 } }))}
                                    className='flex-1 bg-slate-100 hover:bg-slate-200 text-slate-600 px-2 py-1 rounded-lg text-xs font-semibold transition'
                                  >
                                    Fill 0
                                  </button>
                                  <button
                                    onClick={() => setInlineMarks((prev) => { const n = { ...prev }; delete n[result._id]; return n; })}
                                    className='flex-1 bg-slate-100 hover:bg-slate-200 text-slate-600 px-2 py-1 rounded-lg text-xs font-semibold transition'
                                  >
                                    Clear
                                  </button>
                                </div>
                                {user?.role === 'admin' && (
                                  <button
                                    onClick={() => handleDelete(result._id)}
                                    className='bg-rose-500 hover:bg-rose-600 text-white px-3 py-1 rounded-lg text-xs font-bold shadow transition w-full'
                                  >
                                    Delete
                                  </button>
                                )}
                              </div>
                            ) : (
                              <span className='text-xs text-slate-400'>—</span>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
