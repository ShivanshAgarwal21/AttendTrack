import React, { useState, useEffect } from 'react';
import {
  CalendarCheck,
  Calendar,
  CheckCircle2,
  XCircle,
  Clock,
  UserCheck,
  UserX,
  Save,
  CheckCheck,
  AlertCircle,
  Sparkles,
  RefreshCw,
  Search
} from 'lucide-react';
import { Student, AttendanceStatus } from '../types.js';
import { useToast } from '../components/Toast.js';
import { useAuth } from '../context/AuthContext.js';

export const AttendancePage: React.FC = () => {
  const { session } = useAuth();
  const { showToast } = useToast();

  const [targetDate, setTargetDate] = useState(() => new Date().toISOString().split('T')[0]);
  const [targetClass, setTargetClass] = useState('Class 1');
  const [targetSection, setTargetSection] = useState('A');
  const [filterQuery, setFilterQuery] = useState('');

  const [students, setStudents] = useState<Student[]>([]);
  const [attendanceState, setAttendanceState] = useState<{ [studentId: string]: AttendanceStatus }>({});
  const [remarksState, setRemarksState] = useState<{ [studentId: string]: string }>({});

  const [isLoading, setIsLoading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [isExistingDateLog, setIsExistingDateLog] = useState(false);

  // Fetch students & existing attendance for chosen Date + Class + Section
  const loadClassAttendance = async () => {
    setIsLoading(true);
    try {
      // 1. Fetch matching students
      const stdRes = await fetch(`/api/students?classVal=${encodeURIComponent(targetClass)}&sectionVal=${encodeURIComponent(targetSection)}&limit=100`);
      const stdData = await stdRes.json();
      const loadedStudents: Student[] = stdData.students || [];

      setStudents(loadedStudents);

      // 2. Fetch existing logs for date + class + section
      const attRes = await fetch(`/api/attendance?date=${targetDate}&classVal=${encodeURIComponent(targetClass)}&sectionVal=${encodeURIComponent(targetSection)}`);
      const attData = await attRes.json();
      const existingLogs = attData.records || [];

      const initialStatusMap: { [sId: string]: AttendanceStatus } = {};
      const initialRemarksMap: { [sId: string]: string } = {};

      if (existingLogs.length > 0) {
        setIsExistingDateLog(true);
        existingLogs.forEach((rec: any) => {
          initialStatusMap[rec.studentId] = rec.status;
          initialRemarksMap[rec.studentId] = rec.remarks || '';
        });
      } else {
        setIsExistingDateLog(false);
      }

      // Default all un-marked students to Present
      loadedStudents.forEach(st => {
        if (!initialStatusMap[st.studentId]) {
          initialStatusMap[st.studentId] = 'Present';
        }
      });

      setAttendanceState(initialStatusMap);
      setRemarksState(initialRemarksMap);
    } catch (err) {
      showToast('Error loading attendance sheet', 'error');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadClassAttendance();
  }, [targetDate, targetClass, targetSection]);

  const handleSetStatus = (studentId: string, status: AttendanceStatus) => {
    setAttendanceState(prev => ({
      ...prev,
      [studentId]: status
    }));
  };

  const handleBulkMark = (status: AttendanceStatus) => {
    const updatedMap: { [sId: string]: AttendanceStatus } = {};
    students.forEach(st => {
      updatedMap[st.studentId] = status;
    });
    setAttendanceState(updatedMap);
    showToast(`Bulk marked all ${students.length} students as ${status}!`, 'info');
  };

  const handleSaveAttendance = async () => {
    if (students.length === 0) {
      showToast('No students to mark in selected Class & Section', 'error');
      return;
    }

    setIsSaving(true);
    try {
      const recordsPayload = students.map(st => ({
        studentId: st.studentId,
        status: attendanceState[st.studentId] || 'Present',
        remarks: remarksState[st.studentId] || ''
      }));

      const res = await fetch('/api/attendance', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${session?.token}`
        },
        body: JSON.stringify({
          date: targetDate,
          classVal: targetClass,
          sectionVal: targetSection,
          records: recordsPayload
        })
      });

      const data = await res.json();
      setIsSaving(false);

      if (data.success) {
        showToast(
          isExistingDateLog
            ? `Attendance records updated for ${targetClass} (${targetSection})!`
            : `Attendance saved successfully for ${recordsPayload.length} students!`,
          'success'
        );
        setIsExistingDateLog(true);
      } else {
        showToast(data.message || 'Failed to save attendance', 'error');
      }
    } catch (err) {
      setIsSaving(false);
      showToast('Error connecting to server to save attendance', 'error');
    }
  };

  // Filter list by student name or roll number search
  const filteredStudents = students.filter(st =>
    st.fullName.toLowerCase().includes(filterQuery.toLowerCase()) ||
    st.studentId.toLowerCase().includes(filterQuery.toLowerCase()) ||
    st.rollNumber.toString().includes(filterQuery)
  );

  // Status Summary Counts
  const presentCount = students.filter(st => (attendanceState[st.studentId] || 'Present') === 'Present').length;
  const absentCount = students.filter(st => attendanceState[st.studentId] === 'Absent').length;
  const lateCount = students.filter(st => attendanceState[st.studentId] === 'Late').length;
  const leaveCount = students.filter(st => attendanceState[st.studentId] === 'Leave').length;

  return (
    <div id="attendance-page-container" className="p-4 lg:p-8 space-y-6 max-w-7xl mx-auto">
      {/* Top Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 shadow-xs">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-100 tracking-tight flex items-center gap-2">
            <CalendarCheck className="w-7 h-7 text-blue-600" />
            <span>Mark Daily Attendance</span>
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1">
            Select Date, Class, and Section to log or update student attendance.
          </p>
        </div>

        <button
          id="save-attendance-btn"
          onClick={handleSaveAttendance}
          disabled={isSaving || students.length === 0}
          className="px-6 py-3 rounded-2xl bg-emerald-600 hover:bg-emerald-500 active:bg-emerald-700 text-white font-bold text-sm shadow-lg shadow-emerald-600/25 flex items-center justify-center gap-2 transition-all disabled:opacity-50"
        >
          <Save className="w-5 h-5" />
          <span>{isSaving ? 'Saving Sheet...' : isExistingDateLog ? 'Update Attendance' : 'Save Attendance'}</span>
        </button>
      </div>

      {/* Control Panel: Date, Class, Section Selectors */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-5 shadow-xs space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-3 lg:grid-cols-4 gap-4">
          {/* Select Date */}
          <div>
            <label htmlFor="attendance-date-input" className="block text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1 uppercase tracking-wider">
              Select Date
            </label>
            <input
              id="attendance-date-input"
              type="date"
              value={targetDate}
              onChange={e => setTargetDate(e.target.value)}
              className="w-full py-2.5 px-3.5 rounded-xl bg-slate-100 dark:bg-slate-800 border border-transparent focus:border-blue-500 text-slate-900 dark:text-slate-100 text-xs font-bold outline-none"
            />
          </div>

          {/* Select Class */}
          <div>
            <label htmlFor="attendance-class-select" className="block text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1 uppercase tracking-wider">
              Select Class
            </label>
            <select
              id="attendance-class-select"
              value={targetClass}
              onChange={e => setTargetClass(e.target.value)}
              className="w-full py-2.5 px-3.5 rounded-xl bg-slate-100 dark:bg-slate-800 border border-transparent focus:border-blue-500 text-slate-900 dark:text-slate-100 text-xs font-bold outline-none"
            >
              {Array.from({ length: 12 }, (_, i) => (
                <option key={i + 1} value={`Class ${i + 1}`}>Class {i + 1}</option>
              ))}
            </select>
          </div>

          {/* Select Section */}
          <div>
            <label htmlFor="attendance-section-select" className="block text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1 uppercase tracking-wider">
              Select Section
            </label>
            <select
              id="attendance-section-select"
              value={targetSection}
              onChange={e => setTargetSection(e.target.value)}
              className="w-full py-2.5 px-3.5 rounded-xl bg-slate-100 dark:bg-slate-800 border border-transparent focus:border-blue-500 text-slate-900 dark:text-slate-100 text-xs font-bold outline-none"
            >
              <option value="A">Section A</option>
              <option value="B">Section B</option>
              <option value="C">Section C</option>
            </select>
          </div>

          {/* Search inside class */}
          <div>
            <label htmlFor="attendance-search-student-input" className="block text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1 uppercase tracking-wider">
              Filter Student
            </label>
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-3" />
              <input
                id="attendance-search-student-input"
                type="text"
                value={filterQuery}
                onChange={e => setFilterQuery(e.target.value)}
                placeholder="Search name, roll..."
                className="w-full pl-9 pr-3 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 border border-transparent focus:border-blue-500 text-slate-900 dark:text-slate-100 text-xs outline-none"
              />
            </div>
          </div>
        </div>

        {/* Existing Log Warning / Info alert */}
        {isExistingDateLog && (
          <div className="p-3.5 rounded-xl bg-amber-50 dark:bg-amber-950/60 border border-amber-200 dark:border-amber-800 text-amber-900 dark:text-amber-200 text-xs font-medium flex items-center justify-between">
            <div className="flex items-center gap-2">
              <AlertCircle className="w-4 h-4 text-amber-600 shrink-0" />
              <span>
                Attendance for <strong>{targetClass} ({targetSection})</strong> on <strong>{targetDate}</strong> was already saved previously. You can edit and save changes safely.
              </span>
            </div>
          </div>
        )}

        {/* Bulk Action Shortcuts & Live Counts */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-3 border-t border-slate-100 dark:border-slate-800">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-bold text-slate-500 dark:text-slate-400 mr-1">Bulk Actions:</span>
            <button
              id="bulk-present-btn"
              onClick={() => handleBulkMark('Present')}
              className="px-3 py-1.5 rounded-xl bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-200 font-bold text-xs flex items-center gap-1.5 transition-colors"
            >
              <UserCheck className="w-3.5 h-3.5" />
              <span>Mark All Present</span>
            </button>
            <button
              id="bulk-absent-btn"
              onClick={() => handleBulkMark('Absent')}
              className="px-3 py-1.5 rounded-xl bg-rose-100 dark:bg-rose-950 text-rose-700 dark:text-rose-300 hover:bg-rose-200 font-bold text-xs flex items-center gap-1.5 transition-colors"
            >
              <UserX className="w-3.5 h-3.5" />
              <span>Mark All Absent</span>
            </button>
          </div>

          <div className="flex items-center gap-3 text-xs font-bold">
            <span className="text-emerald-600 dark:text-emerald-400">Present: {presentCount}</span>
            <span className="text-rose-600 dark:text-rose-400">Absent: {absentCount}</span>
            <span className="text-amber-600 dark:text-amber-400">Late: {lateCount}</span>
            <span className="text-purple-600 dark:text-purple-400">Leave: {leaveCount}</span>
          </div>
        </div>
      </div>

      {/* Student List Sheet */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl overflow-hidden shadow-xs">
        {isLoading ? (
          <div className="p-12 text-center text-slate-500">
            <RefreshCw className="w-6 h-6 animate-spin text-blue-600 mx-auto mb-2" />
            <p className="text-xs font-semibold">Loading class roster...</p>
          </div>
        ) : filteredStudents.length === 0 ? (
          <div className="p-12 text-center text-slate-500">
            <p className="text-base font-bold">No students found in {targetClass} ({targetSection}).</p>
            <p className="text-xs mt-1">Please select another class or add students to this section.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="bg-slate-50 dark:bg-slate-800/80 text-slate-500 dark:text-slate-400 font-semibold uppercase tracking-wider border-b border-slate-200 dark:border-slate-800">
                  <th className="py-3.5 px-4">Roll #</th>
                  <th className="py-3.5 px-4">Student ID</th>
                  <th className="py-3.5 px-4">Student Name</th>
                  <th className="py-3.5 px-4 text-center">Attendance Status</th>
                  <th className="py-3.5 px-4">Remarks / Notes</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60 font-medium">
                {filteredStudents.map(student => {
                  const currentStatus = attendanceState[student.studentId] || 'Present';
                  return (
                    <tr key={student.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors">
                      <td className="py-3 px-4 font-bold text-slate-700 dark:text-slate-300">
                        #{student.rollNumber}
                      </td>

                      <td className="py-3 px-4 font-mono font-semibold text-blue-600 dark:text-blue-400">
                        {student.studentId}
                      </td>

                      <td className="py-3 px-4">
                        <div className="flex items-center gap-2.5">
                          <img
                            src={student.photo || `https://api.dicebear.com/7.x/bottts/svg?seed=${student.studentId}`}
                            alt={student.fullName}
                            className="w-8 h-8 rounded-full bg-slate-100 dark:bg-slate-800 object-cover shrink-0"
                          />
                          <span className="font-bold text-slate-900 dark:text-slate-100 text-sm">
                            {student.fullName}
                          </span>
                        </div>
                      </td>

                      <td className="py-3 px-4">
                        <div className="flex items-center justify-center gap-1">
                          {/* Present Button */}
                          <button
                            id={`status-present-btn-${student.studentId}`}
                            type="button"
                            onClick={() => handleSetStatus(student.studentId, 'Present')}
                            className={`px-3 py-1.5 rounded-xl font-bold transition-all flex items-center gap-1 ${
                              currentStatus === 'Present'
                                ? 'bg-emerald-600 text-white shadow-xs'
                                : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:bg-emerald-100 dark:hover:bg-emerald-950/50'
                            }`}
                          >
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            <span>Present</span>
                          </button>

                          {/* Absent Button */}
                          <button
                            id={`status-absent-btn-${student.studentId}`}
                            type="button"
                            onClick={() => handleSetStatus(student.studentId, 'Absent')}
                            className={`px-3 py-1.5 rounded-xl font-bold transition-all flex items-center gap-1 ${
                              currentStatus === 'Absent'
                                ? 'bg-rose-600 text-white shadow-xs'
                                : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:bg-rose-100 dark:hover:bg-rose-950/50'
                            }`}
                          >
                            <XCircle className="w-3.5 h-3.5" />
                            <span>Absent</span>
                          </button>

                          {/* Late Button */}
                          <button
                            id={`status-late-btn-${student.studentId}`}
                            type="button"
                            onClick={() => handleSetStatus(student.studentId, 'Late')}
                            className={`px-2.5 py-1.5 rounded-xl font-bold transition-all flex items-center gap-1 ${
                              currentStatus === 'Late'
                                ? 'bg-amber-500 text-white shadow-xs'
                                : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:bg-amber-100'
                            }`}
                          >
                            <Clock className="w-3.5 h-3.5" />
                            <span>Late</span>
                          </button>

                          {/* Leave Button */}
                          <button
                            id={`status-leave-btn-${student.studentId}`}
                            type="button"
                            onClick={() => handleSetStatus(student.studentId, 'Leave')}
                            className={`px-2.5 py-1.5 rounded-xl font-bold transition-all ${
                              currentStatus === 'Leave'
                                ? 'bg-purple-600 text-white shadow-xs'
                                : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:bg-purple-100'
                            }`}
                          >
                            Leave
                          </button>
                        </div>
                      </td>

                      <td className="py-3 px-4">
                        <input
                          type="text"
                          value={remarksState[student.studentId] || ''}
                          onChange={e => setRemarksState({ ...remarksState, [student.studentId]: e.target.value })}
                          placeholder="Optional note..."
                          className="w-full py-1.5 px-2.5 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 text-xs outline-none focus:border-blue-500"
                        />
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
  );
};
