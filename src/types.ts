export type AttendanceStatus = 'Present' | 'Absent' | 'Late' | 'Leave';

export interface Student {
  id: string; // Database internal key or UUID
  studentId: string; // Unique human-readable Student ID e.g., STU1001
  rollNumber: number;
  fullName: string;
  class: string; // Class 1, Class 2, ... Class 12
  section: string; // A, B, C
  gender: 'Male' | 'Female' | 'Other';
  mobileNumber: string;
  parentName: string;
  parentPhone: string;
  address: string;
  photo?: string;
  createdAt: string;
}

export interface AttendanceRecord {
  id: string;
  studentId: string; // References Student.studentId
  studentName?: string;
  rollNumber?: number;
  class: string;
  section: string;
  date: string; // YYYY-MM-DD
  status: AttendanceStatus;
  remarks?: string;
  markedAt: string;
  updatedAt?: string;
}

export interface UserSession {
  username: string;
  name: string;
  role: 'admin';
  token: string;
}

export interface DashboardStats {
  totalStudents: number;
  todayAttendanceMarked: boolean;
  todayTotalMarked: number;
  presentCount: number;
  absentCount: number;
  lateCount: number;
  leaveCount: number;
  overallAttendancePercentage: number;
  todayAttendancePercentage: number;
  classWiseStats: Array<{
    className: string;
    total: number;
    present: number;
    absent: number;
    percentage: number;
  }>;
  recentLogs: Array<AttendanceRecord & { studentName: string; rollNumber: number }>;
  weeklyTrend: Array<{
    date: string;
    dayName: string;
    present: number;
    absent: number;
    percentage: number;
  }>;
}

export interface ClassSectionFilter {
  classVal: string;
  sectionVal: string;
}

export interface ReportFilter {
  type: 'daily' | 'weekly' | 'monthly' | 'student' | 'class' | 'percentage';
  date?: string;
  startDate?: string;
  endDate?: string;
  month?: string; // YYYY-MM
  classVal?: string;
  sectionVal?: string;
  studentId?: string;
}

export interface StudentReport {
  student: Student;
  totalDays: number;
  presentDays: number;
  absentDays: number;
  lateDays: number;
  leaveDays: number;
  percentage: number;
  records: AttendanceRecord[];
}

export interface ClassReportItem {
  className: string;
  totalStudents: number;
  totalRecords: number;
  presentCount: number;
  absentCount: number;
  lateCount: number;
  leaveCount: number;
  percentage: number;
}
