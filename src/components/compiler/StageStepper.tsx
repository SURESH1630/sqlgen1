import React from 'react';
import { Play, SkipForward, SkipBack, RotateCcw, Check, Sparkles } from 'lucide-react';

interface StageStepperProps {
  currentStage: number; // 1 to 8
  onSelectStage: (stage: number) => void;
  onNext: () => void;
  onPrev: () => void;
  onReset: () => void;
  onRunAll: () => void;
  isProcessing?: boolean;
}

export const STAGES = [
  { id: 1, name: 'Input Processing', short: 'Normalize', desc: 'Case normalization, synonym resolution, phrase cleaning' },
  { id: 2, name: 'Lexical Analysis', short: 'Lexer', desc: 'Scanning input stream into typed tokens and lexemes' },
  { id: 3, name: 'Syntax Analysis', short: 'Parser', desc: 'Grammar analysis producing the Abstract Syntax Tree (AST)' },
  { id: 4, name: 'Semantic Analysis', short: 'Semantics', desc: 'Schema type-checking, table/column binding, read-only audit' },
  { id: 5, name: 'Symbol Table', short: 'Symbols', desc: 'Scoped symbol dictionary with catalog type affinities' },
  { id: 6, name: 'Intermediate Rep', short: 'IR', desc: 'Relational algebra & three-address quadruple synthesis' },
  { id: 7, name: 'SQL Code Gen', short: 'Code Gen', desc: 'Target SQL synthesis with parameterized query binding' },
  { id: 8, name: 'SQL Execution', short: 'Execution', desc: 'Safe prepared statement execution against SQLite engine' }
];

export const StageStepper: React.FC<StageStepperProps> = ({
  currentStage,
  onSelectStage,
  onNext,
  onPrev,
  onReset,
  onRunAll,
  isProcessing = false
}) => {
  return (
    <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
      {/* Controls Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 mb-4 pb-3 border-b border-slate-100 dark:border-slate-800">
        <div>
          <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
            Compiler Pipeline Controls
          </span>
          <div className="text-sm font-bold text-slate-900 dark:text-white">
            Stage {currentStage} of 8: {STAGES[currentStage - 1].name}
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={onPrev}
            disabled={currentStage <= 1 || isProcessing}
            className="flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 text-xs font-medium hover:bg-slate-50 dark:hover:bg-slate-700 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
          >
            <SkipBack className="w-3.5 h-3.5" />
            <span>Previous</span>
          </button>

          <button
            onClick={onNext}
            disabled={currentStage >= 8 || isProcessing}
            className="flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 text-xs font-medium hover:bg-slate-50 dark:hover:bg-slate-700 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
          >
            <span>Next</span>
            <SkipForward className="w-3.5 h-3.5" />
          </button>

          <button
            onClick={onReset}
            disabled={isProcessing}
            className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 text-xs font-medium hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors"
            title="Reset to Stage 1"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Reset</span>
          </button>

          <button
            onClick={onRunAll}
            disabled={isProcessing}
            className="flex items-center gap-1.5 px-4 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold shadow-xs transition-colors"
          >
            <Play className="w-3.5 h-3.5 fill-current" />
            <span>Run All 8 Stages</span>
          </button>
        </div>
      </div>

      {/* Progress Stepper Pills/Segments */}
      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-2">
        {STAGES.map((stage) => {
          const isCurrent = stage.id === currentStage;
          const isPassed = stage.id < currentStage;

          return (
            <button
              key={stage.id}
              onClick={() => onSelectStage(stage.id)}
              className={`p-2 rounded-lg text-left border transition-all text-xs ${isCurrent ? 'bg-blue-50 dark:bg-blue-950/60 border-blue-500 dark:border-blue-500 text-blue-900 dark:text-blue-100 ring-1 ring-blue-500' : isPassed ? 'bg-slate-50 dark:bg-slate-800/40 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800' : 'bg-transparent border-slate-200 dark:border-slate-800 text-slate-400 dark:text-slate-500 hover:border-slate-300 dark:hover:border-slate-700'}`}
            >
              <div className="flex items-center justify-between mb-1">
                <span className="font-mono text-[10px] font-bold opacity-75">
                  0{stage.id}
                </span>
                {isPassed && (
                  <Check className="w-3 h-3 text-emerald-600 dark:text-emerald-400" />
                )}
                {isCurrent && (
                  <Sparkles className="w-3 h-3 text-blue-600 dark:text-blue-400" />
                )}
              </div>
              <div className="font-semibold truncate">{stage.short}</div>
            </button>
          );
        })}
      </div>
    </div>
  );
};
