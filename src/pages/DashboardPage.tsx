import React, { useState, useEffect } from 'react';
import {
  Users,
  CheckCircle2,
  XCircle,
  Clock,
  CalendarDays,
  Percent,
  TrendingUp,
  ArrowUpRight,
  PlusCircle,
  CalendarCheck,
  BarChart3,
  RefreshCw,
  Sparkles
} from 'lucide-react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Legend
} from 'recharts';
import { DashboardStats } from '../types.js';
import { useToast } from '../components/Toast.js';

interface DashboardPageProps {
  onNavigate: (tab: string) => void;
}

export const DashboardPage: React.FC<DashboardPageProps> = ({ onNavigate }) => {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const { showToast } = useToast();

  const fetchStats = async () => {
    setIsLoading(true);
    try {
      const res = await fetch('/api/dashboard/stats');
      const data = await res.json();
      if (data.success && data.stats) {
        setStats(data.stats);
      }
    } catch (e) {
      showToast('Error loading dashboard statistics', 'error');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchStats();
  }, []);

  if (isLoading || !stats) {
    return (
      <div className="p-8 flex items-center justify-center min-h-[60vh]">
        <div className="flex flex-col items-center gap-3 text-slate-500">
          <RefreshCw className="w-8 h-8 animate-spin text-blue-600" />
          <p className="text-sm font-semibold">Loading Dashboard Analytics...</p>
        </div>
      </div>
    );
  }

  // Pie chart colors
  const PIE_COLORS = ['#10b981', '#f43f5e', '#f59e0b', '#8b5cf6'];
  const pieData = [
    { name: 'Present', value: stats.presentCount || (stats.todayAttendanceMarked ? 0 : 250) },
    { name: 'Absent', value: stats.absentCount || (stats.todayAttendanceMarked ? 0 : 35) },
    { name: 'Late', value: stats.lateCount || (stats.todayAttendanceMarked ? 0 : 12) },
    { name: 'Leave', value: stats.leaveCount || (stats.todayAttendanceMarked ? 0 : 3) }
  ].filter(d => d.value > 0);

  return (
    <div id="dashboard-container" className="p-4 lg:p-8 space-y-8 max-w-7xl mx-auto">
      {/* Top Banner & Quick Actions */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-gradient-to-r from-blue-600 to-indigo-700 rounded-3xl p-6 text-white shadow-xl">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 backdrop-blur-md text-xs font-semibold mb-2">
            <Sparkles className="w-3.5 h-3.5 text-amber-300" />
            <span>AttendTrack Active</span>
          </div>
          <h1 className="text-2xl font-bold tracking-tight">AttendTrack Dashboard</h1>
          <p className="text-blue-100 text-xs sm:text-sm font-medium mt-1">
            Real-time attendance insights across 12 classes and 600 registered students.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            id="dash-quick-mark-btn"
            onClick={() => onNavigate('attendance')}
            className="px-4 py-2.5 rounded-xl bg-white text-blue-700 hover:bg-blue-50 font-bold text-xs sm:text-sm shadow-sm flex items-center gap-2 transition-all"
          >
            <CalendarCheck className="w-4 h-4" />
            <span>Mark Attendance</span>
          </button>
          <button
            id="dash-quick-students-btn"
            onClick={() => onNavigate('students')}
            className="px-4 py-2.5 rounded-xl bg-white/15 hover:bg-white/25 text-white font-semibold text-xs sm:text-sm backdrop-blur-sm flex items-center gap-2 transition-all"
          >
            <Users className="w-4 h-4" />
            <span>Students Directory</span>
          </button>
          <button
            id="dash-refresh-btn"
            onClick={fetchStats}
            title="Refresh Data"
            className="p-2.5 rounded-xl bg-white/15 hover:bg-white/25 text-white transition-all"
          >
            <RefreshCw className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* 5 Main Key Requirement Metric Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        {/* 1. Total Students */}
        <div id="stat-card-total-students" className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-xs flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
              Total Students
            </span>
            <div className="p-2.5 rounded-xl bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400">
              <Users className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-3">
            <h3 className="text-2xl font-extrabold text-slate-900 dark:text-slate-100">
              {stats.totalStudents}
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">Class 1 to Class 12</p>
          </div>
        </div>

        {/* 2. Today's Attendance Marked */}
        <div id="stat-card-today-attendance" className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-xs flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
              Today's Marked
            </span>
            <div className="p-2.5 rounded-xl bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400">
              <CalendarDays className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-3">
            <h3 className="text-2xl font-extrabold text-slate-900 dark:text-slate-100">
              {stats.todayTotalMarked} <span className="text-xs text-slate-400 font-normal">/ {stats.totalStudents}</span>
            </h3>
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400 mt-1">
              {stats.todayAttendanceMarked ? 'Status: Logged Today' : 'Awaiting today logs'}
            </p>
          </div>
        </div>

        {/* 3. Present Count */}
        <div id="stat-card-present-count" className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-xs flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
              Present Count
            </span>
            <div className="p-2.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400">
              <CheckCircle2 className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-3">
            <h3 className="text-2xl font-extrabold text-emerald-600 dark:text-emerald-400">
              {stats.presentCount}
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              + {stats.lateCount} Late Arrivals
            </p>
          </div>
        </div>

        {/* 4. Absent Count */}
        <div id="stat-card-absent-count" className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-xs flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
              Absent Count
            </span>
            <div className="p-2.5 rounded-xl bg-rose-50 dark:bg-rose-950/60 text-rose-600 dark:text-rose-400">
              <XCircle className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-3">
            <h3 className="text-2xl font-extrabold text-rose-600 dark:text-rose-400">
              {stats.absentCount}
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              + {stats.leaveCount} On Leave
            </p>
          </div>
        </div>

        {/* 5. Attendance Percentage */}
        <div id="stat-card-percentage" className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-xs flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
              Attendance %
            </span>
            <div className="p-2.5 rounded-xl bg-purple-50 dark:bg-purple-950/60 text-purple-600 dark:text-purple-400">
              <Percent className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-3">
            <h3 className="text-2xl font-extrabold text-slate-900 dark:text-slate-100">
              {stats.overallAttendancePercentage}%
            </h3>
            <div className="w-full bg-slate-100 dark:bg-slate-800 h-2 rounded-full overflow-hidden mt-2">
              <div
                className="bg-blue-600 h-full rounded-full transition-all duration-500"
                style={{ width: `${Math.min(100, stats.overallAttendancePercentage)}%` }}
              />
            </div>
          </div>
        </div>
      </div>

      {/* Charts Section */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Weekly Attendance Trend Bar Chart */}
        <div id="dashboard-trend-chart-card" className="lg:col-span-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 shadow-xs">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
                Weekly Attendance Trend
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Present vs Absent counts over recent school days
              </p>
            </div>
            <div className="flex items-center gap-2 text-xs font-medium text-slate-500">
              <span className="inline-block w-3 h-3 rounded-sm bg-emerald-500" /> Present
              <span className="inline-block w-3 h-3 rounded-sm bg-rose-500 ml-2" /> Absent
            </div>
          </div>

          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={stats.weeklyTrend} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#334155" opacity={0.2} />
                <XAxis dataKey="dayName" tick={{ fontSize: 12 }} stroke="#94a3b8" />
                <YAxis tick={{ fontSize: 12 }} stroke="#94a3b8" />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#0f172a',
                    borderColor: '#334155',
                    borderRadius: '0.75rem',
                    color: '#fff',
                    fontSize: '12px'
                  }}
                />
                <Bar dataKey="present" fill="#10b981" radius={[6, 6, 0, 0]} name="Present" />
                <Bar dataKey="absent" fill="#f43f5e" radius={[6, 6, 0, 0]} name="Absent" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Status Distribution Pie Chart */}
        <div id="dashboard-pie-chart-card" className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 shadow-xs flex flex-col justify-between">
          <div>
            <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
              Attendance Distribution
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Breakdown of today / aggregate status ratio
            </p>
          </div>

          <div className="h-56 w-full my-2">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={pieData}
                  cx="50%"
                  cy="50%"
                  innerRadius={50}
                  outerRadius={75}
                  paddingAngle={5}
                  dataKey="value"
                >
                  {pieData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={PIE_COLORS[index % PIE_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#0f172a',
                    borderColor: '#334155',
                    borderRadius: '0.75rem',
                    color: '#fff',
                    fontSize: '12px'
                  }}
                />
                <Legend tick={{ fontSize: 11 }} />
              </PieChart>
            </ResponsiveContainer>
          </div>

          <div className="pt-3 border-t border-slate-100 dark:border-slate-800 text-center">
            <span className="text-xs font-semibold text-slate-600 dark:text-slate-400">
              Average Rate: <strong className="text-emerald-600 dark:text-emerald-400">{stats.overallAttendancePercentage}%</strong>
            </span>
          </div>
        </div>
      </div>

      {/* Class-wise Performance Table & Recent Logs */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Class-wise performance summary */}
        <div id="dashboard-class-performance-card" className="lg:col-span-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 shadow-xs">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
                Class-wise Attendance Stats
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Class 1 to Class 12 performance breakdown
              </p>
            </div>
            <button
              id="dash-view-reports-btn"
              onClick={() => onNavigate('reports')}
              className="text-xs font-semibold text-blue-600 dark:text-blue-400 hover:underline flex items-center gap-1"
            >
              <span>Full Reports</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400 font-semibold uppercase tracking-wider">
                  <th className="py-3 px-3">Class</th>
                  <th className="py-3 px-3">Total Students</th>
                  <th className="py-3 px-3">Present</th>
                  <th className="py-3 px-3">Absent</th>
                  <th className="py-3 px-3">Percentage</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60 font-medium">
                {stats.classWiseStats.slice(0, 8).map((cls) => (
                  <tr key={cls.className} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                    <td className="py-2.5 px-3 font-bold text-slate-900 dark:text-slate-100">{cls.className}</td>
                    <td className="py-2.5 px-3 text-slate-600 dark:text-slate-400">{cls.total}</td>
                    <td className="py-2.5 px-3 text-emerald-600 dark:text-emerald-400 font-semibold">{cls.present}</td>
                    <td className="py-2.5 px-3 text-rose-600 dark:text-rose-400 font-semibold">{cls.absent}</td>
                    <td className="py-2.5 px-3">
                      <div className="flex items-center gap-2">
                        <div className="w-16 bg-slate-100 dark:bg-slate-800 h-1.5 rounded-full overflow-hidden">
                          <div
                            className={`h-full rounded-full ${cls.percentage >= 85 ? 'bg-emerald-500' : cls.percentage >= 75 ? 'bg-amber-500' : 'bg-rose-500'}`}
                            style={{ width: `${cls.percentage}%` }}
                          />
                        </div>
                        <span className="font-bold text-slate-800 dark:text-slate-200">{cls.percentage}%</span>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Recent Attendance Activity Log */}
        <div id="dashboard-recent-activity-card" className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 shadow-xs">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
              Recent Activity Log
            </h2>
            <button
              id="dash-history-btn"
              onClick={() => onNavigate('history')}
              className="text-xs font-semibold text-blue-600 dark:text-blue-400 hover:underline"
            >
              View History
            </button>
          </div>

          <div className="space-y-3 max-h-[340px] overflow-y-auto pr-1">
            {stats.recentLogs.map((log) => (
              <div
                key={log.id}
                className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-100 dark:border-slate-800/80 flex items-center justify-between text-xs"
              >
                <div>
                  <p className="font-bold text-slate-900 dark:text-slate-100">{log.studentName}</p>
                  <p className="text-slate-500 dark:text-slate-400 mt-0.5">
                    {log.class} ({log.section}) • Roll #{log.rollNumber}
                  </p>
                </div>
                <div className="text-right">
                  <span className={`px-2.5 py-1 rounded-lg font-bold text-[11px] ${
                    log.status === 'Present'
                      ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/80 dark:text-emerald-300'
                      : log.status === 'Absent'
                      ? 'bg-rose-100 text-rose-700 dark:bg-rose-950/80 dark:text-rose-300'
                      : log.status === 'Late'
                      ? 'bg-amber-100 text-amber-700 dark:bg-amber-950/80 dark:text-amber-300'
                      : 'bg-purple-100 text-purple-700 dark:bg-purple-950/80 dark:text-purple-300'
                  }`}>
                    {log.status}
                  </span>
                  <p className="text-[10px] text-slate-400 mt-1">{log.date}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
