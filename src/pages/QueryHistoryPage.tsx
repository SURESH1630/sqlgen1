import React, { useState, useEffect } from 'react';
import { apiClient } from '../services/api';
import { QueryHistoryItem, SavedQueryItem } from '../types';
import {
  History,
  Bookmark,
  Search,
  Trash2,
  Play,
  RotateCcw,
  CheckCircle2,
  XCircle,
  Clock,
  Sparkles
} from 'lucide-react';
import { ActiveTab } from '../components/layout/Sidebar';

interface QueryHistoryPageProps {
  onNavigateToStudio: (nlQuery: string) => void;
  onNavigateToConsole: (sql: string) => void;
}

export const QueryHistoryPage: React.FC<QueryHistoryPageProps> = ({
  onNavigateToStudio,
  onNavigateToConsole
}) => {
  const [activeTab, setActiveTab] = useState<'history' | 'saved'>('history');
  const [history, setHistory] = useState<QueryHistoryItem[]>([]);
  const [saved, setSaved] = useState<SavedQueryItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    loadData();
  }, [activeTab, statusFilter]);

  const loadData = async () => {
    setLoading(true);
    try {
      if (activeTab === 'history') {
        const res = await apiClient.getQueryHistory(statusFilter, searchQuery);
        setHistory(res.history);
      } else {
        const res = await apiClient.getSavedQueries();
        setSaved(res.saved);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    loadData();
  };

  const handleDeleteHistory = async (id: string) => {
    try {
      await apiClient.deleteHistoryItem(id);
      setHistory(prev => prev.filter(h => h.id !== id));
    } catch (err) {
      console.error(err);
    }
  };

  const handleClearAllHistory = async () => {
    if (!window.confirm('Are you sure you want to clear all query history?')) return;
    try {
      await apiClient.clearAllHistory();
      setHistory([]);
    } catch (err) {
      console.error(err);
    }
  };

  const handleDeleteSaved = async (id: string) => {
    try {
      await apiClient.deleteSavedQuery(id);
      setSaved(prev => prev.filter(s => s.id !== id));
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-slate-200 dark:border-slate-800">
        <div>
          <h1 className="text-xl font-bold text-slate-900 dark:text-white font-display flex items-center gap-2">
            <History className="w-5 h-5 text-sky-600 dark:text-sky-400" />
            Query Audit Log & Saved Queries
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Persisted execution logs with latency metrics, status codes, and favourite queries.
          </p>
        </div>

        {activeTab === 'history' && history.length > 0 && (
          <button
            onClick={handleClearAllHistory}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-rose-200 dark:border-rose-900 text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/50 text-xs font-medium transition-colors"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>Clear All History</span>
          </button>
        )}
      </div>

      {/* Segmented View Tabs */}
      <div className="flex items-center justify-between gap-4">
        <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg text-xs font-medium">
          <button
            onClick={() => setActiveTab('history')}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md transition-colors ${activeTab === 'history' ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs font-semibold' : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'}`}
          >
            <History className="w-3.5 h-3.5" />
            <span>Execution History ({history.length})</span>
          </button>
          <button
            onClick={() => setActiveTab('saved')}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md transition-colors ${activeTab === 'saved' ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs font-semibold' : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'}`}
          >
            <Bookmark className="w-3.5 h-3.5" />
            <span>Saved Queries ({saved.length})</span>
          </button>
        </div>

        {/* Filter & Search Bar */}
        {activeTab === 'history' && (
          <form onSubmit={handleSearch} className="flex items-center gap-2">
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 focus:outline-none"
            >
              <option value="ALL">All Outcomes</option>
              <option value="SUCCESS">Success Only</option>
              <option value="FAILED">Failed Only</option>
            </select>

            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2.5" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search queries..."
                className="pl-8 pr-3 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white focus:outline-none"
              />
            </div>
          </form>
        )}
      </div>

      {/* History Table */}
      {activeTab === 'history' && (
        <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 dark:bg-slate-950/50 text-slate-500 dark:text-slate-400 font-semibold border-b border-slate-200 dark:border-slate-800">
                <tr>
                  <th className="py-2.5 px-4">Natural Language Query</th>
                  <th className="py-2.5 px-4 font-mono">Generated Target SQL</th>
                  <th className="py-2.5 px-4">Status</th>
                  <th className="py-2.5 px-4 font-mono text-right">Execution Time</th>
                  <th className="py-2.5 px-4 font-mono text-right">Rows</th>
                  <th className="py-2.5 px-4">Timestamp</th>
                  <th className="py-2.5 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60">
                {history.length > 0 ? (
                  history.map((item) => (
                    <tr key={item.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/30 transition-colors">
                      <td className="py-3 px-4 font-medium text-slate-900 dark:text-slate-100 max-w-xs truncate">
                        {item.nl_query}
                      </td>
                      <td className="py-3 px-4 font-mono text-slate-600 dark:text-slate-300 max-w-sm truncate">
                        {item.sql_query}
                      </td>
                      <td className="py-3 px-4">
                        <span
                          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-semibold ${item.status === 'SUCCESS' ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300' : 'bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-300'}`}
                        >
                          {item.status === 'SUCCESS' ? <CheckCircle2 className="w-3 h-3" /> : <XCircle className="w-3 h-3" />}
                          <span>{item.status}</span>
                        </span>
                      </td>
                      <td className="py-3 px-4 font-mono text-right text-slate-500 tabular-nums">
                        {item.duration_ms} ms
                      </td>
                      <td className="py-3 px-4 font-mono text-right text-slate-500 tabular-nums">
                        {item.row_count}
                      </td>
                      <td className="py-3 px-4 text-slate-400 text-[11px] whitespace-nowrap">
                        {item.created_at}
                      </td>
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            onClick={() => onNavigateToStudio(item.nl_query)}
                            className="p-1 rounded hover:bg-slate-100 dark:hover:bg-slate-800 text-blue-600 dark:text-blue-400 transition-colors"
                            title="Reopen in Studio"
                          >
                            <RotateCcw className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => onNavigateToConsole(item.sql_query)}
                            className="p-1 rounded hover:bg-slate-100 dark:hover:bg-slate-800 text-amber-600 dark:text-amber-400 transition-colors"
                            title="Execute in SQL Console"
                          >
                            <Play className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => handleDeleteHistory(item.id)}
                            className="p-1 rounded hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-400 hover:text-rose-600 transition-colors"
                            title="Delete record"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={7} className="py-12 text-center text-xs text-slate-400">
                      No matching query history found.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Saved Queries Section */}
      {activeTab === 'saved' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {saved.length > 0 ? (
            saved.map((item) => (
              <div
                key={item.id}
                className="p-4 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 flex flex-col justify-between space-y-3"
              >
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <h4 className="font-semibold text-sm text-slate-900 dark:text-white">
                      {item.title}
                    </h4>
                    <button
                      onClick={() => handleDeleteSaved(item.id)}
                      className="text-slate-400 hover:text-rose-600 transition-colors p-1"
                      title="Remove from saved"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  {item.nl_query && (
                    <div className="text-xs text-slate-500 dark:text-slate-400 mb-2 italic">
                      "{item.nl_query}"
                    </div>
                  )}

                  <pre className="p-2.5 rounded bg-slate-900 text-slate-100 font-mono text-xs overflow-x-auto">
                    {item.sql_query}
                  </pre>
                </div>

                <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs">
                  <span className="text-slate-400 text-[10px]">{item.created_at}</span>
                  <div className="flex items-center gap-2">
                    {item.nl_query && (
                      <button
                        onClick={() => onNavigateToStudio(item.nl_query)}
                        className="text-blue-600 dark:text-blue-400 hover:underline font-medium"
                      >
                        Open Studio
                      </button>
                    )}
                    <button
                      onClick={() => onNavigateToConsole(item.sql_query)}
                      className="text-amber-600 dark:text-amber-400 hover:underline font-medium"
                    >
                      Run Console
                    </button>
                  </div>
                </div>
              </div>
            ))
          ) : (
            <div className="col-span-2 py-12 text-center text-xs text-slate-400 rounded-lg border border-dashed border-slate-200 dark:border-slate-800">
              No saved queries yet. Click "Save Query" in the Studio to bookmark favorite SQL statements.
            </div>
          )}
        </div>
      )}
    </div>
  );
};
