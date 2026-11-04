import React, { useState } from 'react';
import { CompilerToken } from '../../types';

interface TokenStreamProps {
  tokens: CompilerToken[];
}

export const TokenStream: React.FC<TokenStreamProps> = ({ tokens }) => {
  const [filter, setFilter] = useState<string>('ALL');
  const [selectedToken, setSelectedToken] = useState<CompilerToken | null>(null);

  const filteredTokens = filter === 'ALL'
    ? tokens
    : tokens.filter(t => t.type === filter);

  const getTypeBadgeClass = (type: string) => {
    switch (type) {
      case 'KEYWORD':
        return 'bg-slate-100 text-slate-800 dark:bg-slate-800 dark:text-slate-200 border-slate-300 dark:border-slate-700';
      case 'IDENTIFIER_TABLE':
        return 'bg-teal-50 text-teal-800 dark:bg-teal-950/60 dark:text-teal-300 border-teal-300 dark:border-teal-800';
      case 'IDENTIFIER_COLUMN':
        return 'bg-sky-50 text-sky-800 dark:bg-sky-950/60 dark:text-sky-300 border-sky-300 dark:border-sky-800';
      case 'OPERATOR':
        return 'bg-indigo-50 text-indigo-800 dark:bg-indigo-950/60 dark:text-indigo-300 border-indigo-300 dark:border-indigo-800';
      case 'LITERAL_STRING':
        return 'bg-emerald-50 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300 border-emerald-300 dark:border-emerald-800';
      case 'LITERAL_NUMBER':
        return 'bg-amber-50 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300 border-amber-300 dark:border-amber-800';
      case 'AGGREGATE':
        return 'bg-purple-50 text-purple-800 dark:bg-purple-950/60 dark:text-purple-300 border-purple-300 dark:border-purple-800';
      case 'ORDER_DIR':
      case 'LIMIT':
        return 'bg-blue-50 text-blue-800 dark:bg-blue-950/60 dark:text-blue-300 border-blue-300 dark:border-blue-800';
      default:
        return 'bg-zinc-100 text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300 border-zinc-300 dark:border-zinc-700';
    }
  };

  return (
    <div className="space-y-4">
      {/* Visual Token Stream Chips */}
      <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
        <div className="text-xs font-semibold text-slate-500 dark:text-slate-400 mb-2.5">
          Scanned Token Stream ({tokens.length} tokens extracted)
        </div>
        <div className="flex flex-wrap gap-2">
          {tokens.map((token) => (
            <button
              key={token.tokenNumber}
              onClick={() => setSelectedToken(token)}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-mono border transition-all ${getTypeBadgeClass(token.type)} ${selectedToken?.tokenNumber === token.tokenNumber ? 'ring-2 ring-blue-500 scale-105' : 'hover:opacity-90'}`}
            >
              <span className="text-[10px] opacity-60">#{token.tokenNumber}</span>
              <span className="font-semibold">{token.value}</span>
              <span className="text-[10px] opacity-75">({token.type})</span>
            </button>
          ))}
        </div>
      </div>

      {/* Filter Tabs & Token Table */}
      <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-2 p-3 bg-slate-50 dark:bg-slate-950/50 border-b border-slate-200 dark:border-slate-800">
          <span className="text-sm font-semibold text-slate-800 dark:text-slate-200">
            Lexical Analysis Token Table
          </span>
          {/* Segmented Filter */}
          <div className="flex items-center gap-1 p-0.5 bg-slate-200 dark:bg-slate-800 rounded-lg text-xs font-medium">
            {['ALL', 'KEYWORD', 'IDENTIFIER_COLUMN', 'OPERATOR', 'LITERAL_STRING', 'LITERAL_NUMBER', 'AGGREGATE'].map((type) => (
              <button
                key={type}
                onClick={() => setFilter(type)}
                className={`px-2.5 py-1 rounded-md transition-colors ${filter === type ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs' : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'}`}
              >
                {type === 'ALL' ? 'All' : type.replace('IDENTIFIER_', '').replace('LITERAL_', '')}
              </button>
            ))}
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50/80 dark:bg-slate-950/30 text-slate-500 dark:text-slate-400 font-semibold border-b border-slate-200 dark:border-slate-800">
              <tr>
                <th className="py-2.5 px-4 font-mono">Token #</th>
                <th className="py-2.5 px-4 font-mono">Lexeme Value</th>
                <th className="py-2.5 px-4">Token Type</th>
                <th className="py-2.5 px-4">Lexical Role & Description</th>
                <th className="py-2.5 px-4 font-mono">Span [Start, End]</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60 font-mono">
              {filteredTokens.map((token) => (
                <tr
                  key={token.tokenNumber}
                  onClick={() => setSelectedToken(token)}
                  className={`hover:bg-slate-50 dark:hover:bg-slate-800/40 cursor-pointer transition-colors ${selectedToken?.tokenNumber === token.tokenNumber ? 'bg-blue-50/60 dark:bg-blue-950/30' : ''}`}
                >
                  <td className="py-2 px-4 text-slate-400 tabular-nums">#{token.tokenNumber}</td>
                  <td className="py-2 px-4 font-bold text-slate-900 dark:text-slate-100">{token.value}</td>
                  <td className="py-2 px-4 font-sans">
                    <span className={`inline-block px-2 py-0.5 rounded text-[11px] font-semibold border ${getTypeBadgeClass(token.type)}`}>
                      {token.type}
                    </span>
                  </td>
                  <td className="py-2 px-4 font-sans text-slate-600 dark:text-slate-300">{token.description}</td>
                  <td className="py-2 px-4 text-slate-400 tabular-nums">[{token.startIndex}, {token.endIndex}]</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
