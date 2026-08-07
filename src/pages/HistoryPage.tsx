import React, { useState, useEffect } from 'react';
import {
  History,
  Search,
  FileSpreadsheet,
  FileText,
  Printer,
  Calendar,
  Filter,
  CheckCircle2,
  XCircle,
  Clock,
  Edit2,
  RefreshCw
} from 'lucide-react';
import { AttendanceRecord, AttendanceStatus } from '../types.js';
import { exportToPDF, exportToExcel, printReport } from '../utils/exportUtils.js';
import { useToast } from '../components/Toast.js';
import { useAuth } from '../context/AuthContext.js';

export const HistoryPage: React.FC = () => {
  const { session } = useAuth();
  const { showToast } = useToast();

  const [records, setRecords] = useState<AttendanceRecord[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  // Filters
  const [filterDate, setFilterDate] = useState('');
  const [filterMonth, setFilterMonth] = useState('');
  const [filterClass, setFilterClass] = useState('ALL');
  const [filterSection, setFilterSection] = useState('ALL');
  const [searchQuery, setSearchQuery] = useState('');

  // Editing state
  const [editingRecord, setEditingRecord] = useState<AttendanceRecord | null>(null);
  const [editStatus, setEditStatus] = useState<AttendanceStatus>('Present');
  const [editRemarks, setEditRemarks] = useState('');

  const fetchHistory = async () => {
    setIsLoading(true);
    try {
      const queryParams = new URLSearchParams();
      if (filterDate) queryParams.set('date', filterDate);
      if (filterMonth) queryParams.set('month', filterMonth);
      if (filterClass !== 'ALL') queryParams.set('classVal', filterClass);
      if (filterSection !== 'ALL') queryParams.set('sectionVal', filterSection);

      const res = await fetch(`/api/attendance?${queryParams.toString()}`);
      const data = await res.json();

      if (data.success) {
        setRecords(data.records || []);
      }
    } catch (e) {
      showToast('Error fetching attendance history logs', 'error');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchHistory();
  }, [filterDate, filterMonth, filterClass, filterSection]);

  const filteredRecords = records.filter(rec => {
    const q = searchQuery.toLowerCase();
    return (
      (rec.studentName || '').toLowerCase().includes(q) ||
      (rec.studentId || '').toLowerCase().includes(q) ||
      (rec.rollNumber ? String(rec.rollNumber) : '').includes(q) ||
      (rec.date || '').includes(q)
    );
  });

  const handleOpenEdit = (rec: AttendanceRecord) => {
    setEditingRecord(rec);
    setEditStatus(rec.status);
    setEditRemarks(rec.remarks || '');
  };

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
        showToast(`Attendance record updated for ${editingRecord.studentName}`, 'success');
        setEditingRecord(null);
        fetchHistory();
      } else {
        showToast(data.message || 'Error updating record', 'error');
      }
    } catch (e) {
      showToast('Error connecting to server', 'error');
    }
  };

  // Export PDF
  const handleExportPDF = () => {
    const headers = ['Date', 'Student ID', 'Roll #', 'Student Name', 'Class & Sec', 'Status', 'Remarks'];
    const rows = filteredRecords.map(r => [
      r.date,
      r.studentId,
      `#${r.rollNumber || ''}`,
      r.studentName || '',
      `${r.class} (${r.section})`,
      r.status,
      r.remarks || '-'
    ]);

    const title = `Attendance History Logs - ${filterClass !== 'ALL' ? filterClass : 'All Classes'}`;
    const summary = `Total Records: ${filteredRecords.length} | Exported: ${new Date().toLocaleDateString()}`;

    exportToPDF(title, headers, rows, 'attendance_history_report', summary);
    showToast('Exported PDF report successfully!', 'success');
  };

  // Export Excel
  const handleExportExcel = () => {
    const data = filteredRecords.map(r => ({
      'Date': r.date,
      'Student ID': r.studentId,
      'Roll Number': r.rollNumber,
      'Student Name': r.studentName,
      'Class': r.class,
      'Section': r.section,
      'Status': r.status,
      'Remarks': r.remarks || ''
    }));

    exportToExcel('Attendance History', data, 'attendance_history');
    showToast('Exported Excel file successfully!', 'success');
  };

  // Print Report
  const handlePrint = () => {
    const headers = ['Date', 'Student ID', 'Roll #', 'Student Name', 'Class & Sec', 'Status', 'Remarks'];
    const rows = filteredRecords.map(r => [
      r.date,
      r.studentId,
      `#${r.rollNumber || ''}`,
      r.studentName || '',
      `${r.class} (${r.section})`,
      r.status,
      r.remarks || '-'
    ]);

    const title = `Attendance Log Sheet (${filterClass !== 'ALL' ? filterClass : 'All Classes'})`;
    const summaryHtml = `<strong>Total Logs:</strong> ${filteredRecords.length} records`;

    printReport(title, headers, rows, summaryHtml);
  };

  return (
    <div id="history-page-container" className="p-4 lg:p-8 space-y-6 max-w-7xl mx-auto">
      {/* Top Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 shadow-xs">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-100 tracking-tight flex items-center gap-2">
            <History className="w-7 h-7 text-blue-600" />
            <span>Attendance History & Logs</span>
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1">
            Query past attendance records, edit statuses, and export to PDF, Excel, or Print.
          </p>
        </div>

        {/* Export Buttons */}
        <div className="flex items-center gap-2">
          <button
            id="history-pdf-export-btn"
            onClick={handleExportPDF}
            className="px-3.5 py-2.5 rounded-xl bg-rose-50 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300 hover:bg-rose-100 font-bold text-xs flex items-center gap-1.5 transition-colors border border-rose-200 dark:border-rose-800"
          >
            <FileText className="w-4 h-4 text-rose-600 dark:text-rose-400" />
            <span>Export PDF</span>
          </button>

          <button
            id="history-excel-export-btn"
            onClick={handleExportExcel}
            className="px-3.5 py-2.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-100 font-bold text-xs flex items-center gap-1.5 transition-colors border border-emerald-200 dark:border-emerald-800"
          >
            <FileSpreadsheet className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
            <span>Export Excel</span>
          </button>

          <button
            id="history-print-btn"
            onClick={handlePrint}
            className="px-3.5 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 font-bold text-xs flex items-center gap-1.5 transition-colors"
          >
            <Printer className="w-4 h-4" />
            <span>Print Sheet</span>
          </button>
        </div>
      </div>

      {/* Query Filters */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-5 shadow-xs">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          {/* Search Input */}
          <div className="relative">
            <label className="block text-xs font-semibold text-slate-500 mb-1 uppercase tracking-wider">Search</label>
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-3" />
              <input
                id="history-search-input"
                type="text"
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                placeholder="Name, ID, Roll..."
                className="w-full pl-9 pr-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 border border-transparent focus:border-blue-500 text-slate-900 dark:text-slate-100 text-xs outline-none"
              />
            </div>
          </div>

          {/* Specific Date */}
          <div>
            <label className="block text-xs font-semibold text-slate-500 mb-1 uppercase tracking-wider">Specific Date</label>
            <input
              id="history-date-input"
              type="date"
              value={filterDate}
              onChange={e => {
                setFilterDate(e.target.value);
                setFilterMonth('');
              }}
              className="w-full py-2 px-3 rounded-xl bg-slate-100 dark:bg-slate-800 border border-transparent text-slate-900 dark:text-slate-100 text-xs font-medium outline-none"
            />
          </div>

          {/* Month Picker */}
          <div>
            <label className="block text-xs font-semibold text-slate-500 mb-1 uppercase tracking-wider">By Month</label>
            <input
              id="history-month-input"
              type="month"
              value={filterMonth}
              onChange={e => {
                setFilterMonth(e.target.value);
                setFilterDate('');
              }}
              className="w-full py-2 px-3 rounded-xl bg-slate-100 dark:bg-slate-800 border border-transparent text-slate-900 dark:text-slate-100 text-xs font-medium outline-none"
            />
          </div>

          {/* Class Filter */}
          <div>
            <label className="block text-xs font-semibold text-slate-500 mb-1 uppercase tracking-wider">Class</label>
            <select
              id="history-class-select"
              value={filterClass}
              onChange={e => setFilterClass(e.target.value)}
              className="w-full py-2 px-3 rounded-xl bg-slate-100 dark:bg-slate-800 border border-transparent text-slate-900 dark:text-slate-100 text-xs font-semibold outline-none"
            >
              <option value="ALL">All Classes</option>
              {Array.from({ length: 12 }, (_, i) => (
                <option key={i + 1} value={`Class ${i + 1}`}>Class {i + 1}</option>
              ))}
            </select>
          </div>

          {/* Section Filter */}
          <div>
            <label className="block text-xs font-semibold text-slate-500 mb-1 uppercase tracking-wider">Section</label>
            <select
              id="history-section-select"
              value={filterSection}
              onChange={e => setFilterSection(e.target.value)}
              className="w-full py-2 px-3 rounded-xl bg-slate-100 dark:bg-slate-800 border border-transparent text-slate-900 dark:text-slate-100 text-xs font-semibold outline-none"
            >
              <option value="ALL">All Sections</option>
              <option value="A">Section A</option>
              <option value="B">Section B</option>
              <option value="C">Section C</option>
            </select>
          </div>
        </div>

        {/* Clear filters button */}
        {(filterDate || filterMonth || filterClass !== 'ALL' || filterSection !== 'ALL' || searchQuery) && (
          <div className="mt-3 text-right">
            <button
              id="history-clear-filters-btn"
              onClick={() => {
                setFilterDate('');
                setFilterMonth('');
                setFilterClass('ALL');
                setFilterSection('ALL');
                setSearchQuery('');
              }}
              className="text-xs font-semibold text-blue-600 dark:text-blue-400 hover:underline"
            >
              Clear All Filters
            </button>
          </div>
        )}
      </div>

      {/* History Table */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl overflow-hidden shadow-xs">
        {isLoading ? (
          <div className="p-12 text-center text-slate-500 font-medium">
            Loading attendance records...
          </div>
        ) : filteredRecords.length === 0 ? (
          <div className="p-12 text-center text-slate-500">
            <p className="text-base font-bold">No attendance records found.</p>
            <p className="text-xs mt-1">Try adjusting your date or class filters above.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="bg-slate-50 dark:bg-slate-800/80 text-slate-500 dark:text-slate-400 font-semibold uppercase tracking-wider border-b border-slate-200 dark:border-slate-800">
                  <th className="py-3.5 px-4">Date</th>
                  <th className="py-3.5 px-4">Student ID</th>
                  <th className="py-3.5 px-4">Student Name</th>
                  <th className="py-3.5 px-4">Class & Sec</th>
                  <th className="py-3.5 px-4">Status</th>
                  <th className="py-3.5 px-4">Remarks</th>
                  <th className="py-3.5 px-4 text-center">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60 font-medium">
                {filteredRecords.slice(0, 150).map(rec => (
                  <tr key={rec.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors">
                    <td className="py-3 px-4 font-bold text-slate-700 dark:text-slate-300">
                      {rec.date}
                    </td>

                    <td className="py-3 px-4 font-mono font-semibold text-blue-600 dark:text-blue-400">
                      {rec.studentId}
                    </td>

                    <td className="py-3 px-4 font-bold text-slate-900 dark:text-slate-100">
                      {rec.studentName} <span className="text-slate-400 font-normal">(#{rec.rollNumber})</span>
                    </td>

                    <td className="py-3 px-4 text-slate-600 dark:text-slate-300">
                      {rec.class} ({rec.section})
                    </td>

                    <td className="py-3 px-4">
                      <span className={`px-2.5 py-1 rounded-lg font-bold text-[11px] ${
                        rec.status === 'Present'
                          ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/80 dark:text-emerald-300'
                          : rec.status === 'Absent'
                          ? 'bg-rose-100 text-rose-700 dark:bg-rose-950/80 dark:text-rose-300'
                          : rec.status === 'Late'
                          ? 'bg-amber-100 text-amber-700 dark:bg-amber-950/80 dark:text-amber-300'
                          : 'bg-purple-100 text-purple-700 dark:bg-purple-950/80 dark:text-purple-300'
                      }`}>
                        {rec.status}
                      </span>
                    </td>

                    <td className="py-3 px-4 text-slate-500 dark:text-slate-400">
                      {rec.remarks || '-'}
                    </td>

                    <td className="py-3 px-4 text-center">
                      <button
                        id={`edit-history-record-btn-${rec.id}`}
                        onClick={() => handleOpenEdit(rec)}
                        title="Edit Record Status"
                        className="p-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-blue-100 hover:text-blue-600 transition-colors"
                      >
                        <Edit2 className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Edit Single Attendance Modal */}
      {editingRecord && (
        <div id="edit-history-modal-overlay" className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div id="edit-history-modal" className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 max-w-md w-full shadow-2xl space-y-4">
            <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
              Edit Record: {editingRecord.studentName}
            </h3>
            <p className="text-xs text-slate-500">
              Date: <strong>{editingRecord.date}</strong> | Class: <strong>{editingRecord.class} ({editingRecord.section})</strong>
            </p>

            <div>
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                Attendance Status
              </label>
              <select
                id="edit-history-status-select"
                value={editStatus}
                onChange={e => setEditStatus(e.target.value as AttendanceStatus)}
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
                Remarks / Reason
              </label>
              <input
                id="edit-history-remarks-input"
                type="text"
                value={editRemarks}
                onChange={e => setEditRemarks(e.target.value)}
                placeholder="Reason or notes..."
                className="w-full py-2.5 px-3 rounded-xl bg-slate-100 dark:bg-slate-800 border border-transparent text-xs text-slate-900 dark:text-slate-100 outline-none"
              />
            </div>

            <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-100 dark:border-slate-800">
              <button
                id="edit-history-cancel-btn"
                onClick={() => setEditingRecord(null)}
                className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                Cancel
              </button>
              <button
                id="edit-history-save-btn"
                onClick={handleSaveSingleEdit}
                className="px-5 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs"
              >
                Update Status
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
