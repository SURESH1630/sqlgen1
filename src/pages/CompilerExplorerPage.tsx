import React, { useState, useEffect } from 'react';
import { apiClient } from '../services/api';
import { CompilerPipelineResult } from '../types';
import { StageStepper, STAGES } from '../components/compiler/StageStepper';
import { TokenStream } from '../components/compiler/TokenStream';
import { AstVisualizer } from '../components/compiler/AstVisualizer';
import { SemanticReportView } from '../components/compiler/SemanticReportView';
import { SymbolTableView } from '../components/compiler/SymbolTableView';
import { IrCodeView } from '../components/compiler/IrCodeView';
import { SqlHighlighter } from '../components/common/SqlHighlighter';
import { SAMPLE_QUERIES } from './StudioPage';
import {
  GitCommit,
  CheckCircle2,
  Clock,
  LayoutGrid,
  Maximize2,
  Minimize2,
  Sparkles,
  ArrowRight
} from 'lucide-react';

interface CompilerExplorerPageProps {
  initialQuery?: string;
  initialResult?: CompilerPipelineResult | null;
}

export const CompilerExplorerPage: React.FC<CompilerExplorerPageProps> = ({
  initialQuery = 'Find students from Chennai whose CGPA is above 8.',
  initialResult = null
}) => {
  const [query, setQuery] = useState(initialQuery);
  const [currentStage, setCurrentStage] = useState(1);
  const [viewMode, setViewMode] = useState<'step' | 'full'>('step');
  const [compilerResult, setCompilerResult] = useState<CompilerPipelineResult | null>(initialResult);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!compilerResult) {
      runPipeline(query);
    }
  }, []);

  const runPipeline = async (queryText = query) => {
    if (!queryText.trim()) return;
    setLoading(true);
    try {
      const res = await apiClient.compileQuery(queryText, true);
      setCompilerResult(res);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleNext = () => {
    setCurrentStage(prev => Math.min(8, prev + 1));
  };

  const handlePrev = () => {
    setCurrentStage(prev => Math.max(1, prev - 1));
  };

  const handleReset = () => {
    setCurrentStage(1);
  };

  const handleRunAll = () => {
    runPipeline();
    setCurrentStage(8);
  };

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-slate-200 dark:border-slate-800">
        <div>
          <h1 className="text-xl font-bold text-slate-900 dark:text-white font-display flex items-center gap-2">
            <GitCommit className="w-5 h-5 text-purple-600 dark:text-purple-400" />
            8-Stage Compiler Explorer & Pipeline Inspector
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Real compiler data structures: Tokens, Abstract Syntax Tree, Schema Binding, Symbol Table, IR, Code Gen, and Execution.
          </p>
        </div>

        {/* View Mode Toggle */}
        <div className="flex items-center gap-2">
          <button
            onClick={() => setViewMode(v => v === 'step' ? 'full' : 'step')}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 text-xs font-medium hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors"
          >
            {viewMode === 'step' ? (
              <>
                <Maximize2 className="w-3.5 h-3.5" />
                <span>Expand All 8 Stages</span>
              </>
            ) : (
              <>
                <Minimize2 className="w-3.5 h-3.5" />
                <span>Step-by-Step Mode</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Query Bar */}
      <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Type any natural language query..."
            className="flex-1 px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-purple-500 font-sans"
          />
          <button
            onClick={() => runPipeline()}
            disabled={loading}
            className="px-4 py-2 rounded-lg bg-purple-600 hover:bg-purple-700 text-white text-xs font-semibold shadow-xs disabled:opacity-50 transition-colors shrink-0 flex items-center justify-center gap-1.5"
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>{loading ? 'Compiling...' : 'Run Pipeline'}</span>
          </button>
        </div>

        {/* Quick benchmark chips */}
        <div className="flex flex-wrap items-center gap-1.5 mt-3 pt-3 border-t border-slate-100 dark:border-slate-800 text-xs">
          <span className="text-[11px] text-slate-400 font-medium mr-1">Benchmarks:</span>
          {SAMPLE_QUERIES.slice(0, 5).map((q: string, i: number) => (
            <button
              key={i}
              onClick={() => {
                setQuery(q);
                runPipeline(q);
              }}
              className="text-[11px] px-2 py-0.5 rounded border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors truncate max-w-xs"
            >
              {q}
            </button>
          ))}
        </div>
      </div>

      {/* Interactive Stage Stepper */}
      {viewMode === 'step' && (
        <StageStepper
          currentStage={currentStage}
          onSelectStage={setCurrentStage}
          onNext={handleNext}
          onPrev={handlePrev}
          onReset={handleReset}
          onRunAll={handleRunAll}
          isProcessing={loading}
        />
      )}

      {/* Stage Inspection Canvas */}
      {compilerResult && (
        <div className="space-y-6">
          {/* STEP-BY-STEP VIEW: Show active stage */}
          {viewMode === 'step' && (
            <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
              <div className="flex items-center justify-between pb-3 mb-4 border-b border-slate-100 dark:border-slate-800">
                <div>
                  <span className="text-xs font-mono font-bold text-purple-600 dark:text-purple-400 uppercase">
                    Stage 0{currentStage}
                  </span>
                  <h3 className="text-base font-bold text-slate-900 dark:text-white font-display">
                    {STAGES[currentStage - 1].name}
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    {STAGES[currentStage - 1].desc}
                  </p>
                </div>
              </div>

              {/* Stage 1: Input Processing */}
              {currentStage === 1 && (
                <div className="space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs font-mono">
                    <div className="p-4 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
                      <div className="text-slate-500 text-[11px] font-sans font-semibold mb-1">Raw User Input</div>
                      <div className="text-sm font-bold text-slate-900 dark:text-slate-100">
                        "{compilerResult.originalQuery}"
                      </div>
                    </div>
                    <div className="p-4 rounded-lg bg-blue-50/60 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-900/50">
                      <div className="text-blue-600 dark:text-blue-400 text-[11px] font-sans font-semibold mb-1">
                        Normalized Lexical Input Stream
                      </div>
                      <div className="text-sm font-bold text-blue-950 dark:text-blue-200">
                        "{compilerResult.normalizedQuery}"
                      </div>
                    </div>
                  </div>

                  <div className="p-4 rounded-lg border border-slate-200 dark:border-slate-800 text-xs">
                    <h4 className="font-semibold text-slate-900 dark:text-white mb-2">
                      Input Preprocessing Transformations Applied
                    </h4>
                    <ul className="space-y-1.5 text-slate-600 dark:text-slate-300">
                      <li className="flex items-center gap-2">
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
                        <span>Case folding and punctuation normalization</span>
                      </li>
                      <li className="flex items-center gap-2">
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
                        <span>Word-to-numeral synthesis (e.g. "top five" mapped to "top 5")</span>
                      </li>
                      <li className="flex items-center gap-2">
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
                        <span>Relational operator canonicalization ("greater than" mapped to "&gt;")</span>
                      </li>
                    </ul>
                  </div>
                </div>
              )}

              {/* Stage 2: Lexical Analysis */}
              {currentStage === 2 && (
                <TokenStream tokens={compilerResult.tokens} />
              )}

              {/* Stage 3: Syntax Analysis (AST) */}
              {currentStage === 3 && (
                <AstVisualizer ast={compilerResult.ast} />
              )}

              {/* Stage 4: Semantic Analysis */}
              {currentStage === 4 && (
                <SemanticReportView report={compilerResult.semanticReport} />
              )}

              {/* Stage 5: Symbol Table */}
              {currentStage === 5 && (
                <SymbolTableView symbols={compilerResult.symbolTable} />
              )}

              {/* Stage 6: Intermediate Representation */}
              {currentStage === 6 && (
                <IrCodeView ir={compilerResult.intermediateRepresentation} />
              )}

              {/* Stage 7: SQL Code Generation */}
              {currentStage === 7 && (
                <div className="space-y-4">
                  <SqlHighlighter sql={compilerResult.generatedSql} />
                  <div className="p-4 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-xs font-mono">
                    <div className="font-semibold text-slate-700 dark:text-slate-300 mb-1 font-sans">
                      Parameterized Prepared Statement (SQL Injection Safe)
                    </div>
                    <code className="text-slate-900 dark:text-slate-100">{compilerResult.parameterizedSql}</code>
                    {compilerResult.parameters.length > 0 && (
                      <div className="mt-2 text-slate-500">
                        Bound Parameter Values: [{compilerResult.parameters.map(p => JSON.stringify(p)).join(', ')}]
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* Stage 8: SQL Execution */}
              {currentStage === 8 && (
                <div className="space-y-4">
                  {compilerResult.executionResult && (
                    <>
                      <div className="flex flex-wrap items-center gap-4 p-4 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs font-mono">
                        <div>
                          Status: <span className="text-emerald-600 font-bold">SUCCESS (200 OK)</span>
                        </div>
                        <div>
                          Latency: <span className="text-amber-600 font-bold">{compilerResult.executionResult.executionTimeMs} ms</span>
                        </div>
                        <div>
                          Rows: <span className="font-bold">{compilerResult.executionResult.rowCount}</span>
                        </div>
                        <div>
                          Database: <span className="text-teal-600 font-bold">SQLite (/data/sqlgen.db)</span>
                        </div>
                      </div>

                      <div className="rounded-lg border border-slate-200 dark:border-slate-800 overflow-x-auto">
                        <table className="w-full text-left text-xs font-mono">
                          <thead className="bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
                            <tr>
                              {compilerResult.executionResult.columns.map(c => (
                                <th key={c} className="py-2.5 px-4">{c}</th>
                              ))}
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                            {compilerResult.executionResult.rows.slice(0, 15).map((r, i) => (
                              <tr key={i} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                                {compilerResult.executionResult!.columns.map(c => (
                                  <td key={c} className="py-2 px-4">{String(r[c])}</td>
                                ))}
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </>
                  )}
                </div>
              )}
            </div>
          )}

          {/* FULL EXPANDED VIEW: All 8 stages simultaneously */}
          {viewMode === 'full' && (
            <div className="space-y-8">
              {/* Stage 1 */}
              <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
                <h3 className="text-sm font-bold text-slate-900 dark:text-white mb-3">
                  01. Natural Language Input Normalization
                </h3>
                <div className="p-3 bg-slate-50 dark:bg-slate-950 rounded-md text-xs font-mono">
                  Input: "{compilerResult.originalQuery}" → Normalized: "{compilerResult.normalizedQuery}"
                </div>
              </div>

              {/* Stage 2 */}
              <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
                <h3 className="text-sm font-bold text-slate-900 dark:text-white mb-3">
                  02. Lexical Analysis (Tokens & Scanning)
                </h3>
                <TokenStream tokens={compilerResult.tokens} />
              </div>

              {/* Stage 3 */}
              <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
                <h3 className="text-sm font-bold text-slate-900 dark:text-white mb-3">
                  03. Syntax Analysis & Abstract Syntax Tree
                </h3>
                <AstVisualizer ast={compilerResult.ast} />
              </div>

              {/* Stage 4 */}
              <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
                <h3 className="text-sm font-bold text-slate-900 dark:text-white mb-3">
                  04. Semantic Schema Binding & Invariant Analysis
                </h3>
                <SemanticReportView report={compilerResult.semanticReport} />
              </div>

              {/* Stage 5 */}
              <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
                <h3 className="text-sm font-bold text-slate-900 dark:text-white mb-3">
                  05. Scoped Symbol Table Management
                </h3>
                <SymbolTableView symbols={compilerResult.symbolTable} />
              </div>

              {/* Stage 6 */}
              <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
                <h3 className="text-sm font-bold text-slate-900 dark:text-white mb-3">
                  06. Intermediate Representation & Relational Algebra
                </h3>
                <IrCodeView ir={compilerResult.intermediateRepresentation} />
              </div>

              {/* Stage 7 */}
              <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
                <h3 className="text-sm font-bold text-slate-900 dark:text-white mb-3">
                  07. SQL Code Synthesis & Parameter Binding
                </h3>
                <SqlHighlighter sql={compilerResult.generatedSql} />
              </div>

              {/* Stage 8 */}
              <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
                <h3 className="text-sm font-bold text-slate-900 dark:text-white mb-3">
                  08. SQL Execution & Relational Records
                </h3>
                {compilerResult.executionResult && (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs font-mono">
                      <thead className="bg-slate-100 dark:bg-slate-800">
                        <tr>
                          {compilerResult.executionResult.columns.map(c => (
                            <th key={c} className="py-2 px-3">{c}</th>
                          ))}
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                        {compilerResult.executionResult.rows.slice(0, 10).map((r, i) => (
                          <tr key={i}>
                            {compilerResult.executionResult!.columns.map(c => (
                              <td key={c} className="py-2 px-3">{String(r[c])}</td>
                            ))}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
