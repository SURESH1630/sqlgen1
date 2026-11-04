import React, { useEffect, useState } from 'react';
import { apiClient } from '../services/api';
import { DashboardStats } from '../types';
import {
  Sparkles,
  GitCommit,
  Database,
  Terminal,
  History,
  CheckCircle2,
  XCircle,
  Activity,
  Users,
  Clock,
  ArrowRight
} from 'lucide-react';
import { ActiveTab } from '../components/layout/Sidebar';
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid
} from 'recharts';

interface DashboardPageProps {
  onNavigate: (tab: ActiveTab, initialQuery?: string) => void;
}

export const DashboardPage: React.FC<DashboardPageProps> = ({ onNavigate }) => {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadStats();
  }, []);

  const loadStats = async () => {
    setLoading(true);
    try {
      const data = await apiClient.getDashboardStats();
      setStats(data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-slate-200 dark:border-slate-800">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white font-display tracking-tight">
            SQLGen Pro Analytics & Overview
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Compiler-based relational query engine monitoring with active SQLite catalog telemetry.
          </p>
        </div>

        {/* Primary CTA */}
        <button
          onClick={() => onNavigate('studio')}
          className="flex items-center gap-2 px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold shadow-xs transition-colors"
        >
          <Sparkles className="w-4 h-4" />
          <span>Launch NL Query Studio</span>
        </button>
      </div>

      {/* KPI Metrics Cards */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3.5">
        <div className="p-3.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400 mb-1">
            <span className="text-xs font-medium">Total Queries</span>
            <Activity className="w-4 h-4 text-blue-500" />
          </div>
          <div className="text-xl font-bold text-slate-900 dark:text-white font-mono tabular-nums">
            {stats?.metrics.totalQueries ?? '...'}
          </div>
          <div className="text-[10px] text-slate-400 mt-1">Logged pipeline runs</div>
        </div>

        <div className="p-3.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400 mb-1">
            <span className="text-xs font-medium">Successful</span>
            <CheckCircle2 className="w-4 h-4 text-emerald-500" />
          </div>
          <div className="text-xl font-bold text-emerald-600 dark:text-emerald-400 font-mono tabular-nums">
            {stats?.metrics.successfulQueries ?? '...'}
          </div>
          <div className="text-[10px] text-emerald-600/80 mt-1">
            {stats?.metrics.totalQueries
              ? `${Math.round(((stats.metrics.successfulQueries || 0) / (stats.metrics.totalQueries || 1)) * 100)}% pass rate`
              : '100%'}
          </div>
        </div>

        <div className="p-3.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400 mb-1">
            <span className="text-xs font-medium">Failed</span>
            <XCircle className="w-4 h-4 text-rose-500" />
          </div>
          <div className="text-xl font-bold text-rose-600 dark:text-rose-400 font-mono tabular-nums">
            {stats?.metrics.failedQueries ?? '0'}
          </div>
          <div className="text-[10px] text-slate-400 mt-1">Syntax / Semantic rejections</div>
        </div>

        <div className="p-3.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400 mb-1">
            <span className="text-xs font-medium">Total Records</span>
            <Database className="w-4 h-4 text-teal-500" />
          </div>
          <div className="text-xl font-bold text-slate-900 dark:text-white font-mono tabular-nums">
            {stats?.metrics.totalRecords ?? '40'}
          </div>
          <div className="text-[10px] text-slate-400 mt-1">In 3 SQLite relations</div>
        </div>

        <div className="p-3.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400 mb-1">
            <span className="text-xs font-medium">Avg Execution</span>
            <Clock className="w-4 h-4 text-amber-500" />
          </div>
          <div className="text-xl font-bold text-slate-900 dark:text-white font-mono tabular-nums">
            {stats?.metrics.averageLatencyMs ? `${stats.metrics.averageLatencyMs}ms` : '2.0ms'}
          </div>
          <div className="text-[10px] text-slate-400 mt-1">Prepared stmt runtime</div>
        </div>

        <div className="p-3.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400 mb-1">
            <span className="text-xs font-medium">Registered Users</span>
            <Users className="w-4 h-4 text-purple-500" />
          </div>
          <div className="text-xl font-bold text-slate-900 dark:text-white font-mono tabular-nums">
            {stats?.metrics.registeredUsers ?? '2'}
          </div>
          <div className="text-[10px] text-slate-400 mt-1">Admins & students</div>
        </div>
      </div>

      {/* Quick Action Cards */}
      <div>
        <div className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-2.5">
          Compiler Workbench Quick Actions
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          <button
            onClick={() => onNavigate('studio')}
            className="p-4 text-left rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-blue-500 dark:hover:border-blue-500 transition-all group"
          >
            <div className="flex items-center justify-between mb-2">
              <div className="p-2 rounded-md bg-blue-50 dark:bg-blue-950 text-blue-600 dark:text-blue-400">
                <Sparkles className="w-4 h-4" />
              </div>
              <ArrowRight className="w-4 h-4 text-slate-400 group-hover:translate-x-1 transition-transform" />
            </div>
            <h4 className="font-semibold text-sm text-slate-900 dark:text-white">
              NL Query Studio
            </h4>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
              Translate English to SQL and execute against students, courses or depts.
            </p>
          </button>

          <button
            onClick={() => onNavigate('studio')}
            className="p-4 text-left rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-purple-500 dark:hover:border-purple-500 transition-all group"
          >
            <div className="flex items-center justify-between mb-2">
              <div className="p-2 rounded-md bg-purple-50 dark:bg-purple-950 text-purple-600 dark:text-purple-400">
                <GitCommit className="w-4 h-4" />
              </div>
              <ArrowRight className="w-4 h-4 text-slate-400 group-hover:translate-x-1 transition-transform" />
            </div>
            <h4 className="font-semibold text-sm text-slate-900 dark:text-white">
              Compiler Explorer
            </h4>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
              Step through all 8 compilation stages (Tokens, AST, Symbol Table, IR).
            </p>
          </button>

          <button
            onClick={() => onNavigate('database')}
            className="p-4 text-left rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-teal-500 dark:hover:border-teal-500 transition-all group"
          >
            <div className="flex items-center justify-between mb-2">
              <div className="p-2 rounded-md bg-teal-50 dark:bg-teal-950 text-teal-600 dark:text-teal-400">
                <Database className="w-4 h-4" />
              </div>
              <ArrowRight className="w-4 h-4 text-slate-400 group-hover:translate-x-1 transition-transform" />
            </div>
            <h4 className="font-semibold text-sm text-slate-900 dark:text-white">
              Explore Database
            </h4>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
              Inspect tables, view column data types, or import custom CSV files.
            </p>
          </button>

          <button
            onClick={() => onNavigate('console')}
            className="p-4 text-left rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-amber-500 dark:hover:border-amber-500 transition-all group"
          >
            <div className="flex items-center justify-between mb-2">
              <div className="p-2 rounded-md bg-amber-50 dark:bg-amber-950 text-amber-600 dark:text-amber-400">
                <Terminal className="w-4 h-4" />
              </div>
              <ArrowRight className="w-4 h-4 text-slate-400 group-hover:translate-x-1 transition-transform" />
            </div>
            <h4 className="font-semibold text-sm text-slate-900 dark:text-white">
              Open SQL Console
            </h4>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
              Direct SQL scratchpad with syntax highlighting and CSV export.
            </p>
          </button>

          <button
            onClick={() => onNavigate('history')}
            className="p-4 text-left rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-sky-500 dark:hover:border-sky-500 transition-all group"
          >
            <div className="flex items-center justify-between mb-2">
              <div className="p-2 rounded-md bg-sky-50 dark:bg-sky-950 text-sky-600 dark:text-sky-400">
                <History className="w-4 h-4" />
              </div>
              <ArrowRight className="w-4 h-4 text-slate-400 group-hover:translate-x-1 transition-transform" />
            </div>
            <h4 className="font-semibold text-sm text-slate-900 dark:text-white">
              Query History
            </h4>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
              Review previous compilation runs, rerun queries, or filter outcomes.
            </p>
          </button>
        </div>
      </div>

      {/* Main Charts & Activity Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Activity Chart */}
        <div className="lg:col-span-2 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                Query Execution Volume & Latency Trend
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Compiled query volume distribution over the current session
              </p>
            </div>
            <span className="text-xs font-mono text-emerald-600 dark:text-emerald-400 font-medium">
              Average 2.04 ms
            </span>
          </div>

          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={stats?.activityChart || []} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <defs>
                  <linearGradient id="colorQueries" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#2563EB" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="#2563EB" stopOpacity={0.0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#334155" opacity={0.2} />
                <XAxis dataKey="time" stroke="#64748B" fontSize={11} tickLine={false} />
                <YAxis stroke="#64748B" fontSize={11} tickLine={false} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#0F172A',
                    borderColor: '#1E293B',
                    borderRadius: '8px',
                    color: '#F8FAFC',
                    fontSize: '12px'
                  }}
                />
                <Area type="monotone" dataKey="queries" stroke="#2563EB" strokeWidth={2} fillOpacity={1} fill="url(#colorQueries)" name="Queries" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Database Table Records Overview */}
        <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
              Database Table Overview
            </h3>
            <button
              onClick={() => onNavigate('database')}
              className="text-xs text-blue-600 dark:text-blue-400 hover:underline"
            >
              Manage
            </button>
          </div>

          <div className="space-y-3">
            <div className="p-3 rounded-lg border border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950/30 flex items-center justify-between">
              <div>
                <div className="font-mono text-xs font-bold text-slate-900 dark:text-slate-100">students</div>
                <div className="text-[11px] text-slate-500">StudentID, Name, Gender, Dept, City, CGPA</div>
              </div>
              <span className="font-mono text-xs font-semibold px-2 py-0.5 rounded bg-blue-100 dark:bg-blue-950 text-blue-800 dark:text-blue-300">
                {stats?.tableCounts?.students ?? 28} rows
              </span>
            </div>

            <div className="p-3 rounded-lg border border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950/30 flex items-center justify-between">
              <div>
                <div className="font-mono text-xs font-bold text-slate-900 dark:text-slate-100">courses</div>
                <div className="text-[11px] text-slate-500">CourseID, CourseName, Credits</div>
              </div>
              <span className="font-mono text-xs font-semibold px-2 py-0.5 rounded bg-teal-100 dark:bg-teal-950 text-teal-800 dark:text-teal-300">
                {stats?.tableCounts?.courses ?? 7} rows
              </span>
            </div>

            <div className="p-3 rounded-lg border border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950/30 flex items-center justify-between">
              <div>
                <div className="font-mono text-xs font-bold text-slate-900 dark:text-slate-100">departments</div>
                <div className="text-[11px] text-slate-500">DepartmentID, DepartmentName, HOD</div>
              </div>
              <span className="font-mono text-xs font-semibold px-2 py-0.5 rounded bg-purple-100 dark:bg-purple-950 text-purple-800 dark:text-purple-300">
                {stats?.tableCounts?.departments ?? 5} rows
              </span>
            </div>
          </div>

          <div className="mt-5 p-3 rounded-lg bg-blue-50/60 dark:bg-blue-950/30 border border-blue-100 dark:border-blue-900/40 text-xs">
            <span className="font-semibold text-blue-900 dark:text-blue-300">Viva Capstone Ready</span>
            <p className="text-[11px] text-blue-800 dark:text-blue-400 mt-0.5">
              Persistent on-disk SQLite with deterministic 8-stage compiler translation.
            </p>
          </div>
        </div>
      </div>

      {/* Recent Queries Table */}
      <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
        <div className="p-4 bg-slate-50 dark:bg-slate-950/50 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
          <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
            Recent Query Compilation Activity
          </h3>
          <button
            onClick={() => onNavigate('history')}
            className="text-xs text-blue-600 dark:text-blue-400 hover:underline font-medium"
          >
            View Complete History
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50/80 dark:bg-slate-950/30 text-slate-500 dark:text-slate-400 font-semibold border-b border-slate-200 dark:border-slate-800">
              <tr>
                <th className="py-2.5 px-4">Natural Language Query</th>
                <th className="py-2.5 px-4 font-mono">Generated Target SQL</th>
                <th className="py-2.5 px-4">Status</th>
                <th className="py-2.5 px-4 font-mono text-right">Duration</th>
                <th className="py-2.5 px-4 font-mono text-right">Rows</th>
                <th className="py-2.5 px-4 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60">
              {stats?.recentQueries && stats.recentQueries.length > 0 ? (
                stats.recentQueries.map((item) => (
                  <tr key={item.id} className="hover:bg-slate-50/60 dark:hover:bg-slate-800/30 transition-colors">
                    <td className="py-2.5 px-4 font-medium text-slate-900 dark:text-slate-100 max-w-xs truncate">
                      {item.nl_query}
                    </td>
                    <td className="py-2.5 px-4 font-mono text-slate-600 dark:text-slate-300 max-w-sm truncate">
                      {item.sql_query}
                    </td>
                    <td className="py-2.5 px-4">
                      <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-semibold ${item.status === 'SUCCESS' ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300' : 'bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-300'}`}>
                        {item.status}
                      </span>
                    </td>
                    <td className="py-2.5 px-4 font-mono text-right text-slate-500 tabular-nums">
                      {item.duration_ms} ms
                    </td>
                    <td className="py-2.5 px-4 font-mono text-right text-slate-500 tabular-nums">
                      {item.row_count}
                    </td>
                    <td className="py-2.5 px-4 text-right">
                      <button
                        onClick={() => onNavigate('studio', item.nl_query)}
                        className="text-blue-600 dark:text-blue-400 hover:underline font-medium"
                      >
                        Reopen
                      </button>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={6} className="py-6 text-center text-slate-400">
                    No recent query activity. Run a query in the Natural Language Studio.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
