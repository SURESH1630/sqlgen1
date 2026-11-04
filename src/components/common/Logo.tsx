import React from 'react';

export const Logo: React.FC<{ size?: 'sm' | 'md' | 'lg' }> = ({ size = 'md' }) => {
  const iconSize = size === 'sm' ? 22 : size === 'lg' ? 34 : 26;

  return (
    <div className="flex items-center gap-2.5 select-none">
      <div className="relative flex items-center justify-center rounded-lg bg-blue-600 text-white shadow-xs p-1.5 dark:bg-blue-500 shrink-0">
        <svg
          width={iconSize}
          height={iconSize}
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          {/* Relational Database Cylinder */}
          <ellipse cx="12" cy="5" rx="8" ry="2.5" />
          <path d="M4 5v5c0 1.4 3.6 2.5 8 2.5s8-1.1 8-2.5V5" />
          <path d="M4 10v5c0 1.4 3.6 2.5 8 2.5s8-1.1 8-2.5v-5" />
          {/* Compiler Lexer / AST nodes */}
          <polyline points="9 16 7 18 9 20" stroke="white" strokeWidth="2.2" />
          <polyline points="15 16 17 18 15 20" stroke="white" strokeWidth="2.2" />
        </svg>
      </div>
      <div className="flex items-center gap-1.5">
        <span className="font-bold tracking-tight text-slate-900 dark:text-white text-base font-display">
          SQL<span className="text-blue-600 dark:text-blue-400">Gen</span>
        </span>
        <span className="text-[10px] font-mono font-semibold tracking-wider text-blue-700 dark:text-blue-300 bg-blue-50 dark:bg-blue-950/80 border border-blue-200 dark:border-blue-800 rounded px-1.5 py-0.5">
          PRO
        </span>
      </div>
    </div>
  );
};
