import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import * as XLSX from 'xlsx';
import { getStudents, getSubjects, getAttendance, getStudentAttendance, saveAttendance } from '../services/api.js';
import { useBranches } from '../hooks/useBranches.js';
import FilterBar from '../components/FilterBar.jsx';

const FALLBACK_SECTIONS = ['A', 'B', 'C', 'D', 'E'];

const getErrorMessage = (error, fallbackMessage) =>
  error?.message || error?.response?.data?.message || fallbackMessage;

const formatDateValue = (value) => {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

export default function AttendanceManagement() {
  const { branches } = useBranches();
  const [students, setStudents] = useState([]);
  const [allStudents, setAllStudents] = useState([]);
  const [subjects, setSubjects] = useState([]);
  const [attendance, setAttendance] = useState({});
  const [selectedSubject, setSelectedSubject] = useState('');
  const [section, setSection] = useState('');
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split('T')[0]);
  const [loading, setLoading] = useState(true);
  const [loadingStudents, setLoadingStudents] = useState(false);
  const [view, setView] = useState('mark');
  const [savedAttendance, setSavedAttendance] = useState([]);
  const [submitting, setSubmitting] = useState(false);
  const [fetching, setFetching] = useState(false);
  const [viewFilters, setViewFilters] = useState({ branch: '', semester: '', section: '', subject: '' });

  const attendanceSummary = savedAttendance.reduce(
    (summary, record) => {
      summary.total += 1;
      if (record.status === 'present') summary.present += 1;
      if (record.status === 'absent') summary.absent += 1;
      if (record.status === 'leave') summary.leave += 1;
      return summary;
    },
    { total: 0, present: 0, absent: 0, leave: 0 }
  );

  const attendanceRate = attendanceSummary.total
    ? ((attendanceSummary.present / attendanceSummary.total) * 100).toFixed(1)
    : '0.0';

  const lowAttendanceWarnings = Object.values(
    savedAttendance.reduce((acc, record) => {
      const studentId = record.studentId?._id || record.student?._id || record.studentId || record.student;
      const studentName = record.studentId?.name || record.student?.name || 'Unknown Student';
      if (!studentId) return acc;
      if (!acc[studentId]) acc[studentId] = { studentId, name: studentName, total: 0, present: 0 };
      acc[studentId].total += 1;
      if (record.status === 'present') acc[studentId].present += 1;
      return acc;
    }, {})
  )
    .map((entry) => ({ ...entry, percentage: entry.total ? (entry.present / entry.total) * 100 : 0 }))
    .filter((entry) => entry.percentage < 75)
    .sort((a, b) => a.percentage - b.percentage);

  useEffect(() => {
    const fetchInitialData = async () => {
      try {
        setLoading(true);
        const [subjectsRes, studentsRes] = await Promise.allSettled([getSubjects(), getStudents()]);
        if (subjectsRes.status === 'fulfilled') setSubjects(subjectsRes.value.data.subjects || []);
        if (studentsRes.status === 'fulfilled') setAllStudents(studentsRes.value.data.students || []);
      } catch (error) {
        toast.error(getErrorMessage(error, 'Failed to load data'));
      } finally {
        setLoading(false);
      }
    };
    fetchInitialData();
  }, []);

  useEffect(() => {
    setSavedAttendance([]);
  }, [selectedSubject, section, selectedDate]);

  useEffect(() => {
    const fetchStudentsBySection = async () => {
      if (view !== 'mark' || !selectedSubject || !section || !selectedDate) {
        setStudents([]);
        setAttendance({});
        return;
      }
      try {
        setLoadingStudents(true);
        const response = await getStudents({ section });
        const filteredStudents = response.data.students || [];
        setStudents(filteredStudents);
        setAttendance((prev) => {
          const next = {};
          filteredStudents.forEach((student) => {
            next[student._id] = prev[student._id] || { status: 'present', remarks: '' };
          });
          return next;
        });
      } catch (error) {
        toast.error(getErrorMessage(error, 'Failed to load students'));
      } finally {
        setLoadingStudents(false);
      }
    };
    fetchStudentsBySection();
  }, [view, selectedSubject, section, selectedDate]);

  const handleStatusChange = (studentId, status) => {
    setAttendance((prev) => ({ ...prev, [studentId]: { ...prev[studentId], status } }));
  };

  const handleRemarksChange = (studentId, remarks) => {
    setAttendance((prev) => ({ ...prev, [studentId]: { ...prev[studentId], remarks } }));
  };

  const markAll = (status) => {
    setAttendance((prev) => {
      const next = { ...prev };
      students.forEach((s) => { next[s._id] = { ...next[s._id], status }; });
      return next;
    });
  };

  const loadAttendanceRecords = async (showErrorToast = true) => {
    try {
      setFetching(true);
      const params = {
        subject: viewFilters.subject || selectedSubject,
        section: viewFilters.section || section,
        date: selectedDate,
      };
      if (viewFilters.semester) params.semester = viewFilters.semester;
      if (viewFilters.branch) params.branch = viewFilters.branch;
      const response = await getAttendance(params);
      const records = response.data.records || [];
      setSavedAttendance(records);
      return records;
    } catch (error) {
      if (getErrorMessage(error, '').toLowerCase().includes('route not found')) {
        try {
          const studentsResponse = await getStudents({ section });
          const filteredStudents = studentsResponse.data.students || [];
          const responses = await Promise.all(
            filteredStudents.map(async (student) => {
              const res = await getStudentAttendance(student._id, { subjectId: selectedSubject });
              return (res.data.records || [])
                .filter((r) => formatDateValue(r.date) === selectedDate)
                .map((r) => ({
                  ...r,
                  student: r.student || student._id,
                  studentId: r.studentId || student,
                  rollNumber: r.rollNumber || student.rollNumber,
                }));
            })
          );
          const records = responses.flat();
          setSavedAttendance(records);
          return records;
        } catch (fallbackError) {
          if (showErrorToast) toast.error(getErrorMessage(fallbackError, 'Failed to load attendance records'));
          return [];
        }
      }
      if (showErrorToast) toast.error(getErrorMessage(error, 'Failed to load attendance records'));
      return [];
    } finally {
      setFetching(false);
    }
  };

  const handleSubmitAttendance = async () => {
    if (!selectedSubject || !section || !selectedDate) {
      toast.error('Please select subject, section, and date');
      return;
    }
    if (students.length === 0) {
      toast.error('No students found for the selected section');
      return;
    }
    try {
      setSubmitting(true);
      const records = students.map((student) => ({
        student: student._id,
        studentId: student._id,
        subject: selectedSubject,
        subjectId: selectedSubject,
        rollNumber: student.rollNumber,
        section,
        date: selectedDate,
        status: attendance[student._id]?.status || 'present',
        remarks: attendance[student._id]?.remarks || '',
      }));

      const response = await saveAttendance({ records });

      if (!response.data?.count) {
        toast.error('Attendance was not saved. Please try again.');
        return;
      }

      toast.success(response.data?.message || 'Attendance saved successfully');
      await loadAttendanceRecords(false);
      setView('view');
      setAttendance(() => {
        const next = {};
        students.forEach((s) => { next[s._id] = { status: 'present', remarks: '' }; });
        return next;
      });
    } catch (error) {
      toast.error(getErrorMessage(error, 'Failed to save attendance'));
    } finally {
      setSubmitting(false);
    }
  };

  const handleViewAttendance = async () => {
    if (!selectedSubject || !section || !selectedDate) {
      toast.error('Please select subject, section, and date');
      return;
    }
    await loadAttendanceRecords();
  };

  const exportAttendanceToPdf = () => {
    if (savedAttendance.length === 0) { toast.error('No attendance records to export'); return; }
    const doc = new jsPDF({ orientation: 'landscape' });
    doc.setFontSize(16);
    doc.text('EduTrack Attendance Report', 14, 16);
    doc.setFontSize(10);
    doc.text(`Date: ${selectedDate}   Section: ${section || 'N/A'}`, 14, 24);
    autoTable(doc, {
      startY: 30,
      head: [['Student Name', 'Roll Number', 'Date', 'Status', 'Remarks']],
      body: savedAttendance.map((r) => [
        r.studentId?.name || r.student?.name || 'N/A',
        r.rollNumber || r.studentId?.rollNumber || 'N/A',
        formatDateValue(r.date) || 'N/A',
        r.status || 'N/A',
        r.remarks || '-',
      ]),
    });
    doc.save(`EduTrack_Attendance_${selectedDate}.pdf`);
    toast.success('PDF exported successfully');
  };

  const exportAttendanceToExcel = () => {
    if (savedAttendance.length === 0) { toast.error('No attendance records to export'); return; }
    const worksheet = XLSX.utils.json_to_sheet(
      savedAttendance.map((r) => ({
        'Student Name': r.studentId?.name || r.student?.name || 'N/A',
        'Roll Number': r.rollNumber || r.studentId?.rollNumber || 'N/A',
        Date: formatDateValue(r.date) || 'N/A',
        Status: r.status || 'N/A',
        Remarks: r.remarks || '-',
      }))
    );
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, 'Attendance');
    XLSX.writeFile(workbook, `EduTrack_Attendance_${selectedDate}.xlsx`);
    toast.success('Excel exported successfully');
  };

  const sectionOptions = (() => {
    const fromStudents = [...new Set(allStudents.map((s) => s.section).filter(Boolean))].sort();
    return fromStudents.length > 0 ? fromStudents : FALLBACK_SECTIONS;
  })();

  if (loading) {
    return (
      <div className='flex min-h-screen items-center justify-center bg-gray-50'>
        <div className='flex flex-col items-center gap-3'>
          <div className='h-10 w-10 animate-spin rounded-full border-4 border-blue-600 border-t-transparent' />
          <p className='text-sm font-semibold text-gray-500'>Loading attendance data…</p>
        </div>
      </div>
    );
  }

  return (
    <div className='min-h-screen bg-gray-50'>
      <main className='max-w-7xl mx-auto p-6'>

        {/* Tab switcher */}
        <div className='flex gap-4 mb-6'>
          {['mark', 'view'].map((tab) => (
            <button
              key={tab}
              onClick={() => setView(tab)}
              className={`px-6 py-3 font-semibold rounded-lg transition ${
                view === tab ? 'bg-blue-600 text-white' : 'bg-white text-gray-700 hover:bg-gray-100'
              }`}
            >
              {tab === 'mark' ? 'Mark Attendance' : 'View Attendance'}
            </button>
          ))}
        </div>

        {/* Card */}
        <div className='bg-white rounded-lg shadow p-6'>
          <h2 className='text-2xl font-bold mb-6'>
            {view === 'mark' ? 'Mark Attendance' : 'View Attendance'}
          </h2>

          {/* Shared filters */}
          <div className='grid grid-cols-1 md:grid-cols-4 gap-4 mb-6'>
            <div>
              <label className='block text-gray-700 font-semibold mb-2'>Subject</label>
              <select
                value={selectedSubject}
                onChange={(e) => setSelectedSubject(e.target.value)}
                className='w-full border border-gray-300 rounded px-4 py-2'
              >
                <option value=''>Select a subject</option>
                {subjects.map((s) => (
                  <option key={s._id} value={s._id}>{s.subjectName} ({s.subjectCode})</option>
                ))}
              </select>
            </div>

            <div>
              <label className='block text-gray-700 font-semibold mb-2'>Section</label>
              <select
                value={section}
                onChange={(e) => setSection(e.target.value)}
                className='w-full border border-gray-300 rounded px-4 py-2'
              >
                <option value=''>Select a section</option>
                {sectionOptions.map((sec) => (
                  <option key={sec} value={sec}>Section {sec}</option>
                ))}
              </select>
            </div>

            <div>
              <label className='block text-gray-700 font-semibold mb-2'>Date</label>
              <input
                type='date'
                value={selectedDate}
                onChange={(e) => setSelectedDate(e.target.value)}
                className='w-full border border-gray-300 rounded px-4 py-2'
              />
            </div>

            {view === 'view' && (
              <div className='flex flex-wrap gap-3 items-end'>
                <button
                  onClick={handleViewAttendance}
                  className='bg-blue-600 hover:bg-blue-700 text-white px-6 py-2 rounded-lg font-semibold'
                >
                  {fetching ? 'Loading...' : 'View'}
                </button>
                <button
                  onClick={exportAttendanceToPdf}
                  className='bg-slate-800 hover:bg-slate-900 text-white px-4 py-2 rounded-lg font-semibold'
                >
                  PDF
                </button>
                <button
                  onClick={exportAttendanceToExcel}
                  className='bg-emerald-600 hover:bg-emerald-700 text-white px-4 py-2 rounded-lg font-semibold'
                >
                  Excel
                </button>
              </div>
            )}
          </div>

          {/* View mode analytics */}
          {view === 'view' && (
            <>
              <FilterBar
                filters={viewFilters}
                onChange={(e) => setViewFilters((prev) => ({ ...prev, [e.target.name]: e.target.value }))}
                onClear={() => setViewFilters({ branch: '', semester: '', section: '', subject: '' })}
                branches={branches}
                subjects={subjects}
                showSubject
              />
              <div className='grid grid-cols-2 md:grid-cols-4 gap-4 mb-6'>
                <div className='rounded-xl bg-blue-50 border border-blue-200 p-4'>
                  <p className='text-sm font-semibold text-blue-700'>Attendance %</p>
                  <p className='text-3xl font-bold text-blue-900 mt-2'>{attendanceRate}%</p>
                </div>
                <div className='rounded-xl bg-emerald-50 border border-emerald-200 p-4'>
                  <p className='text-sm font-semibold text-emerald-700'>Present</p>
                  <p className='text-3xl font-bold text-emerald-900 mt-2'>{attendanceSummary.present}</p>
                </div>
                <div className='rounded-xl bg-rose-50 border border-rose-200 p-4'>
                  <p className='text-sm font-semibold text-rose-700'>Absent</p>
                  <p className='text-3xl font-bold text-rose-900 mt-2'>{attendanceSummary.absent}</p>
                </div>
                <div className='rounded-xl bg-amber-50 border border-amber-200 p-4'>
                  <p className='text-sm font-semibold text-amber-700'>Low Attendance Alerts</p>
                  <p className='text-3xl font-bold text-amber-900 mt-2'>
                    {lowAttendanceWarnings.length > 0 ? lowAttendanceWarnings.length : '—'}
                  </p>
                </div>
              </div>
              {lowAttendanceWarnings.length > 0 && (
                <div className='mb-6 rounded-xl border border-amber-200 bg-amber-50 p-4'>
                  <p className='font-semibold text-amber-900 mb-2'>Low attendance warning (&lt;75%)</p>
                  <div className='flex flex-wrap gap-2'>
                    {lowAttendanceWarnings.slice(0, 5).map((student) => (
                      <span
                        key={student.studentId}
                        className='rounded-full bg-white px-3 py-1 text-sm font-medium text-amber-900 border border-amber-200'
                      >
                        {student.name} ({student.percentage.toFixed(1)}%)
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </>
          )}

          {/* Mark tab */}
          {view === 'mark' && (
            <>
              {!selectedSubject || !section || !selectedDate ? (
                <div className='flex flex-col items-center py-14 text-center'>
                  <span className='text-4xl opacity-30'>🎯</span>
                  <p className='mt-3 font-semibold text-slate-500'>Select subject, section, and date</p>
                  <p className='mt-1 text-sm text-slate-400'>All three fields are required to load students.</p>
                </div>
              ) : loadingStudents ? (
                <div className='flex flex-col items-center py-14'>
                  <div className='h-8 w-8 animate-spin rounded-full border-4 border-blue-600 border-t-transparent' />
                  <p className='mt-3 text-sm text-gray-500'>Loading students…</p>
                </div>
              ) : students.length === 0 ? (
                <div className='flex flex-col items-center py-14 text-center'>
                  <span className='text-4xl opacity-30'>👤</span>
                  <p className='mt-3 font-semibold text-slate-500'>No students in Section {section}</p>
                  <p className='mt-1 text-sm text-slate-400'>Try a different section or add students first.</p>
                </div>
              ) : (
                <>
                  <div className='mb-3 flex gap-3'>
                    <button
                      type='button'
                      onClick={() => markAll('present')}
                      className='bg-emerald-600 hover:bg-emerald-700 text-white px-4 py-1.5 rounded-lg text-sm font-semibold'
                    >
                      Mark All Present
                    </button>
                    <button
                      type='button'
                      onClick={() => markAll('absent')}
                      className='bg-rose-500 hover:bg-rose-600 text-white px-4 py-1.5 rounded-lg text-sm font-semibold'
                    >
                      Mark All Absent
                    </button>
                  </div>

                  <div className='overflow-x-auto'>
                    <table className='w-full border'>
                      <thead className='bg-gray-200'>
                        <tr>
                          <th className='px-4 py-2 text-left border'>Roll Number</th>
                          <th className='px-4 py-2 text-left border'>Student Name</th>
                          <th className='px-4 py-2 text-left border'>Date</th>
                          <th className='px-4 py-2 text-center border'>Status</th>
                          <th className='px-4 py-2 text-left border'>Remarks</th>
                        </tr>
                      </thead>
                      <tbody>
                        {students.map((student) => (
                          <tr key={student._id} className='border-b hover:bg-gray-50'>
                            <td className='px-4 py-2 border'>{student.rollNumber}</td>
                            <td className='px-4 py-2 border'>{student.name}</td>
                            <td className='px-4 py-2 border text-center text-sm text-gray-600'>{selectedDate}</td>
                            <td className='px-4 py-2 text-center border'>
                              <select
                                value={attendance[student._id]?.status || 'present'}
                                onChange={(e) => handleStatusChange(student._id, e.target.value)}
                                className='border border-gray-300 rounded px-2 py-1'
                              >
                                <option value='present'>Present</option>
                                <option value='absent'>Absent</option>
                                <option value='leave'>Leave</option>
                              </select>
                            </td>
                            <td className='px-4 py-2 border'>
                              <input
                                type='text'
                                placeholder='Add remarks...'
                                value={attendance[student._id]?.remarks || ''}
                                onChange={(e) => handleRemarksChange(student._id, e.target.value)}
                                className='w-full border border-gray-300 rounded px-2 py-1'
                              />
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </>
              )}

              <div className='mt-6 flex justify-center'>
                <button
                  onClick={handleSubmitAttendance}
                  disabled={submitting || students.length === 0 || !selectedSubject}
                  className='bg-blue-600 hover:bg-blue-700 disabled:bg-blue-300 text-white px-8 py-3 rounded-lg font-semibold transition'
                >
                  {submitting ? 'Saving...' : 'Save Attendance'}
                </button>
              </div>
            </>
          )}

          {/* View tab */}
          {view === 'view' && (
            <>
              {fetching ? (
                <div className='flex flex-col items-center py-14'>
                  <div className='h-8 w-8 animate-spin rounded-full border-4 border-blue-600 border-t-transparent' />
                  <p className='mt-3 text-sm text-gray-500'>Loading attendance records…</p>
                </div>
              ) : savedAttendance.length > 0 ? (
                <div className='overflow-x-auto'>
                  <table className='w-full border'>
                    <thead className='bg-gray-200'>
                      <tr>
                        <th className='px-4 py-2 text-left border'>Roll Number</th>
                        <th className='px-4 py-2 text-left border'>Student Name</th>
                        <th className='px-4 py-2 text-left border'>Date</th>
                        <th className='px-4 py-2 text-center border'>Status</th>
                        <th className='px-4 py-2 text-left border'>Remarks</th>
                      </tr>
                    </thead>
                    <tbody>
                      {savedAttendance.map((record) => {
                        const statusStyle =
                          record.status === 'present' ? 'bg-emerald-100 text-emerald-700' :
                          record.status === 'absent'  ? 'bg-rose-100 text-rose-700' :
                                                        'bg-amber-100 text-amber-700';
                        return (
                          <tr key={record._id} className='border-b hover:bg-gray-50'>
                            <td className='px-4 py-2 border'>{record.rollNumber || 'N/A'}</td>
                            <td className='px-4 py-2 border'>
                              {record.studentId?.name || record.student?.name || 'N/A'}
                            </td>
                            <td className='px-4 py-2 border text-sm text-gray-600'>
                              {formatDateValue(record.date) || 'N/A'}
                            </td>
                            <td className='px-4 py-2 border text-center'>
                              <span className={`rounded-full px-2.5 py-0.5 text-xs font-bold capitalize ${statusStyle}`}>
                                {record.status}
                              </span>
                            </td>
                            <td className='px-4 py-2 border text-sm text-gray-600'>{record.remarks || '—'}</td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              ) : (
                <div className='flex flex-col items-center py-14 text-center'>
                  <span className='text-4xl opacity-30'>📋</span>
                  <p className='mt-3 font-semibold text-slate-500'>No attendance records found</p>
                  <p className='mt-1 text-sm text-slate-400'>Try different filters or mark attendance first.</p>
                </div>
              )}
            </>
          )}

        </div>{/* end card */}
      </main>
    </div>
  );
}
