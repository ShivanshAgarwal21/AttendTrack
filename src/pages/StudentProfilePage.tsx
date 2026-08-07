import React, { useState, useEffect } from 'react';
import { Student, AttendanceRecord } from '../types.js';
import {
  X,
  Phone,
  User,
  Calendar,
  CheckCircle2,
  XCircle,
  Clock,
  Percent,
  FileText,
  FileSpreadsheet,
  Edit2,
  Filter,
  BarChart2
} from 'lucide-react';
import { exportToPDF, exportToExcel } from '../utils/exportUtils.js';
import { useToast } from '../components/Toast.js';
import { useAuth } from '../context/AuthContext.js';

interface StudentProfilePageProps {
  student: Student;
  onClose: () => void;
}

export const StudentProfilePage: React.FC<StudentProfilePageProps> = ({ student, onClose }) => {
  const { session } = useAuth();
  const { showToast } = useToast();

  const [report, setReport] = useState<any | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  // Filters inside profile
  const [selectedMonth, setSelectedMonth] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [activeTab, setActiveTab] = useState<'monthly' | 'history' | 'breakdown'>('monthly');

  // Single Edit Modal
  const [editingRecord, setEditingRecord] = useState<AttendanceRecord | null>(null);
  const [editStatus, setEditStatus] = useState<'Present' | 'Absent' | 'Late' | 'Leave'>('Present');
  const [editRemarks, setEditRemarks] = useState('');

  const fetchStudentReport = async () => {
    setIsLoading(true);
    try {
      const queryParams = new URLSearchParams();
      if (selectedMonth) queryParams.set('month', selectedMonth);
      if (startDate) queryParams.set('startDate', startDate);
      if (endDate) queryParams.set('endDate', endDate);

      const res = await fetch(`/api/reports/student/${encodeURIComponent(student.studentId)}?${queryParams.toString()}`);
      const data = await res.json();
      if (data.success) {
        setReport(data.report);
      }
    } catch (e) {
      // silent fail
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchStudentReport();
  }, [student, selectedMonth, startDate, endDate]);

  const handleSaveSingleEdit = async () => {
    if (!editingRecord) return;
    try {
      const res = await fetch(`/api/attendance/${editingRecord.id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${session?.token}`
        },
        body: JSON.stringify({ status: editStatus, remarks: editRemarks })
      });
      const data = await res.json();
      if (data.success) {
        showToast(`Attendance record updated for ${student.fullName}`, 'success');
        setEditingRecord(null);
        fetchStudentReport();
      } else {
        showToast(data.message || 'Error updating record', 'error');
      }
    } catch (e) {
      showToast('Error connecting to server', 'error');
    }
  };

  const handleExportPDF = () => {
    if (!report) return;
    const headers = ['Date', 'Class', 'Section', 'Status', 'Remarks'];
    const rows = (report.records || []).map((r: AttendanceRecord) => [
      r.date,
      r.class,
      r.section,
      r.status,
      r.remarks || '-'
    ]);

    const title = `STUDENT ATTENDANCE REPORT: ${student.fullName} (${student.studentId})`;
    const summary = `Total Days: ${report.totalDays} | Present: ${report.presentDays} | Absent: ${report.absentDays} | Rate: ${report.percentage}%`;

    exportToPDF(title, headers, rows, `${student.studentId}_attendance_report`, summary);
    showToast('Exported Student PDF Report!', 'success');
  };

  const handleExportExcel = () => {
    if (!report) return;
    const data = (report.records || []).map((r: AttendanceRecord) => ({
      Date: r.date,
      Student_ID: student.studentId,
      Student_Name: student.fullName,
      Class: r.class,
      Section: r.section,
      Status: r.status,
      Remarks: r.remarks || ''
    }));

    exportToExcel(`${student.studentId}_Attendance`, data, `${student.studentId}_attendance_export`);
    showToast('Exported Student Excel Report!', 'success');
  };

  return (
    <div id="student-profile-overlay" className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-150">
      <div id="student-profile-card" className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl shadow-2xl max-w-4xl w-full max-h-[92vh] overflow-y-auto p-6 sm:p-8 space-y-6">
        {/* Header bar */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-100 dark:border-slate-800">
          <div className="flex items-center gap-4">
            <img
              src={student.photo || `https://api.dicebear.com/7.x/bottts/svg?seed=${student.studentId}`}
              alt={student.fullName}
              className="w-16 h-16 rounded-2xl bg-slate-100 dark:bg-slate-800 border-2 border-blue-500 object-cover shadow-sm"
            />
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-xl font-extrabold text-slate-900 dark:text-slate-100">{student.fullName}</h2>
                <span className="px-2.5 py-0.5 rounded-full bg-blue-100 text-blue-700 dark:bg-blue-950 dark:text-blue-300 font-mono text-xs font-bold">
                  {student.studentId}
                </span>
              </div>
              <p className="text-xs text-slate-500 font-medium mt-1">
                {student.class} ({student.section}) • Roll #{student.rollNumber} • {student.gender}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              id="profile-export-pdf-btn"
              onClick={handleExportPDF}
              className="px-3 py-1.5 rounded-xl bg-rose-50 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300 hover:bg-rose-100 font-bold text-xs flex items-center gap-1 border border-rose-200 dark:border-rose-800"
            >
              <FileText className="w-3.5 h-3.5 text-rose-600" />
              <span>PDF</span>
            </button>

            <button
              id="profile-export-excel-btn"
              onClick={handleExportExcel}
              className="px-3 py-1.5 rounded-xl bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300 hover:bg-emerald-100 font-bold text-xs flex items-center gap-1 border border-emerald-200 dark:border-emerald-800"
            >
              <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-600" />
              <span>Excel</span>
            </button>

            <button
              id="student-profile-close-btn"
              onClick={onClose}
              className="p-1.5 rounded-xl text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors ml-2"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Filters Bar inside Profile */}
        <div className="bg-slate-50 dark:bg-slate-800/60 p-3.5 rounded-2xl flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="flex flex-wrap items-center gap-3">
            <div>
              <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-0.5">Filter Month</label>
              <input
                id="profile-month-picker"
                type="month"
                value={selectedMonth}
                onChange={e => {
                  setSelectedMonth(e.target.value);
                  setStartDate('');
                  setEndDate('');
                }}
                className="py-1 px-2.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 font-bold text-xs outline-none"
              />
            </div>

            <div>
              <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-0.5">From Date</label>
              <input
                id="profile-start-date-picker"
                type="date"
                value={startDate}
                onChange={e => {
                  setStartDate(e.target.value);
                  setSelectedMonth('');
                }}
                className="py-1 px-2.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 font-bold text-xs outline-none"
              />
            </div>

            <div>
              <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-0.5">To Date</label>
              <input
                id="profile-end-date-picker"
                type="date"
                value={endDate}
                onChange={e => {
                  setEndDate(e.target.value);
                  setSelectedMonth('');
                }}
                className="py-1 px-2.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 font-bold text-xs outline-none"
              />
            </div>

            {(selectedMonth || startDate || endDate) && (
              <button
                id="profile-clear-filters-btn"
                onClick={() => {
                  setSelectedMonth('');
                  setStartDate('');
                  setEndDate('');
                }}
                className="mt-4 text-blue-600 dark:text-blue-400 font-bold hover:underline"
              >
                Clear Filters
              </button>
            )}
          </div>

          {/* View Tab selector */}
          <div className="flex items-center gap-1 bg-white dark:bg-slate-900 p-1 rounded-xl border border-slate-200 dark:border-slate-700">
            <button
              id="profile-tab-monthly"
              onClick={() => setActiveTab('monthly')}
              className={`px-3 py-1 rounded-lg font-bold ${
                activeTab === 'monthly' ? 'bg-blue-600 text-white' : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              Monthly View
            </button>
            <button
              id="profile-tab-history"
              onClick={() => setActiveTab('history')}
              className={`px-3 py-1 rounded-lg font-bold ${
                activeTab === 'history' ? 'bg-blue-600 text-white' : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              Daily Records
            </button>
            <button
              id="profile-tab-breakdown"
              onClick={() => setActiveTab('breakdown')}
              className={`px-3 py-1 rounded-lg font-bold ${
                activeTab === 'breakdown' ? 'bg-blue-600 text-white' : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              Monthly History
            </button>
          </div>
        </div>

        {/* Quick Attendance Stats Banner */}
        {report && (
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
            <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-100 dark:border-slate-800 text-center">
              <span className="text-[11px] text-slate-400 font-bold uppercase">Total Days</span>
              <p className="text-xl font-black text-slate-900 dark:text-slate-100 mt-0.5">{report.totalDays}</p>
            </div>
            <div className="p-3.5 rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800/60 text-center">
              <span className="text-[11px] text-emerald-600 dark:text-emerald-400 font-bold uppercase">Present Days</span>
              <p className="text-xl font-black text-emerald-600 dark:text-emerald-400 mt-0.5">{report.presentDays}</p>
            </div>
            <div className="p-3.5 rounded-2xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800/60 text-center">
              <span className="text-[11px] text-rose-600 dark:text-rose-400 font-bold uppercase">Absent Days</span>
              <p className="text-xl font-black text-rose-600 dark:text-rose-400 mt-0.5">{report.absentDays}</p>
            </div>
            <div className="p-3.5 rounded-2xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/60 text-center">
              <span className="text-[11px] text-amber-600 dark:text-amber-400 font-bold uppercase">Late / Leave</span>
              <p className="text-xl font-black text-amber-600 dark:text-amber-400 mt-0.5">{report.lateDays + report.leaveDays}</p>
            </div>
            <div className="p-3.5 rounded-2xl bg-blue-50 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-800/60 text-center col-span-2 sm:col-span-1">
              <span className="text-[11px] text-blue-600 dark:text-blue-400 font-bold uppercase">Attendance Rate</span>
              <p className="text-xl font-black text-blue-600 dark:text-blue-400 mt-0.5">{report.percentage}%</p>
            </div>
          </div>
        )}

        {/* TAB CONTENT 1: Monthly View (Present, Absent, Late, Leave dates list) */}
        {activeTab === 'monthly' && report && (
          <div className="space-y-4">
            <h4 className="font-bold text-slate-900 dark:text-slate-100 text-xs uppercase tracking-wider flex items-center gap-1.5">
              <Calendar className="w-4 h-4 text-blue-500" />
              <span>Categorized Attendance Dates ({selectedMonth || 'All Time'})</span>
            </h4>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
              {/* Present Dates Box */}
              <div className="p-4 rounded-2xl bg-emerald-50/70 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800/60 space-y-2">
                <div className="flex items-center justify-between border-b border-emerald-200 dark:border-emerald-800 pb-2">
                  <span className="font-extrabold text-emerald-800 dark:text-emerald-300 flex items-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                    Present Dates ({report.presentDates?.length || 0})
                  </span>
                </div>
                <div className="max-h-36 overflow-y-auto flex flex-wrap gap-1.5 pt-1">
                  {report.presentDates?.length === 0 ? (
                    <span className="text-slate-400 italic">No present records.</span>
                  ) : (
                    report.presentDates?.map((d: string) => (
                      <span key={d} className="px-2.5 py-1 rounded-lg bg-emerald-100 dark:bg-emerald-900/60 text-emerald-800 dark:text-emerald-200 font-bold font-mono text-[11px]">
                        {d}
                      </span>
                    ))
                  )}
                </div>
              </div>

              {/* Absent Dates Box */}
              <div className="p-4 rounded-2xl bg-rose-50/70 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-800/60 space-y-2">
                <div className="flex items-center justify-between border-b border-rose-200 dark:border-rose-800 pb-2">
                  <span className="font-extrabold text-rose-800 dark:text-rose-300 flex items-center gap-1.5">
                    <XCircle className="w-4 h-4 text-rose-600" />
                    Absent Dates ({report.absentDates?.length || 0})
                  </span>
                </div>
                <div className="max-h-36 overflow-y-auto flex flex-wrap gap-1.5 pt-1">
                  {report.absentDates?.length === 0 ? (
                    <span className="text-slate-400 italic">No absent records.</span>
                  ) : (
                    report.absentDates?.map((d: string) => (
                      <span key={d} className="px-2.5 py-1 rounded-lg bg-rose-100 dark:bg-rose-900/60 text-rose-800 dark:text-rose-200 font-bold font-mono text-[11px]">
                        {d}
                      </span>
                    ))
                  )}
                </div>
              </div>

              {/* Late Dates Box */}
              <div className="p-4 rounded-2xl bg-amber-50/70 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/60 space-y-2">
                <div className="flex items-center justify-between border-b border-amber-200 dark:border-amber-800 pb-2">
                  <span className="font-extrabold text-amber-800 dark:text-amber-300 flex items-center gap-1.5">
                    <Clock className="w-4 h-4 text-amber-600" />
                    Late Dates ({report.lateDates?.length || 0})
                  </span>
                </div>
                <div className="max-h-28 overflow-y-auto flex flex-wrap gap-1.5 pt-1">
                  {report.lateDates?.length === 0 ? (
                    <span className="text-slate-400 italic">No late records.</span>
                  ) : (
                    report.lateDates?.map((d: string) => (
                      <span key={d} className="px-2 py-0.5 rounded-lg bg-amber-100 dark:bg-amber-900/60 text-amber-800 dark:text-amber-200 font-bold font-mono text-[11px]">
                        {d}
                      </span>
                    ))
                  )}
                </div>
              </div>

              {/* Leave Dates Box */}
              <div className="p-4 rounded-2xl bg-purple-50/70 dark:bg-purple-950/30 border border-purple-200 dark:border-purple-800/60 space-y-2">
                <div className="flex items-center justify-between border-b border-purple-200 dark:border-purple-800 pb-2">
                  <span className="font-extrabold text-purple-800 dark:text-purple-300 flex items-center gap-1.5">
                    <User className="w-4 h-4 text-purple-600" />
                    Leave Dates ({report.leaveDates?.length || 0})
                  </span>
                </div>
                <div className="max-h-28 overflow-y-auto flex flex-wrap gap-1.5 pt-1">
                  {report.leaveDates?.length === 0 ? (
                    <span className="text-slate-400 italic">No leave records.</span>
                  ) : (
                    report.leaveDates?.map((d: string) => (
                      <span key={d} className="px-2 py-0.5 rounded-lg bg-purple-100 dark:bg-purple-900/60 text-purple-800 dark:text-purple-200 font-bold font-mono text-[11px]">
                        {d}
                      </span>
                    ))
                  )}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* TAB CONTENT 2: Detailed Daily Attendance Records Table */}
        {activeTab === 'history' && report && (
          <div>
            <h4 className="font-bold text-slate-900 dark:text-slate-100 text-xs uppercase tracking-wider mb-3">
              Daily Attendance Logs ({report.records?.length || 0})
            </h4>
            <div className="max-h-72 overflow-y-auto border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden text-xs">
              <table className="w-full text-left">
                <thead className="bg-slate-50 dark:bg-slate-800/80 text-slate-500 font-semibold uppercase">
                  <tr>
                    <th className="py-2.5 px-3">Date</th>
                    <th className="py-2.5 px-3">Class & Sec</th>
                    <th className="py-2.5 px-3">Status</th>
                    <th className="py-2.5 px-3">Remarks</th>
                    <th className="py-2.5 px-3 text-center">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800 font-medium">
                  {report.records?.map((rec: AttendanceRecord) => (
                    <tr key={rec.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                      <td className="py-2.5 px-3 font-bold text-slate-800 dark:text-slate-200">{rec.date}</td>
                      <td className="py-2.5 px-3">{rec.class} ({rec.section})</td>
                      <td className="py-2.5 px-3">
                        <span className={`px-2 py-0.5 rounded-md font-bold text-[11px] ${
                          rec.status === 'Present' ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300' :
                          rec.status === 'Absent' ? 'bg-rose-100 text-rose-700 dark:bg-rose-950 dark:text-rose-300' :
                          rec.status === 'Late' ? 'bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-300' :
                          'bg-purple-100 text-purple-700 dark:bg-purple-950 dark:text-purple-300'
                        }`}>
                          {rec.status}
                        </span>
                      </td>
                      <td className="py-2.5 px-3 text-slate-500">{rec.remarks || '-'}</td>
                      <td className="py-2.5 px-3 text-center">
                        <button
                          id={`profile-edit-record-btn-${rec.id}`}
                          onClick={() => {
                            setEditingRecord(rec);
                            setEditStatus(rec.status);
                            setEditRemarks(rec.remarks || '');
                          }}
                          className="p-1 rounded bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-blue-100 hover:text-blue-600"
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* TAB CONTENT 3: Monthly History Breakdown */}
        {activeTab === 'breakdown' && report && (
          <div>
            <h4 className="font-bold text-slate-900 dark:text-slate-100 text-xs uppercase tracking-wider mb-3">
              Monthly Attendance History Summary
            </h4>
            <div className="space-y-3">
              {Object.keys(report.monthlyBreakdown || {}).length === 0 ? (
                <p className="text-xs text-slate-500 italic">No monthly records found.</p>
              ) : (
                Object.keys(report.monthlyBreakdown).sort().reverse().map(mKey => {
                  const mData = report.monthlyBreakdown[mKey];
                  return (
                    <div key={mKey} className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                      <div>
                        <span className="font-extrabold text-sm text-slate-900 dark:text-slate-100">{mKey}</span>
                        <p className="text-xs text-slate-500 mt-0.5">
                          Total Days: <strong>{mData.total}</strong> | Present: <strong className="text-emerald-600">{mData.present}</strong> | Absent: <strong className="text-rose-600">{mData.absent}</strong> | Late: <strong className="text-amber-600">{mData.late}</strong> | Leave: <strong className="text-purple-600">{mData.leave}</strong>
                        </p>
                      </div>

                      <div className="flex items-center gap-3">
                        <div className="w-32 bg-slate-200 dark:bg-slate-700 h-2.5 rounded-full overflow-hidden">
                          <div
                            className="bg-blue-600 h-full rounded-full"
                            style={{ width: `${mData.percentage}%` }}
                          />
                        </div>
                        <span className="font-extrabold text-xs text-blue-600 dark:text-blue-400">{mData.percentage}%</span>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        )}

        {/* Detailed Information Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
          <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/50 space-y-2.5">
            <h4 className="font-bold text-slate-900 dark:text-slate-100 text-xs flex items-center gap-1.5 border-b border-slate-200 dark:border-slate-700/60 pb-2">
              <User className="w-4 h-4 text-blue-500" />
              <span>Contact & Personal Details</span>
            </h4>
            <p className="flex justify-between">
              <span className="text-slate-500">Student Phone:</span>
              <strong className="text-slate-800 dark:text-slate-200 font-medium">{student.mobileNumber || 'N/A'}</strong>
            </p>
            <p className="flex justify-between">
              <span className="text-slate-500">Gender:</span>
              <strong className="text-slate-800 dark:text-slate-200 font-medium">{student.gender}</strong>
            </p>
            <p className="flex justify-between">
              <span className="text-slate-500">Registered Date:</span>
              <strong className="text-slate-800 dark:text-slate-200 font-medium">{student.createdAt}</strong>
            </p>
          </div>

          <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/50 space-y-2.5">
            <h4 className="font-bold text-slate-900 dark:text-slate-100 text-xs flex items-center gap-1.5 border-b border-slate-200 dark:border-slate-700/60 pb-2">
              <Phone className="w-4 h-4 text-emerald-500" />
              <span>Parent / Guardian Info</span>
            </h4>
            <p className="flex justify-between">
              <span className="text-slate-500">Parent Name:</span>
              <strong className="text-slate-800 dark:text-slate-200 font-medium">{student.parentName || 'N/A'}</strong>
            </p>
            <p className="flex justify-between">
              <span className="text-slate-500">Parent Phone:</span>
              <strong className="text-slate-800 dark:text-slate-200 font-medium">{student.parentPhone || 'N/A'}</strong>
            </p>
            <p className="flex justify-between">
              <span className="text-slate-500">Address:</span>
              <strong className="text-slate-800 dark:text-slate-200 font-medium text-right max-w-[180px] truncate">{student.address || 'N/A'}</strong>
            </p>
          </div>
        </div>

        <div className="pt-3 border-t border-slate-100 dark:border-slate-800 text-right">
          <button
            id="student-profile-done-btn"
            onClick={onClose}
            className="px-6 py-2.5 rounded-xl bg-slate-900 dark:bg-slate-800 text-white font-bold text-xs hover:bg-slate-800"
          >
            Close Profile
          </button>
        </div>
      </div>

      {/* Admin Quick Edit Record Modal */}
      {editingRecord && (
        <div id="profile-edit-record-modal-overlay" className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 max-w-md w-full shadow-2xl space-y-4">
            <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
              Edit Attendance: {student.fullName}
            </h3>
            <p className="text-xs text-slate-500">
              Date: <strong>{editingRecord.date}</strong> | Class: <strong>{editingRecord.class} ({editingRecord.section})</strong>
            </p>

            <div>
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                Attendance Status
              </label>
              <select
                id="profile-edit-status-select"
                value={editStatus}
                onChange={e => setEditStatus(e.target.value as any)}
                className="w-full py-2.5 px-3 rounded-xl bg-slate-100 dark:bg-slate-800 border border-transparent text-xs font-bold text-slate-900 dark:text-slate-100 outline-none"
              >
                <option value="Present">Present</option>
                <option value="Absent">Absent</option>
                <option value="Late">Late</option>
                <option value="Leave">Leave</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                Remarks / Notes
              </label>
              <input
                id="profile-edit-remarks-input"
                type="text"
                value={editRemarks}
                onChange={e => setEditRemarks(e.target.value)}
                placeholder="Remarks..."
                className="w-full py-2.5 px-3 rounded-xl bg-slate-100 dark:bg-slate-800 border border-transparent text-xs text-slate-900 dark:text-slate-100 outline-none"
              />
            </div>

            <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-100 dark:border-slate-800">
              <button
                id="profile-edit-cancel-btn"
                onClick={() => setEditingRecord(null)}
                className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                Cancel
              </button>
              <button
                id="profile-edit-save-btn"
                onClick={handleSaveSingleEdit}
                className="px-5 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs"
              >
                Save Changes
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
