import React from 'react';
import { IntermediateRepresentation } from '../../types';
import { Binary, FunctionSquare, Cpu } from 'lucide-react';

interface IrCodeViewProps {
  ir: IntermediateRepresentation;
}

export const IrCodeView: React.FC<IrCodeViewProps> = ({ ir }) => {
  return (
    <div className="space-y-4">
      {/* Relational Algebra Card */}
      <div className="rounded-lg border border-indigo-200 dark:border-indigo-900/60 bg-indigo-50/50 dark:bg-indigo-950/20 p-4">
        <div className="flex items-center gap-2 mb-2 text-indigo-700 dark:text-indigo-300 font-semibold text-xs">
          <FunctionSquare className="w-4 h-4" />
          <span>Relational Algebra Canonical Formula</span>
        </div>
        <div className="p-3 bg-white dark:bg-slate-900 rounded-md border border-indigo-100 dark:border-indigo-900/50 font-mono text-sm text-indigo-950 dark:text-indigo-200 overflow-x-auto">
          {ir.relationalAlgebra}
        </div>
        <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-2">
          Mathematical relational operator encoding: <strong className="font-mono">π</strong> = Project, <strong className="font-mono">σ</strong> = Select/Filter, <strong className="font-mono">τ</strong> = Sort, <strong className="font-mono">λ</strong> = Limit.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Three Address Code / Instruction Quadruples */}
        <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-900 text-slate-100 p-4 font-mono text-xs">
          <div className="flex items-center gap-2 mb-3 pb-2 border-b border-slate-800 text-slate-300 font-semibold font-sans">
            <Cpu className="w-4 h-4 text-emerald-400" />
            <span>Three-Address Code (TAC) Quadruples</span>
          </div>
          <div className="space-y-1.5 overflow-x-auto">
            {ir.threeAddressCode.map((line, idx) => (
              <div
                key={idx}
                className={`${line.startsWith('//') ? 'text-slate-500 italic' : line.startsWith('EMIT') ? 'text-amber-400 font-bold' : 'text-slate-200'}`}
              >
                {line}
              </div>
            ))}
          </div>
        </div>

        {/* Structured IR Key-Value Model */}
        <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 text-xs font-mono">
          <div className="flex items-center gap-2 mb-3 pb-2 border-b border-slate-200 dark:border-slate-800 text-slate-800 dark:text-slate-200 font-semibold font-sans">
            <Binary className="w-4 h-4 text-blue-600 dark:text-blue-400" />
            <span>Structured IR Node Metadata</span>
          </div>
          <pre className="p-3 rounded bg-slate-50 dark:bg-slate-950 text-slate-800 dark:text-slate-200 overflow-x-auto leading-relaxed">
            {JSON.stringify(
              {
                operation: ir.operation,
                sourceTable: ir.sourceTable,
                projections: ir.projections,
                conditions: ir.conditions,
                ordering: ir.ordering,
                limit: ir.limit
              },
              null,
              2
            )}
          </pre>
        </div>
      </div>
    </div>
  );
};
