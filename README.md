# AttendTrack - School Attendance Management System

**AttendTrack** is a full-stack, enterprise-grade School Attendance Management System designed to handle 600+ students across 12 classes (Class 1 to Class 12, Sections A & B) with full attendance history, analytics, custom reports, and administrative management.

---

## 🌟 Key Features

1. **AttendTrack Dashboard**:
   - Total Students (600 Students across Class 1..12).
   - Daily Attendance Marked counter.
   - Present & Absent Counters & Attendance Percentage.
   - **Weekly Attendance Trend Chart**: 7-day attendance distribution (Monday, Tuesday, Wednesday, Thursday, Friday, Saturday, Sunday).
   - Attendance Distribution Pie Chart (Present, Absent, Late, Leave).
   - Class-wise Attendance Performance breakdown.
   - Recent Activity Log.

2. **Student Directory**:
   - 600 pre-seeded students with Roll Numbers, Photos, Classes, Sections, Parent Information, and Contact Numbers.
   - Search by Name, Student ID, or Roll Number.
   - Filter by Class and Section.
   - Add new students, edit existing student profiles, or delete student records.

3. **Daily Attendance Marking Module**:
   - Select Class (Class 1..12), Section (A / B), and Date.
   - Fast bulk attendance actions: "Mark All Present" or "Mark All Absent".
   - Individual student status toggle: Present, Absent, Late, Leave with custom remarks.
   - One-click attendance save & lock.

4. **Attendance History Logs**:
   - Filter logs by Date, Class, Section, or Student ID.
   - Inline single-record attendance status editor for administrators.
   - One-click PDF Export, Excel Export, and Print formatted log sheet.

5. **Analytical Reports**:
   - Daily Report, Monthly Report, Date Range Report, Class-wise Summary, Percentage Ranking, and Student-wise Attendance History.
   - Categorized attendance dates (Present, Absent, Late, Leave).
   - Monthly trend breakdown with visual progress meters.

6. **Student Profile Drawer**:
   - Complete contact, parent, and registration metadata.
   - Individual PDF and Excel report generation.

---

## 🛠 Tech Stack

- **Frontend**: React 18, Vite, Tailwind CSS, Lucide React Icons, Recharts Data Visualization.
- **Backend**: Express.js, Node.js, JSON-backed Database with auto-seeding.
- **Exports**: `jspdf`, `jspdf-autotable`, `xlsx` (SheetJS).

---

## 👤 Default Credentials

- **Username**: `admin`
- **Password**: `admin123`
