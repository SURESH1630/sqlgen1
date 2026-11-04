import React, { useState } from 'react';
import { Copy, Check, Download } from 'lucide-react';

interface SqlHighlighterProps {
  sql: string;
  onEdit?: (sql: string) => void;
  className?: string;
}

export const SqlHighlighter: React.FC<SqlHighlighterProps> = ({ sql, className = '' }) => {
  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    navigator.clipboard.writeText(sql);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleDownload = () => {
    const blob = new Blob([sql], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `query_${Date.now()}.sql`;
    a.click();
    URL.revokeObjectURL(url);
  };

  // Syntax highlight SQL keywords
  const highlightSql = (code: string) => {
    const keywords = [
      'SELECT', 'FROM', 'WHERE', 'AND', 'OR', 'ORDER BY', 'GROUP BY',
      'LIMIT', 'COUNT', 'AVG', 'SUM', 'MIN', 'MAX', 'AS', 'DESC', 'ASC',
      'IN', 'LIKE', 'BETWEEN', 'NOT', 'IS', 'NULL', 'HAVING'
    ];

    // Escape HTML first
    let escaped = code
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');

    // String literals
    escaped = escaped.replace(/'([^']*)'/g, '<span class="text-emerald-600 dark:text-emerald-400 font-medium">\'$1\'</span>');

    // Numbers
    escaped = escaped.replace(/\b(\d+(?:\.\d+)?)\b/g, '<span class="text-amber-600 dark:text-amber-400">$1</span>');

    // Keywords
    keywords.forEach(kw => {
      const regex = new RegExp(`\\b${kw}\\b`, 'gi');
      escaped = escaped.replace(regex, `<span class="text-blue-600 dark:text-blue-400 font-bold">${kw}</span>`);
    });

    return escaped;
  };

  return (
    <div className={`relative rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-900 text-slate-100 overflow-hidden font-mono text-sm ${className}`}>
      {/* Action Header */}
      <div className="flex items-center justify-between px-3 py-2 bg-slate-950/70 border-b border-slate-800 text-xs text-slate-400">
        <span className="font-semibold text-slate-300">Generated SQL Target</span>
        <div className="flex items-center gap-1.5">
          <button
            onClick={handleCopy}
            className="flex items-center gap-1 px-2.5 py-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 transition-colors"
            title="Copy SQL"
          >
            {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
            <span>{copied ? 'Copied' : 'Copy'}</span>
          </button>
          <button
            onClick={handleDownload}
            className="flex items-center gap-1 px-2.5 py-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 transition-colors"
            title="Download .sql"
          >
            <Download className="w-3.5 h-3.5" />
            <span>.sql</span>
          </button>
        </div>
      </div>

      {/* Code Display */}
      <div className="p-4 overflow-x-auto text-sm leading-relaxed">
        <pre
          className="font-mono text-slate-100"
          dangerouslySetInnerHTML={{ __html: highlightSql(sql) }}
        />
      </div>
    </div>
  );
};
