import React, { useState, useEffect } from 'react';
import {
  BarChart3,
  Calendar,
  FileSpreadsheet,
  FileText,
  Printer,
  Users,
  Search,
  CheckCircle2,
  XCircle,
  Percent,
  TrendingUp,
  Award,
  AlertTriangle
} from 'lucide-react';
import { exportToPDF, exportToExcel, printReport } from '../utils/exportUtils.js';
import { useToast } from '../components/Toast.js';

export const ReportsPage: React.FC = () => {
  const { showToast } = useToast();

  const [reportType, setReportType] = useState<
    'daily' | 'monthly' | 'range' | 'class' | 'student' | 'percentage'
  >('daily');

  // Filter params
  const [targetDate, setTargetDate] = useState(() => new Date().toISOString().split('T')[0]);
  const [targetMonth, setTargetMonth] = useState(() => new Date().toISOString().slice(0, 7));
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [targetClass, setTargetClass] = useState('ALL');
  const [targetSection, setTargetSection] = useState('ALL');
  const [studentSearchId, setStudentSearchId] = useState('');

  const [isLoading, setIsLoading] = useState(false);
  const [reportData, setReportData] = useState<any>(null);

  const fetchReport = async () => {
    setIsLoading(true);
    try {
      let endpoint = '';
      if (reportType === 'daily') {
        endpoint = `/api/reports/daily?date=${targetDate}&classVal=${targetClass}&sectionVal=${targetSection}`;
      } else if (reportType === 'monthly') {
        endpoint = `/api/reports/monthly?month=${targetMonth}&classVal=${targetClass}&sectionVal=${targetSection}`;
      } else if (reportType === 'range') {
        endpoint = `/api/attendance?startDate=${startDate}&endDate=${endDate}&classVal=${targetClass}&sectionVal=${targetSection}`;
      } else if (reportType === 'class' || reportType === 'percentage') {
        endpoint = `/api/reports/class?classVal=${targetClass}`;
      } else if (reportType === 'student') {
        endpoint = `/api/reports/student/${encodeURIComponent(studentSearchId || 'STU1001')}?month=${targetMonth}`;
      }

      const res = await fetch(endpoint);
      const data = await res.json();

      if (data.success) {
        if (reportType === 'range') {
          // Format range data like daily/monthly summary
          const records = data.records || [];
          const presentCount = records.filter((r: any) => r.status === 'Present').length;
          const absentCount = records.filter((r: any) => r.status === 'Absent').length;
          const lateCount = records.filter((r: any) => r.status === 'Late').length;
          const leaveCount = records.filter((r: any) => r.status === 'Leave').length;

          setReportData({
            success: true,
            summary: {
              total: records.length,
              present: presentCount,
              absent: absentCount,
              late: lateCount,
              leave: leaveCount,
              percentage: records.length > 0 ? Math.round(((presentCount + lateCount) / records.length) * 1000) / 10 : 0
            },
            records
          });
        } else {
          setReportData(data);
        }
      } else {
        setReportData(null);
        showToast(data.message || 'Error generating report', 'error');
      }
    } catch (e) {
      showToast('Error connecting to backend for report generation', 'error');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchReport();
  }, [reportType, targetDate, targetMonth, startDate, endDate, targetClass, targetSection]);

  // Export handlers
  const handleExportPDF = () => {
    if (!reportData) return;

    let headers: string[] = [];
    let rows: (string | number)[][] = [];
    let title = `${reportType.toUpperCase()} ATTENDANCE REPORT`;

    if (reportType === 'daily' || reportType === 'monthly' || reportType === 'range') {
      headers = ['Date', 'Student ID', 'Student Name', 'Class & Sec', 'Status', 'Remarks'];
      rows = (reportData.records || []).map((r: any) => [
        r.date, r.studentId, r.studentName, `${r.class} (${r.section})`, r.status, r.remarks || '-'
      ]);
    } else if (reportType === 'class' || reportType === 'percentage') {
      headers = ['Class Name', 'Total Students', 'Total Logs', 'Present', 'Absent', 'Attendance %'];
      rows = (reportData.report || []).map((c: any) => [
        c.className, c.totalStudents, c.totalRecords, c.presentCount, c.absentCount, `${c.percentage}%`
      ]);
    } else if (reportType === 'student' && reportData.report) {
      const st = reportData.report.student;
      title = `STUDENT REPORT: ${st.fullName} (${st.studentId})`;
      headers = ['Date', 'Class', 'Section', 'Status', 'Remarks'];
      rows = (reportData.report.records || []).map((r: any) => [
        r.date, r.class, r.section, r.status, r.remarks || '-'
      ]);
    }

    exportToPDF(title, headers, rows, `${reportType}_attendance_report`);
    showToast('Exported PDF Report successfully!', 'success');
  };

  const handleExportExcel = () => {
    if (!reportData) return;

    let exportList: any[] = [];
    if (reportType === 'daily' || reportType === 'monthly' || reportType === 'range') {
      exportList = (reportData.records || []).map((r: any) => ({
        Date: r.date,
        Student_ID: r.studentId,
        Student_Name: r.studentName,
        Class: r.class,
        Section: r.section,
        Status: r.status,
        Remarks: r.remarks || ''
      }));
    } else if (reportType === 'class' || reportType === 'percentage') {
      exportList = (reportData.report || []).map((c: any) => ({
        Class_Name: c.className,
        Total_Students: c.totalStudents,
        Total_Logs: c.totalRecords,
        Present_Count: c.presentCount,
        Absent_Count: c.absentCount,
        Attendance_Percentage: `${c.percentage}%`
      }));
    } else if (reportType === 'student' && reportData.report) {
      exportList = (reportData.report.records || []).map((r: any) => ({
        Date: r.date,
        Class: r.class,
        Section: r.section,
        Status: r.status,
        Remarks: r.remarks || ''
      }));
    }

    exportToExcel(`${reportType}_Report`, exportList, `${reportType}_attendance_export`);
    showToast('Exported Excel File successfully!', 'success');
  };

  return (
    <div id="reports-page-container" className="p-4 lg:p-8 space-y-6 max-w-7xl mx-auto">
      {/* Top Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 shadow-xs">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-100 tracking-tight flex items-center gap-2">
            <BarChart3 className="w-7 h-7 text-blue-600" />
            <span>Attendance Reports & Analytics</span>
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1">
            Generate Daily, Monthly, Class-wise, Student-wise, and Percentage Reports.
          </p>
        </div>

        {/* Export Buttons */}
        <div className="flex items-center gap-2">
          <button
            id="reports-pdf-btn"
            onClick={handleExportPDF}
            className="px-3.5 py-2.5 rounded-xl bg-rose-50 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300 hover:bg-rose-100 font-bold text-xs flex items-center gap-1.5 transition-colors border border-rose-200 dark:border-rose-800"
          >
            <FileText className="w-4 h-4 text-rose-600" />
            <span>PDF Report</span>
          </button>

          <button
            id="reports-excel-btn"
            onClick={handleExportExcel}
            className="px-3.5 py-2.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-100 font-bold text-xs flex items-center gap-1.5 transition-colors border border-emerald-200 dark:border-emerald-800"
          >
            <FileSpreadsheet className="w-4 h-4 text-emerald-600" />
            <span>Excel Sheet</span>
          </button>
        </div>
      </div>

      {/* Report Type Tabs */}
      <div className="flex flex-wrap items-center gap-2 bg-slate-100 dark:bg-slate-800/80 p-2 rounded-2xl">
        {[
          { id: 'daily', label: 'Daily Report' },
          { id: 'monthly', label: 'Monthly Report' },
          { id: 'range', label: 'Date Range Report' },
          { id: 'class', label: 'Class-wise Report' },
          { id: 'percentage', label: 'Percentage Report' },
          { id: 'student', label: 'Student-wise Report' }
        ].map(tab => (
          <button
            key={tab.id}
            id={`report-tab-btn-${tab.id}`}
            onClick={() => setReportType(tab.id as any)}
            className={`px-4 py-2.5 rounded-xl font-bold text-xs transition-all ${
              reportType === tab.id
                ? 'bg-blue-600 text-white shadow-md shadow-blue-600/25'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Filter Parameters Controls */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-5 shadow-xs">
        <div className="grid grid-cols-1 sm:grid-cols-3 lg:grid-cols-5 gap-4 items-end">
          {reportType === 'daily' && (
            <div>
              <label className="block text-xs font-semibold text-slate-500 mb-1 uppercase tracking-wider">Target Date</label>
              <input
                id="report-target-date-input"
                type="date"
                value={targetDate}
                onChange={e => setTargetDate(e.target.value)}
                className="w-full py-2 px-3.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-slate-100 text-xs font-bold outline-none"
              />
            </div>
          )}

          {reportType === 'monthly' && (
            <div>
              <label className="block text-xs font-semibold text-slate-500 mb-1 uppercase tracking-wider">Target Month</label>
              <input
                id="report-target-month-input"
                type="month"
                value={targetMonth}
                onChange={e => setTargetMonth(e.target.value)}
                className="w-full py-2 px-3.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-slate-100 text-xs font-bold outline-none"
              />
            </div>
          )}

          {reportType === 'range' && (
            <>
              <div>
                <label className="block text-xs font-semibold text-slate-500 mb-1 uppercase tracking-wider">From Date</label>
                <input
                  id="report-start-date-input"
                  type="date"
                  value={startDate}
                  onChange={e => setStartDate(e.target.value)}
                  className="w-full py-2 px-3.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-slate-100 text-xs font-bold outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-500 mb-1 uppercase tracking-wider">To Date</label>
                <input
                  id="report-end-date-input"
                  type="date"
                  value={endDate}
                  onChange={e => setEndDate(e.target.value)}
                  className="w-full py-2 px-3.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-slate-100 text-xs font-bold outline-none"
                />
              </div>
            </>
          )}

          {reportType !== 'student' && (
            <>
              <div>
                <label className="block text-xs font-semibold text-slate-500 mb-1 uppercase tracking-wider">Class Filter</label>
                <select
                  id="report-class-select"
                  value={targetClass}
                  onChange={e => setTargetClass(e.target.value)}
                  className="w-full py-2 px-3.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-slate-100 text-xs font-bold outline-none"
                >
                  <option value="ALL">All Classes (1 to 12)</option>
                  {Array.from({ length: 12 }, (_, i) => (
                    <option key={i + 1} value={`Class ${i + 1}`}>Class {i + 1}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-500 mb-1 uppercase tracking-wider">Section Filter</label>
                <select
                  id="report-section-select"
                  value={targetSection}
                  onChange={e => setTargetSection(e.target.value)}
                  className="w-full py-2 px-3.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-slate-100 text-xs font-bold outline-none"
                >
                  <option value="ALL">All Sections (A & B)</option>
                  <option value="A">Section A</option>
                  <option value="B">Section B</option>
                </select>
              </div>
            </>
          )}

          {reportType === 'student' && (
            <div className="sm:col-span-2 flex items-center gap-2">
              <div className="flex-1">
                <label className="block text-xs font-semibold text-slate-500 mb-1 uppercase tracking-wider">Student ID</label>
                <input
                  id="report-student-id-input"
                  type="text"
                  value={studentSearchId}
                  onChange={e => setStudentSearchId(e.target.value)}
                  placeholder="e.g. STU1001"
                  className="w-full py-2 px-3.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-slate-100 text-xs font-mono font-bold outline-none"
                />
              </div>
              <button
                id="report-search-student-btn"
                onClick={fetchReport}
                className="mt-5 px-4 py-2 rounded-xl bg-blue-600 text-white font-bold text-xs"
              >
                Fetch
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Report Summary Cards & Content */}
      {isLoading ? (
        <div className="p-12 text-center text-slate-500 font-semibold">
          Generating analytics report...
        </div>
      ) : !reportData ? (
        <div className="p-12 text-center text-slate-500">
          No report data available.
        </div>
      ) : (
        <div className="space-y-6">
          {/* Overview summary banner for daily / monthly */}
          {reportData.summary && (
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4">
                <span className="text-xs text-slate-400 font-semibold uppercase">Total Records</span>
                <p className="text-2xl font-black text-slate-900 dark:text-slate-100 mt-1">{reportData.summary.total}</p>
              </div>
              <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4">
                <span className="text-xs text-emerald-500 font-semibold uppercase">Present</span>
                <p className="text-2xl font-black text-emerald-600 dark:text-emerald-400 mt-1">{reportData.summary.present}</p>
              </div>
              <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4">
                <span className="text-xs text-rose-500 font-semibold uppercase">Absent</span>
                <p className="text-2xl font-black text-rose-600 dark:text-rose-400 mt-1">{reportData.summary.absent}</p>
              </div>
              <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4">
                <span className="text-xs text-blue-500 font-semibold uppercase">Overall %</span>
                <p className="text-2xl font-black text-blue-600 dark:text-blue-400 mt-1">{reportData.summary.percentage}%</p>
              </div>
            </div>
          )}

          {/* Student Specific Summary */}
          {reportType === 'student' && reportData.report && (
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 flex flex-col md:flex-row items-center justify-between gap-6 shadow-xs">
              <div className="flex items-center gap-4">
                <img
                  src={reportData.report.student.photo || `https://api.dicebear.com/7.x/bottts/svg?seed=${reportData.report.student.studentId}`}
                  alt=""
                  className="w-16 h-16 rounded-2xl object-cover bg-slate-100 dark:bg-slate-800"
                />
                <div>
                  <h3 className="text-lg font-bold text-slate-900 dark:text-slate-100">{reportData.report.student.fullName}</h3>
                  <p className="text-xs text-slate-500 font-medium">
                    ID: {reportData.report.student.studentId} | Class: {reportData.report.student.class} ({reportData.report.student.section})
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-6 text-center">
                <div>
                  <p className="text-xs text-slate-400">Total Logged Days</p>
                  <p className="text-lg font-extrabold text-slate-800 dark:text-slate-200">{reportData.report.totalDays}</p>
                </div>
                <div>
                  <p className="text-xs text-emerald-500">Present Days</p>
                  <p className="text-lg font-extrabold text-emerald-600">{reportData.report.presentDays}</p>
                </div>
                <div>
                  <p className="text-xs text-rose-500">Absent Days</p>
                  <p className="text-lg font-extrabold text-rose-600">{reportData.report.absentDays}</p>
                </div>
                <div>
                  <p className="text-xs text-blue-500">Attendance Rate</p>
                  <p className="text-2xl font-black text-blue-600">{reportData.report.percentage}%</p>
                </div>
              </div>
            </div>
          )}

          {/* Main Data Table View */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl overflow-hidden shadow-xs">
            <div className="p-4 bg-slate-50 dark:bg-slate-800/80 border-b border-slate-200 dark:border-slate-800 font-bold text-xs text-slate-700 dark:text-slate-300">
              Report Data Breakdown
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="bg-slate-50 dark:bg-slate-800/50 text-slate-500 dark:text-slate-400 font-semibold uppercase tracking-wider border-b border-slate-200 dark:border-slate-800">
                    {(reportType === 'daily' || reportType === 'monthly') && (
                      <>
                        <th className="py-3 px-4">Date</th>
                        <th className="py-3 px-4">Student ID</th>
                        <th className="py-3 px-4">Student Name</th>
                        <th className="py-3 px-4">Class & Sec</th>
                        <th className="py-3 px-4">Status</th>
                      </>
                    )}

                    {(reportType === 'class' || reportType === 'percentage') && (
                      <>
                        <th className="py-3 px-4">Class Name</th>
                        <th className="py-3 px-4">Total Students</th>
                        <th className="py-3 px-4">Total Logs</th>
                        <th className="py-3 px-4">Present</th>
                        <th className="py-3 px-4">Absent</th>
                        <th className="py-3 px-4">Attendance Rate</th>
                      </>
                    )}

                    {reportType === 'student' && (
                      <>
                        <th className="py-3 px-4">Date</th>
                        <th className="py-3 px-4">Class</th>
                        <th className="py-3 px-4">Section</th>
                        <th className="py-3 px-4">Status</th>
                      </>
                    )}
                  </tr>
                </thead>

                <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60 font-medium">
                  {/* Render Daily / Monthly Records */}
                  {(reportType === 'daily' || reportType === 'monthly') &&
                    (reportData.records || []).slice(0, 100).map((r: any) => (
                      <tr key={r.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                        <td className="py-2.5 px-4 font-bold">{r.date}</td>
                        <td className="py-2.5 px-4 font-mono text-blue-600">{r.studentId}</td>
                        <td className="py-2.5 px-4 font-bold text-slate-900 dark:text-slate-100">{r.studentName}</td>
                        <td className="py-2.5 px-4">{r.class} ({r.section})</td>
                        <td className="py-2.5 px-4">
                          <span className={`px-2 py-0.5 rounded font-bold text-[11px] ${
                            r.status === 'Present' ? 'bg-emerald-100 text-emerald-700' : 'bg-rose-100 text-rose-700'
                          }`}>
                            {r.status}
                          </span>
                        </td>
                      </tr>
                    ))}

                  {/* Render Class / Percentage Breakdown */}
                  {(reportType === 'class' || reportType === 'percentage') &&
                    (reportData.report || []).map((c: any) => (
                      <tr key={c.className} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                        <td className="py-3 px-4 font-bold text-slate-900 dark:text-slate-100">{c.className}</td>
                        <td className="py-3 px-4">{c.totalStudents}</td>
                        <td className="py-3 px-4">{c.totalRecords}</td>
                        <td className="py-3 px-4 font-bold text-emerald-600">{c.presentCount}</td>
                        <td className="py-3 px-4 font-bold text-rose-600">{c.absentCount}</td>
                        <td className="py-3 px-4">
                          <span className="font-extrabold text-blue-600 dark:text-blue-400">{c.percentage}%</span>
                        </td>
                      </tr>
                    ))}

                  {/* Render Student Specific Records */}
                  {reportType === 'student' &&
                    (reportData.report?.records || []).map((r: any) => (
                      <tr key={r.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                        <td className="py-2.5 px-4 font-bold">{r.date}</td>
                        <td className="py-2.5 px-4">{r.class}</td>
                        <td className="py-2.5 px-4">{r.section}</td>
                        <td className="py-2.5 px-4">
                          <span className={`px-2 py-0.5 rounded font-bold text-[11px] ${
                            r.status === 'Present' ? 'bg-emerald-100 text-emerald-700' : 'bg-rose-100 text-rose-700'
                          }`}>
                            {r.status}
                          </span>
                        </td>
                      </tr>
                    ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
