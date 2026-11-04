import React, { useState } from 'react';
import { SymbolTableEntry } from '../../types';

interface SymbolTableViewProps {
  symbols: SymbolTableEntry[];
}

export const SymbolTableView: React.FC<SymbolTableViewProps> = ({ symbols }) => {
  const [filter, setFilter] = useState<string>('ALL');

  const filteredSymbols = filter === 'ALL'
    ? symbols
    : symbols.filter(s => s.type === filter);

  return (
    <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-2 p-3 bg-slate-50 dark:bg-slate-950/50 border-b border-slate-200 dark:border-slate-800">
        <div>
          <h4 className="text-sm font-semibold text-slate-800 dark:text-slate-200">
            Active Compiler Symbol Table ({symbols.length} symbols registered)
          </h4>
          <span className="text-xs text-slate-500 dark:text-slate-400">
            Populated from SQLite catalog schema bindings and query scope
          </span>
        </div>

        {/* Filter buttons */}
        <div className="flex items-center gap-1 p-0.5 bg-slate-200 dark:bg-slate-800 rounded-lg text-xs font-medium">
          {['ALL', 'TABLE', 'COLUMN', 'AGGREGATE_ALIAS', 'LITERAL_PARAM'].map((t) => (
            <button
              key={t}
              onClick={() => setFilter(t)}
              className={`px-2.5 py-1 rounded-md transition-colors ${filter === t ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs' : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'}`}
            >
              {t === 'ALL' ? 'All' : t.replace('_', ' ')}
            </button>
          ))}
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs font-mono">
          <thead className="bg-slate-50/80 dark:bg-slate-950/30 text-slate-500 dark:text-slate-400 font-semibold border-b border-slate-200 dark:border-slate-800">
            <tr>
              <th className="py-2.5 px-4">Identifier</th>
              <th className="py-2.5 px-4 font-sans">Symbol Type</th>
              <th className="py-2.5 px-4">Base Table</th>
              <th className="py-2.5 px-4">Data Type Affinity</th>
              <th className="py-2.5 px-4 font-sans">Semantic Description</th>
              <th className="py-2.5 px-4 font-sans">Scope</th>
              <th className="py-2.5 px-4 font-sans">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60">
            {filteredSymbols.map((sym, idx) => (
              <tr key={idx} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40 transition-colors">
                <td className="py-2.5 px-4 font-bold text-slate-900 dark:text-slate-100">{sym.identifier}</td>
                <td className="py-2.5 px-4 font-sans">
                  <span className={`inline-block px-2 py-0.5 rounded text-[11px] font-semibold ${sym.type === 'TABLE' ? 'bg-teal-100 text-teal-800 dark:bg-teal-950 dark:text-teal-300' : sym.type === 'COLUMN' ? 'bg-sky-100 text-sky-800 dark:bg-sky-950 dark:text-sky-300' : sym.type === 'AGGREGATE_ALIAS' ? 'bg-purple-100 text-purple-800 dark:bg-purple-950 dark:text-purple-300' : 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300'}`}>
                    {sym.type}
                  </span>
                </td>
                <td className="py-2.5 px-4 text-slate-600 dark:text-slate-400">{sym.table}</td>
                <td className="py-2.5 px-4 text-slate-500 dark:text-slate-400">{sym.dataType}</td>
                <td className="py-2.5 px-4 font-sans text-slate-700 dark:text-slate-300">{sym.description}</td>
                <td className="py-2.5 px-4 font-sans text-slate-500 dark:text-slate-400">{sym.scope}</td>
                <td className="py-2.5 px-4 font-sans">
                  <span className={`inline-block px-2 py-0.5 rounded text-[11px] font-semibold ${sym.status === 'RESOLVED' ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800' : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400'}`}>
                    {sym.status}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};
