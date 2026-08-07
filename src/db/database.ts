import fs from 'fs';
import path from 'path';
import { Student, AttendanceRecord, DashboardStats, AttendanceStatus } from '../types.js';

interface DatabaseSchema {
  students: Student[];
  attendance: AttendanceRecord[];
}

const DB_DIR = path.join(process.cwd(), 'database');
const DB_FILE = path.join(DB_DIR, 'attendance_db.json');

// Sample names database for seed generation
const FIRST_NAMES_MALE = [
  'Aarav', 'Vivaan', 'Aditya', 'Vihaan', 'Arjun', 'Sai', 'Reyansh', 'Ayaan', 'Krishna', 'Ishaan',
  'Shaurya', 'Atharv', 'Kabir', 'Rudra', 'Ayan', 'Rohan', 'Dev', 'Karan', 'Rahul', 'Yash',
  'Vikram', 'Anish', 'Siddharth', 'Nikhil', 'Gautam', 'Kunal', 'Manish', 'Amit', 'Suresh', 'Deepak'
];

const FIRST_NAMES_FEMALE = [
  'Ananya', 'Diya', 'Aadhya', 'Pari', 'Anika', 'Navya', 'Angel', 'Avani', 'Myra', 'Saanvi',
  'Ira', 'Riya', 'Aarohi', 'Kavya', 'Sneha', 'Pooja', 'Neha', 'Priya', 'Meera', 'Ritu',
  'Tanvi', 'Shreya', 'Divya', 'Simran', 'Ishita', 'Swati', 'Aditi', 'Archana', 'Nandini', 'Shruti'
];

const LAST_NAMES = [
  'Sharma', 'Verma', 'Patel', 'Gupta', 'Singh', 'Kumar', 'Joshi', 'Mehta', 'Shah', 'Rao',
  'Reddy', 'Nair', 'Agarwal', 'Chowdhury', 'Mishra', 'Pandey', 'Bhat', 'Deshmukh', 'Kulkarni', 'Malhotra',
  'Saxena', 'Kapoor', 'Chawla', 'Bhasin', 'Bose', 'Dutta', 'Banerjee', 'Roy', 'Pillai', 'Srinivasan'
];

const CITIES_ADDRESSES = [
  '12 MG Road, Sector 14, Delhi',
  '45 Park Street, Block B, Kolkata',
  '88 Marine Drive, Mumbai',
  '102 Jubilee Hills, Hyderabad',
  '23 Indiranagar, 10th Main, Bengaluru',
  '67 Civil Lines, Jaipur',
  '15 GT Road, Kanpur',
  '34 Mall Road, Shimla',
  '78 Lake View Enclave, Ahmedabad',
  '90 VIP Road, Zirakpur, Chandigarh'
];

function getRandomItem<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

function getRandomDigits(len: number): string {
  let str = '';
  for (let i = 0; i < len; i++) {
    str += Math.floor(Math.random() * 10).toString();
  }
  return str;
}

class AttendanceDatabase {
  private data: DatabaseSchema = {
    students: [],
    attendance: []
  };

  constructor() {
    this.initDatabase();
  }

  private initDatabase() {
    try {
      if (!fs.existsSync(DB_DIR)) {
        fs.mkdirSync(DB_DIR, { recursive: true });
      }

      if (fs.existsSync(DB_FILE)) {
        const fileContent = fs.readFileSync(DB_FILE, 'utf-8');
        this.data = JSON.parse(fileContent);
      } else {
        this.seedDatabase();
      }

      const hasSaturdayRecords = this.data.attendance && this.data.attendance.some(a => {
        const d = new Date(a.date + 'T00:00:00');
        return d.getDay() === 6;
      });

      if (!this.data.students || this.data.students.length !== 600 || !hasSaturdayRecords) {
        this.seedDatabase();
      }
    } catch (err) {
      console.error('Database initialization error, creating fresh state:', err);
      this.seedDatabase();
    }
  }

  private save() {
    try {
      if (!fs.existsSync(DB_DIR)) {
        fs.mkdirSync(DB_DIR, { recursive: true });
      }
      fs.writeFileSync(DB_FILE, JSON.stringify(this.data, null, 2), 'utf-8');
    } catch (err) {
      console.error('Failed to write to DB file:', err);
    }
  }

  public seedDatabase() {
    console.log('🌱 Seeding database with 600 students (50 per class 1..12) and complete attendance history...');
    const students: Student[] = [];
    let currentIdNum = 1001;

    // Seed 12 Classes (Class 1 to Class 12) with exactly 50 students each (600 total)
    for (let c = 1; c <= 12; c++) {
      const className = `Class ${c}`;
      // Each class has 50 students: Roll 1..25 in Section A, Roll 26..50 in Section B
      for (let roll = 1; roll <= 50; roll++) {
        const section = roll <= 25 ? 'A' : 'B';
        const isMale = Math.random() > 0.48;
        const firstName = isMale ? getRandomItem(FIRST_NAMES_MALE) : getRandomItem(FIRST_NAMES_FEMALE);
        const lastName = getRandomItem(LAST_NAMES);
        const gender = isMale ? 'Male' : 'Female';
        const studentId = `STU${currentIdNum++}`;

        const parentLastName = Math.random() > 0.2 ? lastName : getRandomItem(LAST_NAMES);
        const parentFirstName = isMale ? getRandomItem(FIRST_NAMES_MALE) : getRandomItem(FIRST_NAMES_FEMALE);

        const student: Student = {
          id: `std_${c}_${roll}_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
          studentId,
          rollNumber: roll,
          fullName: `${firstName} ${lastName}`,
          class: className,
          section,
          gender,
          mobileNumber: `98${getRandomDigits(8)}`,
          parentName: `${parentFirstName} ${parentLastName}`,
          parentPhone: `91${getRandomDigits(8)}`,
          address: getRandomItem(CITIES_ADDRESSES),
          photo: `https://api.dicebear.com/7.x/bottts/svg?seed=${studentId}`,
          createdAt: new Date(Date.now() - Math.floor(Math.random() * 120 * 86400000)).toISOString().split('T')[0]
        };

        students.push(student);
      }
    }

    this.data.students = students;

    // Seed Attendance for past 20 school days (~1 month of historical attendance)
    const attendance: AttendanceRecord[] = [];
    const today = new Date();
    let daysAdded = 0;
    let dayOffset = 0;

    while (daysAdded < 20) {
      const targetDate = new Date(today);
      targetDate.setDate(today.getDate() - dayOffset);
      dayOffset++;

      const dayOfWeek = targetDate.getDay();
      // Skip Sunday (0). Saturday (6) is an active school day!
      if (dayOfWeek === 0) continue;

      const dateStr = targetDate.toISOString().split('T')[0];

      // Mark attendance for all 600 students for this date
      students.forEach(student => {
        // Attendance probability: ~85% Present, 9% Absent, 4% Late, 2% Leave
        const rand = Math.random();
        let status: AttendanceStatus = 'Present';
        if (rand > 0.98) status = 'Leave';
        else if (rand > 0.94) status = 'Late';
        else if (rand > 0.85) status = 'Absent';

        attendance.push({
          id: `att_${student.studentId}_${dateStr}`,
          studentId: student.studentId,
          studentName: student.fullName,
          rollNumber: student.rollNumber,
          class: student.class,
          section: student.section,
          date: dateStr,
          status,
          markedAt: new Date(targetDate.setHours(8, 30 + Math.floor(Math.random() * 30))).toISOString()
        });
      });

      daysAdded++;
    }

    this.data.attendance = attendance;
    this.save();
    console.log(`✅ Seeded ${students.length} students (50 per class) and ${attendance.length} attendance records successfully.`);
  }

  // --- Student CRUD Operations ---

  public getStudents(params: {
    q?: string;
    classVal?: string;
    sectionVal?: string;
    genderVal?: string;
    page?: number;
    limit?: number;
    sortBy?: string;
    sortOrder?: 'asc' | 'desc';
  }) {
    let list = [...this.data.students];

    // Class filter
    if (params.classVal && params.classVal !== 'ALL') {
      list = list.filter(s => s.class === params.classVal);
    }

    // Section filter
    if (params.sectionVal && params.sectionVal !== 'ALL') {
      list = list.filter(s => s.section === params.sectionVal);
    }

    // Gender filter
    if (params.genderVal && params.genderVal !== 'ALL') {
      list = list.filter(s => s.gender === params.genderVal);
    }

    // Search query (Live search for Name, Roll Number, Student ID, Mobile Number)
    if (params.q && params.q.trim() !== '') {
      const qLower = params.q.trim().toLowerCase();
      list = list.filter(s =>
        s.fullName.toLowerCase().includes(qLower) ||
        s.studentId.toLowerCase().includes(qLower) ||
        s.rollNumber.toString().includes(qLower) ||
        s.mobileNumber.includes(qLower) ||
        s.parentName.toLowerCase().includes(qLower) ||
        s.parentPhone.includes(qLower)
      );
    }

    // Sort
    const sortBy = params.sortBy || 'rollNumber';
    const sortOrder = params.sortOrder || 'asc';

    list.sort((a, b) => {
      let valA: any = a[sortBy as keyof Student];
      let valB: any = b[sortBy as keyof Student];

      if (typeof valA === 'string') {
        valA = valA.toLowerCase();
        valB = valB.toLowerCase();
      }

      if (valA < valB) return sortOrder === 'asc' ? -1 : 1;
      if (valA > valB) return sortOrder === 'asc' ? 1 : -1;
      return 0;
    });

    const total = list.length;
    const page = params.page || 1;
    const limit = params.limit || 50;
    const startIndex = (page - 1) * limit;
    const paginated = list.slice(startIndex, startIndex + limit);

    return {
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
      students: paginated
    };
  }

  public getStudentByStudentId(studentId: string): Student | undefined {
    return this.data.students.find(s => s.studentId === studentId || s.id === studentId);
  }

  public addStudent(studentData: Omit<Student, 'id' | 'createdAt'>): { success: boolean; student?: Student; message?: string } {
    // Check if student ID already exists
    const existingId = this.data.students.find(s => s.studentId.toLowerCase() === studentData.studentId.toLowerCase());
    if (existingId) {
      return { success: false, message: `Student ID "${studentData.studentId}" is already registered!` };
    }

    // Check duplicate roll number in same class & section
    const existingRoll = this.data.students.find(s =>
      s.class === studentData.class &&
      s.section === studentData.section &&
      s.rollNumber === Number(studentData.rollNumber)
    );
    if (existingRoll) {
      return { success: false, message: `Roll Number ${studentData.rollNumber} already exists in ${studentData.class} Section ${studentData.section} (${existingRoll.fullName})!` };
    }

    const newStudent: Student = {
      ...studentData,
      id: `std_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
      rollNumber: Number(studentData.rollNumber),
      photo: studentData.photo || `https://api.dicebear.com/7.x/bottts/svg?seed=${studentData.studentId}`,
      createdAt: new Date().toISOString().split('T')[0]
    };

    this.data.students.unshift(newStudent);
    this.save();
    return { success: true, student: newStudent };
  }

  public updateStudent(id: string, updateData: Partial<Student>): { success: boolean; student?: Student; message?: string } {
    const index = this.data.students.findIndex(s => s.id === id || s.studentId === id);
    if (index === -1) {
      return { success: false, message: 'Student not found' };
    }

    const current = this.data.students[index];

    // If student ID changed, verify uniqueness
    if (updateData.studentId && updateData.studentId !== current.studentId) {
      const duplicate = this.data.students.find(s => s.studentId === updateData.studentId && s.id !== current.id);
      if (duplicate) {
        return { success: false, message: `Student ID "${updateData.studentId}" is already taken!` };
      }
    }

    // If class/section/roll changed, check duplicate roll number
    const targetClass = updateData.class || current.class;
    const targetSection = updateData.section || current.section;
    const targetRoll = updateData.rollNumber !== undefined ? Number(updateData.rollNumber) : current.rollNumber;

    const rollDuplicate = this.data.students.find(s =>
      s.id !== current.id &&
      s.class === targetClass &&
      s.section === targetSection &&
      s.rollNumber === targetRoll
    );

    if (rollDuplicate) {
      return { success: false, message: `Roll Number ${targetRoll} already exists in ${targetClass} Section ${targetSection}!` };
    }

    const updatedStudent: Student = {
      ...current,
      ...updateData,
      rollNumber: targetRoll
    };

    this.data.students[index] = updatedStudent;
    this.save();
    return { success: true, student: updatedStudent };
  }

  public deleteStudent(id: string): { success: boolean; message?: string } {
    const initialLen = this.data.students.length;
    const student = this.data.students.find(s => s.id === id || s.studentId === id);
    if (!student) {
      return { success: false, message: 'Student not found' };
    }

    this.data.students = this.data.students.filter(s => s.id !== student.id && s.studentId !== student.studentId);
    // Also remove associated attendance logs
    this.data.attendance = this.data.attendance.filter(a => a.studentId !== student.studentId);

    this.save();
    return { success: true, message: `Student ${student.fullName} deleted successfully.` };
  }

  // --- Attendance Operations ---

  public getAttendance(params: {
    date?: string;
    startDate?: string;
    endDate?: string;
    classVal?: string;
    sectionVal?: string;
    studentId?: string;
    month?: string; // YYYY-MM
  }) {
    let records = [...this.data.attendance];

    if (params.date) {
      records = records.filter(r => r.date === params.date);
    }

    if (params.startDate) {
      records = records.filter(r => r.date >= params.startDate!);
    }

    if (params.endDate) {
      records = records.filter(r => r.date <= params.endDate!);
    }

    if (params.classVal && params.classVal !== 'ALL') {
      records = records.filter(r => r.class === params.classVal);
    }

    if (params.sectionVal && params.sectionVal !== 'ALL') {
      records = records.filter(r => r.section === params.sectionVal);
    }

    if (params.studentId) {
      records = records.filter(r => r.studentId === params.studentId);
    }

    if (params.month) {
      records = records.filter(r => r.date.startsWith(params.month));
    }

    // Attach student name and roll number if missing
    return records.map(r => {
      const st = this.data.students.find(s => s.studentId === r.studentId);
      return {
        ...r,
        studentName: r.studentName || st?.fullName || 'Unknown Student',
        rollNumber: r.rollNumber || st?.rollNumber || 0
      };
    });
  }

  public saveBulkAttendance(payload: {
    date: string;
    classVal: string;
    sectionVal: string;
    records: Array<{
      studentId: string;
      status: AttendanceStatus;
      remarks?: string;
    }>;
  }): { success: boolean; count: number; updated: boolean; message: string } {
    const { date, classVal, sectionVal, records } = payload;
    let updatedCount = 0;
    let newCount = 0;

    // Check if attendance for this date + class + section already exists
    const existingForDay = this.data.attendance.filter(r =>
      r.date === date && r.class === classVal && r.section === sectionVal
    );

    const isUpdate = existingForDay.length > 0;

    records.forEach(item => {
      const student = this.getStudentByStudentId(item.studentId);
      if (!student) return;

      const existingIndex = this.data.attendance.findIndex(
        r => r.studentId === item.studentId && r.date === date
      );

      if (existingIndex !== -1) {
        // Prevent duplicate - update existing record
        this.data.attendance[existingIndex] = {
          ...this.data.attendance[existingIndex],
          status: item.status,
          remarks: item.remarks || '',
          updatedAt: new Date().toISOString()
        };
        updatedCount++;
      } else {
        // Add new record
        const newRecord: AttendanceRecord = {
          id: `att_${student.studentId}_${date}`,
          studentId: student.studentId,
          studentName: student.fullName,
          rollNumber: student.rollNumber,
          class: classVal,
          section: sectionVal,
          date,
          status: item.status,
          remarks: item.remarks || '',
          markedAt: new Date().toISOString()
        };
        this.data.attendance.push(newRecord);
        newCount++;
      }
    });

    this.save();

    return {
      success: true,
      count: isUpdate ? updatedCount : newCount,
      updated: isUpdate,
      message: isUpdate
        ? `Attendance updated for ${classVal} (${sectionVal}) on ${date}`
        : `Attendance saved for ${newCount} students in ${classVal} (${sectionVal}) on ${date}`
    };
  }

  public updateSingleAttendanceRecord(id: string, status: AttendanceStatus, remarks?: string) {
    const record = this.data.attendance.find(r => r.id === id);
    if (!record) {
      return { success: false, message: 'Attendance record not found' };
    }

    record.status = status;
    if (remarks !== undefined) record.remarks = remarks;
    record.updatedAt = new Date().toISOString();

    this.save();
    return { success: true, record };
  }

  // --- Dashboard & Analytical Reports ---

  public getDashboardStats(): DashboardStats {
    const totalStudents = this.data.students.length;
    const today = new Date().toISOString().split('T')[0];

    const todayRecords = this.data.attendance.filter(r => r.date === today);
    const todayAttendanceMarked = todayRecords.length > 0;

    let presentCount = 0;
    let absentCount = 0;
    let lateCount = 0;
    let leaveCount = 0;

    todayRecords.forEach(r => {
      if (r.status === 'Present') presentCount++;
      else if (r.status === 'Absent') absentCount++;
      else if (r.status === 'Late') lateCount++;
      else if (r.status === 'Leave') leaveCount++;
    });

    // Overall attendance percentage across all logged attendance
    const totalAllRecords = this.data.attendance.length;
    const totalAllPresent = this.data.attendance.filter(r => r.status === 'Present' || r.status === 'Late').length;
    const overallAttendancePercentage = totalAllRecords > 0
      ? Math.round((totalAllPresent / totalAllRecords) * 1000) / 10
      : 0;

    const todayAttendancePercentage = todayRecords.length > 0
      ? Math.round(((presentCount + lateCount) / todayRecords.length) * 1000) / 10
      : 0;

    // Class-wise breakdown for today (or latest date if today not marked)
    const activeDate = todayAttendanceMarked ? today : (this.getLatestAttendanceDate() || today);
    const activeRecords = this.data.attendance.filter(r => r.date === activeDate);

    const classWiseStatsMap: { [className: string]: { total: number; present: number; absent: number } } = {};

    for (let c = 1; c <= 12; c++) {
      const cName = `Class ${c}`;
      const classStudentsCount = this.data.students.filter(s => s.class === cName).length;      const classRecs = activeRecords.filter(r => r.class === cName);
      const classPresent = classRecs.filter(r => r.status === 'Present' || r.status === 'Late').length;
      const classAbsent = classRecs.filter(r => r.status === 'Absent').length;

      classWiseStatsMap[cName] = {
        total: classStudentsCount,
        present: classPresent,
        absent: classAbsent
      };
    }

    const classWiseStats = Object.keys(classWiseStatsMap).map(cName => {
      const item = classWiseStatsMap[cName];
      const percentage = item.total > 0 ? Math.round((item.present / item.total) * 100) : 0;
      return {
        className: cName,
        total: item.total,
        present: item.present,
        absent: item.absent,
        percentage
      };
    });

    // Recent 10 activity logs
    const recentLogs = [...this.data.attendance]
      .sort((a, b) => new Date(b.markedAt || b.date).getTime() - new Date(a.markedAt || a.date).getTime())
      .slice(0, 10)
      .map(r => {
        const student = this.getStudentByStudentId(r.studentId);
        return {
          ...r,
          studentName: student?.fullName || r.studentName || 'Student',
          rollNumber: student?.rollNumber || r.rollNumber || 0
        };
      });

    // Weekly Trend (Past 7 dates)
    const uniqueDates = Array.from(new Set(this.data.attendance.map(r => r.date)))
      .sort()
      .slice(-7);

    const weeklyTrend = uniqueDates.map(dStr => {
      const dayRecs = this.data.attendance.filter(r => r.date === dStr);
      const p = dayRecs.filter(r => r.status === 'Present' || r.status === 'Late').length;
      const a = dayRecs.filter(r => r.status === 'Absent').length;
      const pct = dayRecs.length > 0 ? Math.round((p / dayRecs.length) * 100) : 0;
      const dateObj = new Date(dStr + 'T00:00:00');
      const dayName = dateObj.toLocaleDateString('en-US', { weekday: 'short' });

      return {
        date: dStr,
        dayName,
        present: p,
        absent: a,
        percentage: pct
      };
    });

    return {
      totalStudents,
      todayAttendanceMarked,
      todayTotalMarked: todayRecords.length,
      presentCount,
      absentCount,
      lateCount,
      leaveCount,
      overallAttendancePercentage,
      todayAttendancePercentage,
      classWiseStats,
      recentLogs,
      weeklyTrend
    };
  }

  private getLatestAttendanceDate(): string | null {
    if (this.data.attendance.length === 0) return null;
    const dates = this.data.attendance.map(r => r.date).sort();
    return dates[dates.length - 1];
  }

  // --- Reports Generator ---

  public getStudentReport(studentId: string, filterMonth?: string, startDate?: string, endDate?: string) {
    const student = this.getStudentByStudentId(studentId);
    if (!student) return null;

    let allRecords = this.data.attendance
      .filter(r => r.studentId === student.studentId)
      .sort((a, b) => b.date.localeCompare(a.date));

    let records = [...allRecords];

    if (filterMonth) {
      records = records.filter(r => r.date.startsWith(filterMonth));
    }
    if (startDate) {
      records = records.filter(r => r.date >= startDate);
    }
    if (endDate) {
      records = records.filter(r => r.date <= endDate);
    }

    const totalDays = records.length;
    const presentRecords = records.filter(r => r.status === 'Present');
    const absentRecords = records.filter(r => r.status === 'Absent');
    const lateRecords = records.filter(r => r.status === 'Late');
    const leaveRecords = records.filter(r => r.status === 'Leave');

    const presentDays = presentRecords.length;
    const absentDays = absentRecords.length;
    const lateDays = lateRecords.length;
    const leaveDays = leaveRecords.length;

    const percentage = totalDays > 0 ? Math.round(((presentDays + lateDays) / totalDays) * 1000) / 10 : 0;

    // Categorized lists of dates
    const presentDates = presentRecords.map(r => r.date);
    const absentDates = absentRecords.map(r => r.date);
    const lateDates = lateRecords.map(r => r.date);
    const leaveDates = leaveRecords.map(r => r.date);

    // Group all history by month (e.g. "2026-08")
    const monthlyMap: { [monthKey: string]: { total: number; present: number; absent: number; late: number; leave: number; percentage: number; records: AttendanceRecord[] } } = {};

    allRecords.forEach(rec => {
      const monthKey = rec.date.slice(0, 7);
      if (!monthlyMap[monthKey]) {
        monthlyMap[monthKey] = { total: 0, present: 0, absent: 0, late: 0, leave: 0, percentage: 0, records: [] };
      }
      monthlyMap[monthKey].total++;
      if (rec.status === 'Present') monthlyMap[monthKey].present++;
      else if (rec.status === 'Absent') monthlyMap[monthKey].absent++;
      else if (rec.status === 'Late') monthlyMap[monthKey].late++;
      else if (rec.status === 'Leave') monthlyMap[monthKey].leave++;

      monthlyMap[monthKey].records.push(rec);
    });

    Object.keys(monthlyMap).forEach(mKey => {
      const mData = monthlyMap[mKey];
      mData.percentage = mData.total > 0 ? Math.round(((mData.present + mData.late) / mData.total) * 1000) / 10 : 0;
    });

    return {
      student,
      totalDays,
      presentDays,
      absentDays,
      lateDays,
      leaveDays,
      percentage,
      presentDates,
      absentDates,
      lateDates,
      leaveDates,
      records,
      allRecords,
      monthlyBreakdown: monthlyMap
    };
  }

  public getClassWiseReport(classVal?: string) {
    const classesToProcess = classVal && classVal !== 'ALL'
      ? [classVal]
      : Array.from({ length: 12 }, (_, i) => `Class ${i + 1}`);

    return classesToProcess.map(cName => {
      const classStudents = this.data.students.filter(s => s.class === cName);
      const studentIds = new Set(classStudents.map(s => s.studentId));
      const classRecords = this.data.attendance.filter(r => r.class === cName || studentIds.has(r.studentId));

      const totalRecords = classRecords.length;
      const presentCount = classRecords.filter(r => r.status === 'Present').length;
      const absentCount = classRecords.filter(r => r.status === 'Absent').length;
      const lateCount = classRecords.filter(r => r.status === 'Late').length;
      const leaveCount = classRecords.filter(r => r.status === 'Leave').length;

      const percentage = totalRecords > 0 ? Math.round(((presentCount + lateCount) / totalRecords) * 1000) / 10 : 0;

      return {
        className: cName,
        totalStudents: classStudents.length,
        totalRecords,
        presentCount,
        absentCount,
        lateCount,
        leaveCount,
        percentage
      };
    });
  }
}

export const db = new AttendanceDatabase();
