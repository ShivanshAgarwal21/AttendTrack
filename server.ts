import express, { Request, Response, NextFunction } from 'express';
import path from 'path';
import { createServer as createViteServer } from 'vite';
import { db } from './src/db/database.js';

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json({ limit: '10mb' }));
  app.use(express.urlencoded({ extended: true, limit: '10mb' }));

  // In-memory active tokens for session verification
  const validTokens = new Set<string>();
  // Initial default admin token
  validTokens.add('admin_token_default_session_123');

  // Middleware: Auth guard helper
  const requireAuth = (req: Request, res: Response, next: NextFunction) => {
    const authHeader = req.headers.authorization;
    if (!authHeader) {
      res.status(401).json({ success: false, message: 'Unauthorized access. Please login first.' });
      return;
    }
    const token = authHeader.replace('Bearer ', '').trim();
    if (!validTokens.has(token)) {
      res.status(401).json({ success: false, message: 'Session expired or invalid token.' });
      return;
    }
    next();
  };

  // ================= API ROUTES =================

  // Health check
  app.get('/api/health', (req: Request, res: Response) => {
    res.json({ status: 'ok', app: 'AttendTrack - School Attendance Management System', timestamp: new Date().toISOString() });
  });

  // Auth: Login (Username: admin, Password: admin123)
  app.post('/api/login', (req: Request, res: Response) => {
    const { username, password } = req.body;
    if (username === 'admin' && password === 'admin123') {
      const token = `admin_token_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`;
      validTokens.add(token);
      res.json({
        success: true,
        message: 'Login successful! Welcome back Administrator.',
        session: {
          username: 'admin',
          name: 'School Administrator',
          role: 'admin',
          token
        }
      });
    } else {
      res.status(401).json({
        success: false,
        message: 'Invalid Username or Password! (Hint: admin / admin123)'
      });
    }
  });

  // Auth: Logout
  app.post('/api/logout', (req: Request, res: Response) => {
    const authHeader = req.headers.authorization;
    if (authHeader) {
      const token = authHeader.replace('Bearer ', '').trim();
      validTokens.delete(token);
    }
    res.json({ success: true, message: 'Logged out successfully.' });
  });

  // Auth: Verify token
  app.get('/api/auth/me', (req: Request, res: Response) => {
    const authHeader = req.headers.authorization;
    if (authHeader) {
      const token = authHeader.replace('Bearer ', '').trim();
      if (validTokens.has(token)) {
        res.json({
          success: true,
          session: {
            username: 'admin',
            name: 'School Administrator',
            role: 'admin',
            token
          }
        });
        return;
      }
    }
    res.status(401).json({ success: false, message: 'Not authenticated' });
  });

  // Students: GET list with live search, filters, pagination, sorting
  app.get('/api/students', (req: Request, res: Response) => {
    try {
      const { q, classVal, sectionVal, genderVal, page, limit, sortBy, sortOrder } = req.query;
      const result = db.getStudents({
        q: q ? String(q) : undefined,
        classVal: classVal ? String(classVal) : undefined,
        sectionVal: sectionVal ? String(sectionVal) : undefined,
        genderVal: genderVal ? String(genderVal) : undefined,
        page: page ? Number(page) : 1,
        limit: limit ? Number(limit) : 50,
        sortBy: sortBy ? String(sortBy) : 'rollNumber',
        sortOrder: (sortOrder === 'desc' ? 'desc' : 'asc')
      });
      res.json({ success: true, ...result });
    } catch (err: any) {
      res.status(500).json({ success: false, message: err.message || 'Error fetching students' });
    }
  });

  // Students: GET single student by ID
  app.get('/api/students/:id', (req: Request, res: Response) => {
    const student = db.getStudentByStudentId(req.params.id);
    if (!student) {
      res.status(404).json({ success: false, message: 'Student not found' });
      return;
    }
    res.json({ success: true, student });
  });

  // Students: POST add student
  app.post('/api/students', requireAuth, (req: Request, res: Response) => {
    try {
      const { studentId, rollNumber, fullName, class: className, section, gender, mobileNumber, parentName, parentPhone, address, photo } = req.body;

      if (!studentId || !rollNumber || !fullName || !className || !section) {
        res.status(400).json({ success: false, message: 'Required fields missing: Student ID, Roll Number, Full Name, Class, and Section are mandatory.' });
        return;
      }

      const result = db.addStudent({
        studentId: String(studentId).trim(),
        rollNumber: Number(rollNumber),
        fullName: String(fullName).trim(),
        class: String(className).trim(),
        section: String(section).trim(),
        gender: gender || 'Male',
        mobileNumber: mobileNumber || '',
        parentName: parentName || '',
        parentPhone: parentPhone || '',
        address: address || '',
        photo
      });

      if (!result.success) {
        res.status(400).json(result);
        return;
      }

      res.status(201).json(result);
    } catch (err: any) {
      res.status(500).json({ success: false, message: err.message || 'Error adding student' });
    }
  });

  // Students: PUT update student
  app.put('/api/students/:id', requireAuth, (req: Request, res: Response) => {
    try {
      const result = db.updateStudent(req.params.id, req.body);
      if (!result.success) {
        res.status(400).json(result);
        return;
      }
      res.json(result);
    } catch (err: any) {
      res.status(500).json({ success: false, message: err.message || 'Error updating student' });
    }
  });

  // Students: DELETE student
  app.delete('/api/students/:id', requireAuth, (req: Request, res: Response) => {
    try {
      const result = db.deleteStudent(req.params.id);
      if (!result.success) {
        res.status(404).json(result);
        return;
      }
      res.json(result);
    } catch (err: any) {
      res.status(500).json({ success: false, message: err.message || 'Error deleting student' });
    }
  });

  // Attendance: GET attendance logs
  app.get('/api/attendance', (req: Request, res: Response) => {
    try {
      const { date, startDate, endDate, classVal, sectionVal, studentId, month } = req.query;
      const records = db.getAttendance({
        date: date ? String(date) : undefined,
        startDate: startDate ? String(startDate) : undefined,
        endDate: endDate ? String(endDate) : undefined,
        classVal: classVal ? String(classVal) : undefined,
        sectionVal: sectionVal ? String(sectionVal) : undefined,
        studentId: studentId ? String(studentId) : undefined,
        month: month ? String(month) : undefined
      });
      res.json({ success: true, total: records.length, records });
    } catch (err: any) {
      res.status(500).json({ success: false, message: err.message || 'Error fetching attendance' });
    }
  });

  // Attendance: POST mark / save bulk attendance
  app.post('/api/attendance', requireAuth, (req: Request, res: Response) => {
    try {
      const { date, classVal, sectionVal, records } = req.body;

      if (!date || !classVal || !sectionVal || !Array.isArray(records)) {
        res.status(400).json({ success: false, message: 'Invalid payload! Date, Class, Section, and Records array are required.' });
        return;
      }

      const result = db.saveBulkAttendance({
        date,
        classVal,
        sectionVal,
        records
      });

      res.json(result);
    } catch (err: any) {
      res.status(500).json({ success: false, message: err.message || 'Error saving attendance' });
    }
  });

  // Attendance: PUT update individual record
  app.put('/api/attendance/:id', requireAuth, (req: Request, res: Response) => {
    try {
      const { status, remarks } = req.body;
      const result = db.updateSingleAttendanceRecord(req.params.id, status, remarks);
      if (!result.success) {
        res.status(404).json(result);
        return;
      }
      res.json(result);
    } catch (err: any) {
      res.status(500).json({ success: false, message: err.message || 'Error updating attendance record' });
    }
  });

  // Dashboard: GET aggregated statistics
  app.get('/api/dashboard/stats', (req: Request, res: Response) => {
    try {
      const stats = db.getDashboardStats();
      res.json({ success: true, stats });
    } catch (err: any) {
      res.status(500).json({ success: false, message: err.message || 'Error calculating stats' });
    }
  });

  // Reports: GET daily report
  app.get('/api/reports/daily', (req: Request, res: Response) => {
    try {
      const date = req.query.date ? String(req.query.date) : new Date().toISOString().split('T')[0];
      const classVal = req.query.classVal ? String(req.query.classVal) : 'ALL';
      const records = db.getAttendance({ date, classVal });

      const presentCount = records.filter(r => r.status === 'Present').length;
      const absentCount = records.filter(r => r.status === 'Absent').length;
      const lateCount = records.filter(r => r.status === 'Late').length;
      const leaveCount = records.filter(r => r.status === 'Leave').length;

      res.json({
        success: true,
        date,
        classVal,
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
    } catch (err: any) {
      res.status(500).json({ success: false, message: err.message });
    }
  });

  // Reports: GET monthly report
  app.get('/api/reports/monthly', (req: Request, res: Response) => {
    try {
      const month = req.query.month ? String(req.query.month) : new Date().toISOString().slice(0, 7);
      const classVal = req.query.classVal ? String(req.query.classVal) : 'ALL';
      const records = db.getAttendance({ month, classVal });

      const presentCount = records.filter(r => r.status === 'Present').length;
      const absentCount = records.filter(r => r.status === 'Absent').length;
      const lateCount = records.filter(r => r.status === 'Late').length;
      const leaveCount = records.filter(r => r.status === 'Leave').length;

      res.json({
        success: true,
        month,
        classVal,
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
    } catch (err: any) {
      res.status(500).json({ success: false, message: err.message });
    }
  });

  // Reports: GET student-wise report
  app.get('/api/reports/student/:id', (req: Request, res: Response) => {
    try {
      const { month, startDate, endDate } = req.query;
      const report = db.getStudentReport(
        req.params.id,
        month ? String(month) : undefined,
        startDate ? String(startDate) : undefined,
        endDate ? String(endDate) : undefined
      );
      if (!report) {
        res.status(404).json({ success: false, message: 'Student not found' });
        return;
      }
      res.json({ success: true, report });
    } catch (err: any) {
      res.status(500).json({ success: false, message: err.message });
    }
  });

  // Reports: GET class-wise report
  app.get('/api/reports/class', (req: Request, res: Response) => {
    try {
      const classVal = req.query.classVal ? String(req.query.classVal) : 'ALL';
      const report = db.getClassWiseReport(classVal);
      res.json({ success: true, report });
    } catch (err: any) {
      res.status(500).json({ success: false, message: err.message });
    }
  });

  // Database Seed Endpoint
  app.post('/api/seed', requireAuth, (req: Request, res: Response) => {
    try {
      db.seedDatabase();
      res.json({ success: true, message: 'Database re-seeded with 600 students (50 per class 1..12) and fresh attendance logs!' });
    } catch (err: any) {
      res.status(500).json({ success: false, message: err.message || 'Error seeding database' });
    }
  });

  // ================= VITE / SERVING CONFIG =================

  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa'
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req: Request, res: Response) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`🚀 AttendTrack running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch(err => {
  console.error('Failed to start server:', err);
});
