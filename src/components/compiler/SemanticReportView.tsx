import React from 'react';
import { SemanticCheck } from '../../types';
import { CheckCircle2, AlertTriangle, XCircle, ShieldCheck, HelpCircle } from 'lucide-react';

interface SemanticReportViewProps {
  report: {
    passed: boolean;
    checks: SemanticCheck[];
    summary: string;
    suggestions?: string[];
  };
  onApplySuggestion?: (suggestion: string) => void;
}

export const SemanticReportView: React.FC<SemanticReportViewProps> = ({ report, onApplySuggestion }) => {
  return (
    <div className="space-y-4">
      {/* Summary Banner */}
      <div
        className={`p-4 rounded-lg border flex items-start gap-3 ${
          report.passed
            ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-800 text-emerald-900 dark:text-emerald-100'
            : 'bg-rose-50 dark:bg-rose-950/40 border-rose-200 dark:border-rose-800 text-rose-900 dark:text-rose-100'
        }`}
      >
        {report.passed ? (
          <ShieldCheck className="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
        ) : (
          <XCircle className="w-5 h-5 text-rose-600 dark:text-rose-400 shrink-0 mt-0.5" />
        )}
        <div className="flex-1">
          <h4 className="font-semibold text-sm">
            {report.passed ? 'Semantic Schema Validation Succeeded' : 'Semantic Verification Notice'}
          </h4>
          <p className="text-xs opacity-90 mt-0.5">{report.summary}</p>
        </div>
      </div>

      {/* Actionable Suggestions Box if any */}
      {report.suggestions && report.suggestions.length > 0 && (
        <div className="p-3.5 rounded-lg border border-amber-200 dark:border-amber-900/60 bg-amber-50 dark:bg-amber-950/30 text-amber-900 dark:text-amber-200 text-xs">
          <div className="flex items-center gap-1.5 font-semibold mb-1 text-amber-800 dark:text-amber-300">
            <HelpCircle className="w-4 h-4" />
            <span>Fuzzy Suggestions & Typo Recovery</span>
          </div>
          <div className="space-y-1 mt-1.5">
            {report.suggestions.map((s, idx) => (
              <div key={idx} className="flex items-center justify-between gap-2">
                <span>{s}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Semantic Check Matrix */}
      <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
        <div className="p-3 bg-slate-50 dark:bg-slate-950/50 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
          <span className="text-sm font-semibold text-slate-800 dark:text-slate-200">
            Relational Schema & Semantic Invariant Checks ({report.checks.length} verified)
          </span>
          <span className="text-xs text-slate-500 dark:text-slate-400 font-mono">
            Active Catalog Binding
          </span>
        </div>

        <div className="divide-y divide-slate-100 dark:divide-slate-800/60 text-xs">
          {report.checks.map((check) => (
            <div
              key={check.id}
              className="p-3.5 flex items-start gap-3 hover:bg-slate-50/70 dark:hover:bg-slate-800/30 transition-colors"
            >
              {check.status === 'PASSED' && (
                <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
              )}
              {check.status === 'WARNING' && (
                <AlertTriangle className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
              )}
              {check.status === 'FAILED' && (
                <XCircle className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0 mt-0.5" />
              )}

              <div className="flex-1">
                <div className="flex flex-wrap items-center gap-2 mb-1">
                  <span className="font-mono font-bold text-slate-900 dark:text-slate-100">
                    {check.target}
                  </span>
                  <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700">
                    {check.checkType}
                  </span>
                  <span
                    className={`text-[10px] font-semibold px-2 py-0.5 rounded ${
                      check.status === 'PASSED'
                        ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300'
                        : check.status === 'WARNING'
                        ? 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300'
                        : 'bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-300'
                    }`}
                  >
                    {check.status}
                  </span>
                  {check.suggestion && (
                    <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-amber-100 dark:bg-amber-900/40 text-amber-800 dark:text-amber-300">
                      Suggestion: {check.suggestion}
                    </span>
                  )}
                </div>
                <p className="text-slate-600 dark:text-slate-400 leading-normal">
                  {check.message}
                </p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
