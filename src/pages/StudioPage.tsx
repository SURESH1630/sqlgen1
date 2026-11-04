import React, { useState, useEffect } from 'react';
import { apiClient } from '../services/api';
import { CompilerPipelineResult } from '../types';
import { SqlHighlighter } from '../components/common/SqlHighlighter';
import { StageStepper, STAGES } from '../components/compiler/StageStepper';
import { TokenStream } from '../components/compiler/TokenStream';
import { AstVisualizer } from '../components/compiler/AstVisualizer';
import { SemanticReportView } from '../components/compiler/SemanticReportView';
import { SymbolTableView } from '../components/compiler/SymbolTableView';
import { IrCodeView } from '../components/compiler/IrCodeView';
import {
  Play,
  RotateCcw,
  Sparkles,
  GitCommit,
  Download,
  Terminal,
  AlertCircle,
  Clock,
  CheckCircle2,
  Copy,
  Check,
  ChevronLeft,
  ChevronRight,
  Database,
  Layers,
  Table as TableIcon,
  HelpCircle,
  Sliders
} from 'lucide-react';

interface StudioPageProps {
  initialQuery?: string;
  onNavigateToConsole: (sql: string) => void;
}

export const SAMPLE_QUERIES = [
  'Find each student name and their department HOD.',
  'Show students and the courses they are enrolled in.',
  'Count students by city.',
  'Average CGPA for each department.',
  'Find students who have CGPA greater than the average CGPA.',
  'Show courses with credits higher than average credits.',
  'Find studnets with cpga greter than 8.5.',
  'Display the top five students by CGPA.',
  'Find the gender of student S103.',
  'Display all students.'
];

export const ENTERPRISE_QUERY_PRESETS = [
  {
    category: 'Multi-Table JOINs',
    queries: [
      'Find each student name and their department HOD.',
      'Show students and the courses they are enrolled in.',
      'List courses and their department name.'
    ]
  },
  {
    category: 'Aggregates & Grouping',
    queries: [
      'Count students by city.',
      'Average CGPA for each department.',
      'Show departments having more than 5 students.',
      'Count total courses.'
    ]
  },
  {
    category: 'Nested Subqueries',
    queries: [
      'Find students who have CGPA greater than the average CGPA.',
      'Show courses with credits higher than average credits.'
    ]
  },
  {
    category: 'Fuzzy Typo Tolerance',
    queries: [
      'Find studnets with cpga greter than 8.5.',
      'Show pupils from Channai with score above 9.'
    ]
  },
  {
    category: 'Standard Projections',
    queries: [
      'Find the gender of student S103.',
      'Display the top five students by CGPA.',
      'Display all students.'
    ]
  }
];

export const StudioPage: React.FC<StudioPageProps> = ({
  initialQuery = 'Find each student name and their department HOD.',
  onNavigateToConsole
}) => {
  const [nlQuery, setNlQuery] = useState(initialQuery);
  const [loading, setLoading] = useState(false);
  const [compilerResult, setCompilerResult] = useState<CompilerPipelineResult | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  // Inspector View Mode: 'results' | 'pipeline'
  const [activeViewMode, setActiveViewMode] = useState<'results' | 'pipeline'>('results');
  const [currentInspectorStage, setCurrentInspectorStage] = useState(1);

  // Pagination for results table
  const [currentPage, setCurrentPage] = useState(1);
  const [searchTableTerm, setSearchTableTerm] = useState('');
  const rowsPerPage = 10;

  // Run initial query on mount
  useEffect(() => {
    if (initialQuery) {
      handleTranslateAndExecute(initialQuery);
    }
  }, []);

  const handleTranslateAndExecute = async (queryToRun = nlQuery) => {
    if (!queryToRun.trim()) return;
    setLoading(true);
    setErrorMessage(null);
    setCurrentPage(1);

    try {
      const result = await apiClient.compileQuery(queryToRun, true);
      setCompilerResult(result);
      if (!result.success && result.error) {
        setErrorMessage(result.error);
      }
    } catch (err: any) {
      setErrorMessage(err.message || 'Failed to translate and execute natural language query.');
    } finally {
      setLoading(false);
    }
  };

  const handleClear = () => {
    setNlQuery('');
    setCompilerResult(null);
    setErrorMessage(null);
  };

  const handleCopySql = () => {
    if (!compilerResult?.generatedSql) return;
    navigator.clipboard.writeText(compilerResult.generatedSql);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const exportResultsToCsv = () => {
    if (!compilerResult?.executionResult?.rows || compilerResult.executionResult.rows.length === 0) return;
    const columns = compilerResult.executionResult.columns;
    const rows = compilerResult.executionResult.rows;

    const csvContent = [
      columns.join(','),
      ...rows.map(row => columns.map(c => JSON.stringify(row[c] ?? '')).join(','))
    ].join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `sqlgen_results_${Date.now()}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const exportResultsToJson = () => {
    if (!compilerResult?.executionResult?.rows) return;
    const jsonStr = JSON.stringify(compilerResult.executionResult.rows, null, 2);
    const blob = new Blob([jsonStr], { type: 'application/json;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `sqlgen_results_${Date.now()}.json`;
    link.click();
    URL.revokeObjectURL(url);
  };

  // Filter and pagination
  const allRows = compilerResult?.executionResult?.rows || [];
  const filteredRows = allRows.filter(row => {
    if (!searchTableTerm.trim()) return true;
    const term = searchTableTerm.toLowerCase();
    return Object.values(row).some(v => String(v).toLowerCase().includes(term));
  });

  const totalPages = Math.ceil(filteredRows.length / rowsPerPage) || 1;
  const paginatedRows = filteredRows.slice((currentPage - 1) * rowsPerPage, currentPage * rowsPerPage);

  return (
    <div className="space-y-6">
      {/* Workspace Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-slate-200 dark:border-slate-800">
        <div>
          <h1 className="text-xl font-bold text-slate-900 dark:text-white font-display flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-blue-600 dark:text-blue-400" />
            Natural Language Query Studio
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Enterprise natural language compiler with live 8-stage pipeline inspection, multi-table JOINs, subqueries, and error recovery.
          </p>
        </div>

        {/* View Switcher: Output Grid vs Pipeline Inspector */}
        <div className="flex items-center gap-1.5 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg text-xs font-medium">
          <button
            onClick={() => setActiveViewMode('results')}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md transition-colors ${
              activeViewMode === 'results'
                ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs font-semibold'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <TableIcon className="w-3.5 h-3.5" />
            <span>Result Grid</span>
          </button>
          <button
            onClick={() => setActiveViewMode('pipeline')}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md transition-colors ${
              activeViewMode === 'pipeline'
                ? 'bg-white dark:bg-slate-900 text-blue-600 dark:text-blue-400 shadow-xs font-semibold'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <GitCommit className="w-3.5 h-3.5" />
            <span>8-Stage Pipeline Inspector</span>
          </button>
        </div>
      </div>

      {/* Main Studio Input Area */}
      <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
        <div className="flex items-center justify-between mb-2">
          <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
            Natural Language Query (English)
          </label>
          <span className="text-[11px] text-slate-500 font-mono">
            SQLite Database · Multi-Table Aware
          </span>
        </div>

        <div className="relative">
          <textarea
            value={nlQuery}
            onChange={(e) => setNlQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) {
                handleTranslateAndExecute();
              }
            }}
            rows={3}
            placeholder="Type your query in plain English (e.g. Find each student name and their department HOD)..."
            className="w-full p-3.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 font-sans leading-relaxed resize-none"
          />
        </div>

        {/* Action Controls */}
        <div className="flex items-center justify-between mt-3 pt-2 border-t border-slate-100 dark:border-slate-800">
          <div className="flex items-center gap-2">
            <button
              onClick={handleClear}
              className="flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400 text-xs hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Clear</span>
            </button>
            <span className="text-[11px] text-slate-400 hidden sm:inline">
              Press ⌘+Enter to execute
            </span>
          </div>

          <button
            onClick={() => handleTranslateAndExecute()}
            disabled={loading || !nlQuery.trim()}
            className="flex items-center gap-2 px-5 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold shadow-xs disabled:opacity-50 transition-colors cursor-pointer"
          >
            {loading ? (
              <>
                <div className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                <span>Compiling Pipeline...</span>
              </>
            ) : (
              <>
                <Play className="w-3.5 h-3.5 fill-current" />
                <span>Compile & Execute SQL</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Query Presets Library */}
      <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
        <div className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-3">
          Enterprise Query Presets
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
          {ENTERPRISE_QUERY_PRESETS.map((cat, cIdx) => (
            <div key={cIdx} className="space-y-1.5">
              <span className="text-[11px] font-semibold text-slate-700 dark:text-slate-300">
                {cat.category}
              </span>
              <div className="space-y-1">
                {cat.queries.map((q, qIdx) => (
                  <button
                    key={qIdx}
                    onClick={() => {
                      setNlQuery(q);
                      handleTranslateAndExecute(q);
                    }}
                    className={`w-full text-left p-2 rounded text-xs border transition-colors truncate block ${
                      nlQuery === q
                        ? 'bg-blue-50 dark:bg-blue-950/60 border-blue-400 text-blue-800 dark:text-blue-200 font-medium'
                        : 'bg-slate-50 dark:bg-slate-800/40 border-slate-200 dark:border-slate-700/60 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                    }`}
                    title={q}
                  >
                    {q}
                  </button>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Typo Correction & Fuzzy Suggestion Banner */}
      {compilerResult?.fuzzyCorrections && compilerResult.fuzzyCorrections.length > 0 && (
        <div className="p-3.5 rounded-lg border border-teal-200 dark:border-teal-800/60 bg-teal-50 dark:bg-teal-950/30 text-teal-900 dark:text-teal-200 text-xs flex items-center justify-between">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-teal-600 dark:text-teal-400 shrink-0" />
            <span>
              <strong>Fuzzy Recovery Applied:</strong> Auto-corrected typos:{' '}
              {compilerResult.fuzzyCorrections.map((f, i) => (
                <span key={i} className="font-mono bg-teal-100 dark:bg-teal-900/40 px-1 py-0.5 rounded mx-1">
                  "{f.original}" → {f.suggested}
                </span>
              ))}
            </span>
          </div>
        </div>
      )}

      {/* Synthesized SQL Panel */}
      {compilerResult && (
        <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Terminal className="w-4 h-4 text-blue-600 dark:text-blue-400" />
              <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                Synthesized Relational SQL
              </h3>
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={handleCopySql}
                className="flex items-center gap-1 px-2.5 py-1 rounded bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 text-xs font-medium transition-colors"
              >
                {copied ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copied ? 'Copied' : 'Copy SQL'}</span>
              </button>

              <button
                onClick={() => onNavigateToConsole(compilerResult.generatedSql)}
                className="flex items-center gap-1 px-2.5 py-1 rounded bg-blue-50 dark:bg-blue-950/60 border border-blue-200 dark:border-blue-800 hover:bg-blue-100 text-blue-700 dark:text-blue-300 text-xs font-medium transition-colors"
              >
                <Terminal className="w-3.5 h-3.5" />
                <span>Open in SQL Editor</span>
              </button>
            </div>
          </div>

          <SqlHighlighter sql={compilerResult.generatedSql} />

          {/* Quick Execution Metadata strip */}
          {compilerResult.executionResult && (
            <div className="flex flex-wrap items-center gap-4 text-xs text-slate-500 dark:text-slate-400 pt-2 border-t border-slate-100 dark:border-slate-800">
              <div className="flex items-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                <span className="font-semibold text-slate-800 dark:text-slate-200">Execution Status:</span>
                <span>Success</span>
              </div>
              <span className="text-slate-300 dark:text-slate-700">·</span>
              <div className="flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
                <span className="font-semibold text-slate-800 dark:text-slate-200">Execution Time:</span>
                <span className="font-mono tabular-nums">{compilerResult.executionResult.executionTimeMs} ms</span>
              </div>
              <span className="text-slate-300 dark:text-slate-700">·</span>
              <div className="flex items-center gap-1.5">
                <TableIcon className="w-3.5 h-3.5 text-purple-600 dark:text-purple-400" />
                <span className="font-semibold text-slate-800 dark:text-slate-200">Rows Returned:</span>
                <span className="font-mono tabular-nums">{compilerResult.executionResult.rowCount}</span>
              </div>
            </div>
          )}
        </div>
      )}

      {/* VIEW MODE 1: RESULT GRID */}
      {activeViewMode === 'results' && compilerResult?.executionResult && (
        <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
          {/* Table Header & Controls */}
          <div className="p-4 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3 bg-slate-50/50 dark:bg-slate-950/40">
            <div className="flex items-center gap-2">
              <span className="text-sm font-semibold text-slate-800 dark:text-slate-200">
                Query Result Records
              </span>
              <span className="text-xs text-slate-500 font-mono">
                ({filteredRows.length} total)
              </span>
            </div>

            <div className="flex items-center gap-2">
              <input
                type="text"
                value={searchTableTerm}
                onChange={(e) => {
                  setSearchTableTerm(e.target.value);
                  setCurrentPage(1);
                }}
                placeholder="Filter results..."
                className="px-2.5 py-1 text-xs rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-200 focus:outline-none"
              />

              <button
                onClick={exportResultsToCsv}
                className="flex items-center gap-1 px-2.5 py-1 rounded bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 text-xs font-medium transition-colors"
              >
                <Download className="w-3 h-3" />
                <span>CSV</span>
              </button>

              <button
                onClick={exportResultsToJson}
                className="flex items-center gap-1 px-2.5 py-1 rounded bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 text-xs font-medium transition-colors"
              >
                <Download className="w-3 h-3" />
                <span>JSON</span>
              </button>
            </div>
          </div>

          {/* Grid */}
          <div className="overflow-x-auto">
            {paginatedRows.length > 0 ? (
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-100 dark:bg-slate-800/80 text-slate-600 dark:text-slate-300 font-semibold border-b border-slate-200 dark:border-slate-700">
                  <tr>
                    <th className="py-2.5 px-4 w-12 text-center font-mono">#</th>
                    {compilerResult.executionResult.columns.map((col, idx) => (
                      <th key={idx} className="py-2.5 px-4 font-mono">
                        {col}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-slate-800 dark:text-slate-200 font-sans">
                  {paginatedRows.map((row, rIdx) => (
                    <tr
                      key={rIdx}
                      className="hover:bg-slate-50/80 dark:hover:bg-slate-800/50 transition-colors"
                    >
                      <td className="py-2.5 px-4 text-center font-mono text-slate-400 text-[11px]">
                        {(currentPage - 1) * rowsPerPage + rIdx + 1}
                      </td>
                      {compilerResult.executionResult!.columns.map((col, cIdx) => (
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
                No matching records found.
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

      {/* VIEW MODE 2: LIVE 8-STAGE COMPILER PIPELINE INSPECTOR */}
      {activeViewMode === 'pipeline' && compilerResult && (
        <div className="space-y-4">
          <StageStepper
            currentStage={currentInspectorStage}
            onSelectStage={setCurrentInspectorStage}
            onNext={() => setCurrentInspectorStage(s => Math.min(8, s + 1))}
            onPrev={() => setCurrentInspectorStage(s => Math.max(1, s - 1))}
            onReset={() => setCurrentInspectorStage(1)}
            onRunAll={() => setCurrentInspectorStage(8)}
          />

          {/* Active Stage View */}
          <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
            {/* Stage 1: Input Processing */}
            {currentInspectorStage === 1 && (
              <div className="space-y-4">
                <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                    Phase 1: Lexical Normalization & Preprocessing
                  </h3>
                  <span className="text-xs font-mono text-blue-600 dark:text-blue-400">
                    STAGE 1 OF 8
                  </span>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                  <div className="p-3.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 space-y-1">
                    <span className="font-semibold text-slate-500 uppercase text-[10px]">Raw Input String:</span>
                    <p className="font-mono text-slate-900 dark:text-slate-100">{compilerResult.originalQuery}</p>
                  </div>
                  <div className="p-3.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 space-y-1">
                    <span className="font-semibold text-slate-500 uppercase text-[10px]">Normalized Lexical Form:</span>
                    <p className="font-mono text-blue-600 dark:text-blue-400">{compilerResult.normalizedQuery}</p>
                  </div>
                </div>
              </div>
            )}

            {/* Stage 2: Tokens Stream */}
            {currentInspectorStage === 2 && (
              <div className="space-y-4">
                <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                    Phase 2: Lexical Analysis & Token Stream
                  </h3>
                  <span className="text-xs font-mono text-indigo-600 dark:text-indigo-400">
                    {compilerResult.tokens.length} Typed Tokens
                  </span>
                </div>
                <TokenStream tokens={compilerResult.tokens} />
              </div>
            )}

            {/* Stage 3: Syntax Analysis / AST */}
            {currentInspectorStage === 3 && (
              <div className="space-y-4">
                <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                    Phase 3: Syntax Analysis & Abstract Syntax Tree
                  </h3>
                  <span className="text-xs font-mono text-purple-600 dark:text-purple-400">
                    Recursive-Descent AST
                  </span>
                </div>
                <AstVisualizer ast={compilerResult.ast} />
              </div>
            )}

            {/* Stage 4: Semantic Analysis */}
            {currentInspectorStage === 4 && (
              <div className="space-y-4">
                <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                    Phase 4: Semantic Analysis & Schema Verification
                  </h3>
                  <span className="text-xs font-mono text-teal-600 dark:text-teal-400">
                    Catalog Binding
                  </span>
                </div>
                <SemanticReportView report={compilerResult.semanticReport} />
              </div>
            )}

            {/* Stage 5: Symbol Table */}
            {currentInspectorStage === 5 && (
              <div className="space-y-4">
                <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                    Phase 5: Scoped Symbol Table
                  </h3>
                  <span className="text-xs font-mono text-sky-600 dark:text-sky-400">
                    {compilerResult.symbolTable.length} Symbols Resolved
                  </span>
                </div>
                <SymbolTableView symbols={compilerResult.symbolTable} />
              </div>
            )}

            {/* Stage 6: Intermediate Representation */}
            {currentInspectorStage === 6 && (
              <div className="space-y-4">
                <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                    Phase 6: Intermediate Representation & Three-Address Code
                  </h3>
                  <span className="text-xs font-mono text-amber-600 dark:text-amber-400">
                    Relational Algebra & Quadruples
                  </span>
                </div>
                <IrCodeView ir={compilerResult.intermediateRepresentation} />
              </div>
            )}

            {/* Stage 7: SQL Code Generation */}
            {currentInspectorStage === 7 && (
              <div className="space-y-4">
                <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                    Phase 7: SQL Code Generation & Prepared Statement
                  </h3>
                  <span className="text-xs font-mono text-emerald-600 dark:text-emerald-400">
                    Target Code Synthesis
                  </span>
                </div>
                <div className="space-y-3">
                  <div>
                    <span className="text-xs font-semibold text-slate-500 mb-1 block">Formatted ANSI SQL:</span>
                    <SqlHighlighter sql={compilerResult.generatedSql} />
                  </div>
                  <div>
                    <span className="text-xs font-semibold text-slate-500 mb-1 block">Parameterized Prepared Statement:</span>
                    <pre className="p-3 rounded-lg bg-slate-950 text-slate-200 font-mono text-xs overflow-x-auto border border-slate-800">
                      {compilerResult.parameterizedSql}
                    </pre>
                  </div>
                  {compilerResult.parameters.length > 0 && (
                    <div className="text-xs">
                      <span className="font-semibold text-slate-500">Bound Parameters: </span>
                      <span className="font-mono bg-slate-100 dark:bg-slate-800 px-2 py-0.5 rounded text-blue-600 dark:text-blue-400">
                        {JSON.stringify(compilerResult.parameters)}
                      </span>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Stage 8: Execution */}
            {currentInspectorStage === 8 && (
              <div className="space-y-4">
                <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                    Phase 8: SQLite Engine Execution
                  </h3>
                  <span className="text-xs font-mono text-rose-600 dark:text-rose-400">
                    Final Result
                  </span>
                </div>
                {compilerResult.executionResult ? (
                  <div className="space-y-3">
                    <div className="p-3 rounded-lg border border-emerald-200 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-900 dark:text-emerald-100 text-xs flex items-center justify-between">
                      <span>Execution succeeded in <strong>{compilerResult.executionResult.executionTimeMs} ms</strong></span>
                      <span>{compilerResult.executionResult.rowCount} rows returned</span>
                    </div>
                    <button
                      onClick={() => setActiveViewMode('results')}
                      className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-semibold transition-colors"
                    >
                      View Full Table in Result Grid
                    </button>
                  </div>
                ) : (
                  <div className="text-xs text-slate-500">Execution skipped or unavailable.</div>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
