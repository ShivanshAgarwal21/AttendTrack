import React, { useState } from 'react';
import { AuthProvider, useAuth } from './context/AuthContext.js';
import { ThemeProvider } from './context/ThemeContext.js';
import { ToastProvider, useToast } from './components/Toast.js';
import { Sidebar } from './components/Sidebar.js';
import { Navbar } from './components/Navbar.js';
import { ConfirmModal } from './components/ConfirmModal.js';

// Pages
import { LoginPage } from './pages/LoginPage.js';
import { DashboardPage } from './pages/DashboardPage.js';
import { StudentsPage } from './pages/StudentsPage.js';
import { AttendancePage } from './pages/AttendancePage.js';
import { HistoryPage } from './pages/HistoryPage.js';
import { ReportsPage } from './pages/ReportsPage.js';
import { StudentProfilePage } from './pages/StudentProfilePage.js';

import { Student } from './types.js';

function MainApp() {
  const { isAuthenticated, session } = useAuth();
  const { showToast } = useToast();

  const [activeTab, setActiveTab] = useState('dashboard');
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);
  const [globalSearchQuery, setGlobalSearchQuery] = useState('');

  // Selected student for Profile View
  const [viewStudent, setViewStudent] = useState<Student | null>(null);

  // Re-seed Database Confirmation Modal
  const [isReseedModalOpen, setIsReseedModalOpen] = useState(false);
  const [isReseeding, setIsReseeding] = useState(false);

  // If not logged in, render Admin Login screen
  if (!isAuthenticated) {
    return <LoginPage />;
  }

  const handleReseedConfirm = async () => {
    setIsReseeding(true);
    try {
      const res = await fetch('/api/seed', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${session?.token}`
        }
      });
      const data = await res.json();
      setIsReseeding(false);
      setIsReseedModalOpen(false);

      if (data.success) {
        showToast('Database reset and seeded with 600 sample students across Class 1..12!', 'success');
        window.location.reload();
      } else {
        showToast(data.message || 'Seeding failed', 'error');
      }
    } catch (e) {
      setIsReseeding(false);
      showToast('Error connecting to backend for database seed', 'error');
    }
  };

  const getTabTitle = () => {
    switch (activeTab) {
      case 'dashboard': return 'AttendTrack Dashboard';
      case 'students': return 'Student Directory (600 Students)';
      case 'attendance': return 'Daily Attendance Module';
      case 'history': return 'Attendance History Logs';
      case 'reports': return 'Analytical Reports';
      default: return 'AttendTrack - School Attendance Management System';
    }
  };

  const handleQuickSearch = (query: string) => {
    setGlobalSearchQuery(query);
    if (query.trim() !== '' && activeTab !== 'students') {
      setActiveTab('students');
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 flex flex-col lg:flex-row font-sans transition-colors">
      {/* Navigation Sidebar */}
      <Sidebar
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        isOpen={isMobileSidebarOpen}
        setIsOpen={setIsMobileSidebarOpen}
        onReseedClick={() => setIsReseedModalOpen(true)}
      />

      {/* Main Content Workspace */}
      <div className="flex-1 flex flex-col min-w-0 min-h-screen">
        <Navbar
          onMobileMenuToggle={() => setIsMobileSidebarOpen(prev => !prev)}
          activeTabTitle={getTabTitle()}
          onQuickSearch={handleQuickSearch}
        />

        <main className="flex-1 pb-12">
          {activeTab === 'dashboard' && <DashboardPage onNavigate={setActiveTab} />}
          {activeTab === 'students' && (
            <StudentsPage
              onViewStudentProfile={std => setViewStudent(std)}
              externalSearchQuery={globalSearchQuery}
            />
          )}
          {activeTab === 'attendance' && <AttendancePage />}
          {activeTab === 'history' && <HistoryPage />}
          {activeTab === 'reports' && <ReportsPage />}
        </main>
      </div>

      {/* Student Profile Drawer / Modal */}
      {viewStudent && (
        <StudentProfilePage
          student={viewStudent}
          onClose={() => setViewStudent(null)}
        />
      )}

      {/* Re-seed Database Modal */}
      <ConfirmModal
        isOpen={isReseedModalOpen}
        title="Reset & Seed Database?"
        message="This action will recreate the database and populate 600 sample students across Class 1 to Class 12 (50 students per class) with 20 days of historical attendance logs including Saturdays."
        confirmLabel={isReseeding ? 'Seeding...' : 'Reset & Re-seed'}
        variant="warning"
        onConfirm={handleReseedConfirm}
        onCancel={() => setIsReseedModalOpen(false)}
      />
    </div>
  );
}

export default function App() {
  return (
    <ThemeProvider>
      <ToastProvider>
        <AuthProvider>
          <MainApp />
        </AuthProvider>
      </ToastProvider>
    </ThemeProvider>
  );
}
