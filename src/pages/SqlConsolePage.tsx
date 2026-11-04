import React, { useState, useEffect } from 'react';
import { apiClient } from '../services/api';
import {
  Terminal,
  Play,
  RotateCcw,
  Download,
  Copy,
  Check,
  CheckCircle2,
  AlertCircle,
  Clock,
  Sparkles,
  HelpCircle,
  Table as TableIcon,
  ChevronLeft,
  ChevronRight,
  Code2,
  FileCode,
  ShieldCheck
} from 'lucide-react';

interface SqlConsolePageProps {
  initialSql?: string;
}

const ADVANCED_SNIPPETS = [
  {
    title: 'Multi-Table JOIN (Students & HOD)',
    description: 'Fetch student details and their department head',
    sql: `SELECT s.StudentID, s.Name, s.Department, d.HOD, d.Building
FROM students s
INNER JOIN departments d ON s.Department = d.DepartmentName
ORDER BY s.Name ASC;`
  },
  {
    title: 'Course Enrollment Roster',
    description: '3-way JOIN linking students, enrollments, and courses',
    sql: `SELECT s.Name, c.CourseName, c.Credits, e.Semester, e.Grade
FROM students s
INNER JOIN enrollments e ON s.StudentID = e.StudentID
INNER JOIN courses c ON e.CourseID = c.CourseID
ORDER BY s.Name ASC;`
  },
  {
    title: 'Department Aggregates & HAVING',
    description: 'Average CGPA and student count per department',
    sql: `SELECT Department, COUNT(*) AS student_count, ROUND(AVG(CGPA), 2) AS avg_cgpa
FROM students
GROUP BY Department
HAVING student_count >= 3
ORDER BY avg_cgpa DESC;`
  },
  {
    title: 'Correlated Subquery',
    description: 'Students scoring higher than their department average',
    sql: `SELECT s.StudentID, s.Name, s.Department, s.CGPA
FROM students s
WHERE s.CGPA > (
  SELECT AVG(s2.CGPA)
  FROM students s2
  WHERE s2.Department = s.Department
)
ORDER BY s.CGPA DESC;`
  },
  {
    title: 'Top Performers by City',
    description: 'Filter students by high CGPA threshold',
    sql: `SELECT StudentID, Name, City, CGPA
FROM students
WHERE CGPA >= 8.8
ORDER BY CGPA DESC;`
  }
];

export const SqlConsolePage: React.FC<SqlConsolePageProps> = ({
  initialSql = `SELECT s.StudentID, s.Name, s.Department, d.HOD
FROM students s
INNER JOIN departments d ON s.Department = d.DepartmentName
WHERE s.CGPA >= 8.5
ORDER BY s.CGPA DESC;`
}) => {
  const [sql, setSql] = useState(initialSql);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<any | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  // Explain Query Plan Modal / Panel
  const [explainPlan, setExplainPlan] = useState<any[] | null>(null);
  const [showExplain, setShowExplain] = useState(false);
  const [explainLoading, setExplainLoading] = useState(false);

  // Pagination & Search
  const [searchTerm, setSearchTerm] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const rowsPerPage = 10;

  useEffect(() => {
    if (initialSql) {
      setSql(initialSql);
      handleExecute(initialSql);
    }
  }, [initialSql]);

  const handleExecute = async (queryToRun = sql) => {
    if (!queryToRun.trim()) return;
    setLoading(true);
    setError(null);
    setCurrentPage(1);
    try {
      const res = await apiClient.executeRawSql(queryToRun);
      if (res.success) {
        setResult(res);
      } else {
        setError(res.error || 'Execution failed.');
        setResult(null);
      }
    } catch (err: any) {
      setError(err.message || 'Execution error.');
      setResult(null);
    } finally {
      setLoading(false);
    }
  };

  const handleExplain = async () => {
    if (!sql.trim()) return;
    setExplainLoading(true);
    try {
      const res = await apiClient.explainSql(sql);
      if (res.success) {
        setExplainPlan(res.plan);
        setShowExplain(true);
      } else {
        setError(res.error || 'Explain query failed.');
      }
    } catch (err: any) {
      setError(err.message || 'Explain query plan failed.');
    } finally {
      setExplainLoading(false);
    }
  };

  const handleCopy = () => {
    navigator.clipboard.writeText(sql);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleExportCsv = () => {
    if (!result?.rows || result.rows.length === 0) return;
    const columns = result.columns;
    const rows = result.rows;
    const csvContent = [
      columns.join(','),
      ...rows.map((row: any) => columns.map((c: string) => JSON.stringify(row[c] ?? '')).join(','))
    ].join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `sql_console_result_${Date.now()}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleExportJson = () => {
    if (!result?.rows) return;
    const jsonStr = JSON.stringify(result.rows, null, 2);
    const blob = new Blob([jsonStr], { type: 'application/json;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `sql_console_result_${Date.now()}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  // Filtered rows
  const allRows = result?.rows || [];
  const filteredRows = allRows.filter((row: any) => {
    if (!searchTerm.trim()) return true;
    const term = searchTerm.toLowerCase();
    return Object.values(row).some(v => String(v).toLowerCase().includes(term));
  });

  const totalPages = Math.ceil(filteredRows.length / rowsPerPage) || 1;
  const paginatedRows = filteredRows.slice((currentPage - 1) * rowsPerPage, currentPage * rowsPerPage);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-slate-200 dark:border-slate-800">
        <div>
          <h1 className="text-xl font-bold text-slate-900 dark:text-white font-display flex items-center gap-2">
            <Terminal className="w-5 h-5 text-blue-600 dark:text-blue-400" />
            SQL Editor & Execution Console
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Production-grade raw SQL workspace with query plan optimization, multi-table joins, execution telemetry, and data export.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={handleCopy}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 text-xs font-medium hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors"
          >
            {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
            <span>{copied ? 'Copied' : 'Copy SQL'}</span>
          </button>
        </div>
      </div>

      {/* SQL Editor Area */}
      <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-900 text-slate-100 overflow-hidden shadow-xs">
        {/* Editor Toolbar */}
        <div className="flex items-center justify-between px-4 py-2.5 bg-slate-950 border-b border-slate-800 text-xs text-slate-400">
          <div className="flex items-center gap-2">
            <Code2 className="w-4 h-4 text-blue-400" />
            <span className="font-semibold text-slate-200 font-mono">SQL Query Buffer</span>
            <span className="text-[10px] px-1.5 py-0.5 rounded bg-emerald-950/80 text-emerald-400 border border-emerald-800 font-mono">
              READ-ONLY GUARDED
            </span>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={() => setSql('')}
              className="text-slate-400 hover:text-slate-200 text-xs transition-colors"
            >
              Clear Buffer
            </button>
          </div>
        </div>

        {/* Text Area */}
        <div className="p-4">
          <textarea
            value={sql}
            onChange={(e) => setSql(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) {
                handleExecute();
              }
            }}
            rows={7}
            className="w-full bg-transparent text-slate-100 font-mono text-xs focus:outline-none resize-none leading-relaxed selection:bg-blue-600 selection:text-white"
            placeholder="SELECT * FROM students;"
          />
        </div>

        {/* Execution Action Footer */}
        <div className="flex items-center justify-between px-4 py-3 bg-slate-950/80 border-t border-slate-800">
          <div className="flex items-center gap-2 text-[11px] text-slate-400">
            <span>Shortcut: ⌘+Enter / Ctrl+Enter</span>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={handleExplain}
              disabled={explainLoading || !sql.trim()}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-700 bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-medium transition-colors"
            >
              <FileCode className="w-3.5 h-3.5 text-blue-400" />
              <span>Explain Plan</span>
            </button>

            <button
              onClick={() => handleExecute()}
              disabled={loading || !sql.trim()}
              className="flex items-center gap-1.5 px-5 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold shadow-xs disabled:opacity-50 transition-colors"
            >
              {loading ? (
                <>
                  <div className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  <span>Executing...</span>
                </>
              ) : (
                <>
                  <Play className="w-3.5 h-3.5 fill-current" />
                  <span>Execute Query</span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>

      {/* Query Snippets Library */}
      <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
        <div className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-3">
          Advanced SQL Snippet Library
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
          {ADVANCED_SNIPPETS.map((snip, idx) => (
            <div
              key={idx}
              onClick={() => {
                setSql(snip.sql);
                handleExecute(snip.sql);
              }}
              className="p-3 rounded-lg border border-slate-200 dark:border-slate-800 hover:border-blue-400 dark:hover:border-blue-600 bg-slate-50/50 dark:bg-slate-950/30 hover:bg-white dark:hover:bg-slate-900 transition-all cursor-pointer group"
            >
              <div className="font-semibold text-xs text-slate-900 dark:text-white group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors">
                {snip.title}
              </div>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 line-clamp-1">
                {snip.description}
              </p>
              <pre className="mt-2 text-[10px] font-mono text-slate-400 dark:text-slate-500 bg-slate-100 dark:bg-slate-800/80 p-1.5 rounded truncate">
                {snip.sql.replace(/\n/g, ' ')}
              </pre>
            </div>
          ))}
        </div>
      </div>

      {/* Explain Plan Modal / View */}
      {showExplain && explainPlan && (
        <div className="rounded-lg border border-blue-200 dark:border-blue-900/60 bg-blue-50/40 dark:bg-blue-950/20 p-4 space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <FileCode className="w-4 h-4 text-blue-600 dark:text-blue-400" />
              <h3 className="text-xs font-bold text-slate-900 dark:text-white">
                SQLite Opcode Query Execution Plan
              </h3>
            </div>
            <button
              onClick={() => setShowExplain(false)}
              className="text-xs text-slate-500 hover:text-slate-800 dark:hover:text-slate-200"
            >
              Close Plan
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left font-mono text-[11px]">
              <thead className="bg-slate-200/60 dark:bg-slate-800/80 text-slate-700 dark:text-slate-300">
                <tr>
                  <th className="py-1 px-3">id</th>
                  <th className="py-1 px-3">parent</th>
                  <th className="py-1 px-3">notused</th>
                  <th className="py-1 px-3">detail</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200/40 dark:divide-slate-800/60">
                {explainPlan.map((p, idx) => (
                  <tr key={idx}>
                    <td className="py-1 px-3">{p.id}</td>
                    <td className="py-1 px-3">{p.parent}</td>
                    <td className="py-1 px-3">{p.notused}</td>
                    <td className="py-1 px-3 font-semibold text-blue-700 dark:text-blue-300">{p.detail}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Error Notice */}
      {error && (
        <div className="p-4 rounded-lg border border-rose-200 dark:border-rose-900/60 bg-rose-50 dark:bg-rose-950/40 text-rose-900 dark:text-rose-200 text-xs flex items-start gap-3">
          <AlertCircle className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0 mt-0.5" />
          <div>
            <div className="font-semibold">Query Execution Error</div>
            <p className="mt-0.5 font-mono">{error}</p>
          </div>
        </div>
      )}

      {/* Results View */}
      {result && result.columns && (
        <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
          {/* Header & Telemetry */}
          <div className="p-4 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3 bg-slate-50/50 dark:bg-slate-950/40">
            <div className="flex items-center gap-3">
              <span className="text-sm font-semibold text-slate-800 dark:text-slate-200">
                Execution Results
              </span>
              <span className="text-xs text-slate-500 font-mono">
                ({filteredRows.length} rows returned in {result.executionTimeMs} ms)
              </span>
            </div>

            <div className="flex items-center gap-2">
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => {
                  setSearchTerm(e.target.value);
                  setCurrentPage(1);
                }}
                placeholder="Filter table rows..."
                className="px-2.5 py-1 text-xs rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-200 focus:outline-none"
              />

              <button
                onClick={handleExportCsv}
                className="flex items-center gap-1 px-2.5 py-1 rounded bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 text-xs font-medium transition-colors"
              >
                <Download className="w-3 h-3" />
                <span>CSV</span>
              </button>

              <button
                onClick={handleExportJson}
                className="flex items-center gap-1 px-2.5 py-1 rounded bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 text-xs font-medium transition-colors"
              >
                <Download className="w-3 h-3" />
                <span>JSON</span>
              </button>
            </div>
          </div>

          {/* Table */}
          <div className="overflow-x-auto">
            {paginatedRows.length > 0 ? (
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-100 dark:bg-slate-800/80 text-slate-600 dark:text-slate-300 font-semibold border-b border-slate-200 dark:border-slate-700">
                  <tr>
                    <th className="py-2.5 px-4 w-12 text-center font-mono">#</th>
                    {result.columns.map((col: string, idx: number) => (
                      <th key={idx} className="py-2.5 px-4 font-mono">
                        {col}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-slate-800 dark:text-slate-200 font-sans">
                  {paginatedRows.map((row: any, rIdx: number) => (
                    <tr
                      key={rIdx}
                      className="hover:bg-slate-50/80 dark:hover:bg-slate-800/50 transition-colors"
                    >
                      <td className="py-2.5 px-4 text-center font-mono text-slate-400 text-[11px]">
                        {(currentPage - 1) * rowsPerPage + rIdx + 1}
                      </td>
                      {result.columns.map((col: string, cIdx: number) => (
                        <td key={cIdx} className="py-2.5 px-4 font-mono text-[11px]">
                          {row[col] !== null && row[col] !== undefined ? String(row[col]) : (
                            <span className="text-slate-400 italic">null</span>
                          )}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            ) : (
              <div className="py-12 text-center text-slate-500 dark:text-slate-400 text-xs">
                Query executed successfully. 0 rows returned.
              </div>
            )}
          </div>

          {/* Pagination Controls */}
          {totalPages > 1 && (
            <div className="p-3 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between text-xs text-slate-500">
              <span>
                Page {currentPage} of {totalPages}
              </span>
              <div className="flex items-center gap-1">
                <button
                  onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                  disabled={currentPage <= 1}
                  className="p-1.5 rounded border border-slate-200 dark:border-slate-700 disabled:opacity-40"
                >
                  <ChevronLeft className="w-3.5 h-3.5" />
                </button>
                <button
                  onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
                  disabled={currentPage >= totalPages}
                  className="p-1.5 rounded border border-slate-200 dark:border-slate-700 disabled:opacity-40"
                >
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
