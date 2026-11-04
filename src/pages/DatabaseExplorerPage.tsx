import React, { useState, useEffect } from 'react';
import { apiClient } from '../services/api';
import { TableOverview, SchemaRelationship } from '../types';
import {
  Database,
  Table as TableIcon,
  Upload,
  RefreshCw,
  Search,
  CheckCircle2,
  AlertCircle,
  FileSpreadsheet,
  X,
  FileText,
  GitFork,
  Key,
  Link2,
  ChevronLeft,
  ChevronRight,
  Layers,
  ArrowRight
} from 'lucide-react';

export const DatabaseExplorerPage: React.FC = () => {
  const [tables, setTables] = useState<TableOverview[]>([]);
  const [relationships, setRelationships] = useState<SchemaRelationship[]>([]);
  const [selectedTable, setSelectedTable] = useState<string>('students');
  const [tableData, setTableData] = useState<{ name?: string; columns: any[]; foreignKeys?: any[]; rows: any[]; totalRows: number } | null>(null);
  const [loading, setLoading] = useState(false);
  const [searchFilter, setSearchFilter] = useState('');

  // Mode: 'erd' (Visual Relationship Diagram) or 'catalog' (Table Browser & Records)
  const [viewMode, setViewMode] = useState<'erd' | 'catalog'>('erd');

  // CSV Upload modal state
  const [uploadModalOpen, setUploadModalOpen] = useState(false);
  const [csvTableName, setCsvTableName] = useState('imported_records');
  const [csvHeaders, setCsvHeaders] = useState<string[]>([]);
  const [csvRows, setCsvRows] = useState<any[][]>([]);
  const [csvRawText, setCsvRawText] = useState('');
  const [csvImporting, setCsvImporting] = useState(false);
  const [importStatus, setImportStatus] = useState<string | null>(null);

  // Pagination for table browser
  const [currentPage, setCurrentPage] = useState(1);
  const rowsPerPage = 10;

  useEffect(() => {
    loadOverviewAndRelations();
  }, []);

  useEffect(() => {
    if (selectedTable) {
      loadTableData(selectedTable);
    }
  }, [selectedTable]);

  const loadOverviewAndRelations = async () => {
    setLoading(true);
    try {
      const [overviewRes, relRes] = await Promise.all([
        apiClient.getDatabaseOverview(),
        apiClient.getDatabaseRelationships().catch(() => ({ relationships: [] }))
      ]);
      setTables(overviewRes.tables);
      setRelationships(relRes.relationships || []);
      if (overviewRes.tables.length > 0 && !selectedTable) {
        setSelectedTable(overviewRes.tables[0].name);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const loadTableData = async (tableName: string) => {
    setLoading(true);
    setCurrentPage(1);
    try {
      const res = await apiClient.getTableData(tableName);
      setTableData(res);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  // CSV parsing
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const text = event.target?.result as string;
      setCsvRawText(text);
      parseCsvString(text);
    };
    reader.readAsText(file);
  };

  const parseCsvString = (text: string) => {
    const lines = text.split(/\r?\n/).filter(line => line.trim().length > 0);
    if (lines.length < 1) return;

    const headers = lines[0].split(',').map(h => h.trim().replace(/^["']|["']$/g, ''));
    const rows = lines.slice(1).map(line => {
      return line.split(',').map(val => val.trim().replace(/^["']|["']$/g, ''));
    });

    setCsvHeaders(headers);
    setCsvRows(rows);
  };

  const handleImportCsv = async () => {
    if (!csvTableName || csvHeaders.length === 0 || csvRows.length === 0) return;
    setCsvImporting(true);
    setImportStatus(null);
    try {
      const res = await apiClient.importCsv(csvTableName, csvHeaders, csvRows);
      setImportStatus(`Successfully imported ${res.insertedCount} records into table '${res.table}'.`);
      await loadOverviewAndRelations();
      setSelectedTable(res.table);
      setViewMode('catalog');
      setTimeout(() => {
        setUploadModalOpen(false);
        setImportStatus(null);
      }, 1800);
    } catch (err: any) {
      setImportStatus(`Import Error: ${err.message}`);
    } finally {
      setCsvImporting(false);
    }
  };

  // Filter rows
  const allRows = tableData?.rows || [];
  const filteredRows = allRows.filter(row => {
    if (!searchFilter.trim()) return true;
    const term = searchFilter.toLowerCase();
    return Object.values(row).some(val => String(val).toLowerCase().includes(term));
  });

  const totalPages = Math.ceil(filteredRows.length / rowsPerPage) || 1;
  const paginatedRows = filteredRows.slice((currentPage - 1) * rowsPerPage, currentPage * rowsPerPage);

  return (
    <div className="space-y-6">
      {/* Workspace Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-slate-200 dark:border-slate-800">
        <div>
          <h1 className="text-xl font-bold text-slate-900 dark:text-white font-display flex items-center gap-2">
            <Database className="w-5 h-5 text-teal-600 dark:text-teal-400" />
            Schema Visualizer & Database Catalog
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Interactive relational schema inspector: dynamic ERD diagram, primary/foreign key mappings, and custom CSV dataset imports.
          </p>
        </div>

        <div className="flex items-center gap-2">
          {/* Mode Switcher */}
          <div className="flex items-center gap-1 p-0.5 bg-slate-100 dark:bg-slate-800 rounded-lg text-xs font-medium">
            <button
              onClick={() => setViewMode('erd')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md transition-colors ${
                viewMode === 'erd'
                  ? 'bg-white dark:bg-slate-900 text-teal-700 dark:text-teal-300 shadow-xs font-semibold'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <GitFork className="w-3.5 h-3.5" />
              <span>Relationship Diagram (ERD)</span>
            </button>
            <button
              onClick={() => setViewMode('catalog')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md transition-colors ${
                viewMode === 'catalog'
                  ? 'bg-white dark:bg-slate-900 text-teal-700 dark:text-teal-300 shadow-xs font-semibold'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <TableIcon className="w-3.5 h-3.5" />
              <span>Table Data Browser</span>
            </button>
          </div>

          <button
            onClick={() => setUploadModalOpen(true)}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-teal-200 dark:border-teal-800 bg-teal-50 dark:bg-teal-950/40 text-teal-700 dark:text-teal-300 hover:bg-teal-100 text-xs font-semibold transition-colors"
          >
            <Upload className="w-3.5 h-3.5" />
            <span>Import CSV</span>
          </button>

          <button
            onClick={loadOverviewAndRelations}
            className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors"
            title="Refresh database catalog"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {/* VIEW 1: INTERACTIVE RELATIONSHIP DIAGRAM (ERD) */}
      {viewMode === 'erd' && (
        <div className="space-y-6">
          {/* Relationships Summary Pill Strip */}
          <div className="p-3.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
            <div className="flex items-center gap-2 mb-2 text-xs font-semibold text-slate-700 dark:text-slate-300">
              <Link2 className="w-4 h-4 text-teal-600 dark:text-teal-400" />
              <span>Discovered Foreign Key Links & Relationships ({relationships.length} active)</span>
            </div>
            <div className="flex flex-wrap gap-2 text-xs">
              {relationships.map((rel, idx) => (
                <div
                  key={idx}
                  className="flex items-center gap-2 px-3 py-1.5 rounded-md border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/80 font-mono text-[11px]"
                >
                  <span className="font-semibold text-blue-600 dark:text-blue-400">{rel.sourceTable}.{rel.sourceColumn}</span>
                  <ArrowRight className="w-3 h-3 text-slate-400" />
                  <span className="font-semibold text-purple-600 dark:text-purple-400">{rel.targetTable}.{rel.targetColumn}</span>
                </div>
              ))}
            </div>
          </div>

          {/* ERD Table Cards Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
            {tables.map((tbl) => (
              <div
                key={tbl.name}
                className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden shadow-xs flex flex-col justify-between hover:border-teal-400 dark:hover:border-teal-600 transition-all"
              >
                {/* Header */}
                <div className="p-3.5 bg-slate-50 dark:bg-slate-950/80 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <TableIcon className="w-4 h-4 text-teal-600 dark:text-teal-400" />
                    <span className="font-bold text-xs text-slate-900 dark:text-white font-mono uppercase">
                      {tbl.name}
                    </span>
                  </div>
                  <span className="text-[10px] font-mono font-semibold px-2 py-0.5 rounded bg-slate-200/60 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
                    {tbl.rowCount} rows
                  </span>
                </div>

                {/* Column Attributes List */}
                <div className="p-2 divide-y divide-slate-100 dark:divide-slate-800/60 text-xs">
                  {tbl.columns.map((col) => {
                    const isFk = tbl.foreignKeys?.some(fk => fk.from === col.name);
                    const isPk = col.pk > 0;
                    return (
                      <div
                        key={col.name}
                        className="py-1.5 px-2 flex items-center justify-between gap-2 hover:bg-slate-50/60 dark:hover:bg-slate-800/40 rounded transition-colors"
                      >
                        <div className="flex items-center gap-1.5 truncate">
                          {isPk && (
                            <span title="Primary Key">
                              <Key className="w-3 h-3 text-amber-500 shrink-0" />
                            </span>
                          )}
                          {isFk && !isPk && (
                            <span title="Foreign Key">
                              <Link2 className="w-3 h-3 text-blue-500 shrink-0" />
                            </span>
                          )}
                          <span className={`font-mono text-[11px] truncate ${isPk ? 'font-bold text-slate-900 dark:text-slate-100' : 'text-slate-700 dark:text-slate-300'}`}>
                            {col.name}
                          </span>
                        </div>

                        <div className="flex items-center gap-1 shrink-0 font-mono text-[10px]">
                          {isPk && (
                            <span className="px-1 rounded bg-amber-100 dark:bg-amber-950/80 text-amber-800 dark:text-amber-300 font-bold">
                              PK
                            </span>
                          )}
                          {isFk && (
                            <span className="px-1 rounded bg-blue-100 dark:bg-blue-950/80 text-blue-800 dark:text-blue-300 font-bold">
                              FK
                            </span>
                          )}
                          <span className="text-slate-400 dark:text-slate-500">
                            {col.type}
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Card Action Footer */}
                <div className="p-2.5 bg-slate-50/50 dark:bg-slate-950/40 border-t border-slate-100 dark:border-slate-800 text-right">
                  <button
                    onClick={() => {
                      setSelectedTable(tbl.name);
                      setViewMode('catalog');
                    }}
                    className="text-[11px] font-semibold text-teal-600 dark:text-teal-400 hover:underline"
                  >
                    Inspect Records →
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* VIEW 2: TABLE DATA BROWSER & RECORDS INSPECTOR */}
      {viewMode === 'catalog' && (
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-6 items-start">
          {/* Left Table Selector */}
          <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3 space-y-2">
            <div className="px-2 py-1 text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
              Catalog Tables ({tables.length})
            </div>
            <div className="space-y-1">
              {tables.map((t) => (
                <button
                  key={t.name}
                  onClick={() => setSelectedTable(t.name)}
                  className={`w-full flex items-center justify-between p-2.5 rounded-lg text-xs font-medium transition-colors ${
                    selectedTable === t.name
                      ? 'bg-teal-50 dark:bg-teal-950/60 text-teal-800 dark:text-teal-200 border border-teal-300 dark:border-teal-800 font-semibold'
                      : 'text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
                  }`}
                >
                  <div className="flex items-center gap-2 font-mono truncate">
                    <TableIcon className="w-3.5 h-3.5 text-teal-600 dark:text-teal-400 shrink-0" />
                    <span className="truncate">{t.name}</span>
                  </div>
                  <span className="text-[10px] font-mono text-slate-400">
                    {t.rowCount} rows
                  </span>
                </button>
              ))}
            </div>
          </div>

          {/* Right Main Table Details & Records */}
          <div className="lg:col-span-3 space-y-6">
            {/* Table Schema Specification */}
            {tableData && (
              <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-2">
                    <TableIcon className="w-4 h-4 text-teal-600 dark:text-teal-400" />
                    <h3 className="text-sm font-bold text-slate-900 dark:text-white font-mono uppercase">
                      Table Schema: {tableData.name}
                    </h3>
                  </div>
                  <span className="text-xs font-mono text-slate-500">
                    {tableData.totalRows} Total Records
                  </span>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left font-mono text-xs">
                    <thead className="bg-slate-100 dark:bg-slate-800/80 text-slate-600 dark:text-slate-300 font-semibold border-b border-slate-200 dark:border-slate-700">
                      <tr>
                        <th className="py-2 px-3">Column</th>
                        <th className="py-2 px-3">Data Type</th>
                        <th className="py-2 px-3">Primary Key</th>
                        <th className="py-2 px-3">Not Null</th>
                        <th className="py-2 px-3">Foreign Key Reference</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-[11px]">
                      {tableData.columns.map((c) => {
                        const fk = tableData.foreignKeys?.find(f => f.from === c.name);
                        return (
                          <tr key={c.name} className="hover:bg-slate-50 dark:hover:bg-slate-800/50">
                            <td className="py-2 px-3 font-bold text-slate-900 dark:text-slate-100">{c.name}</td>
                            <td className="py-2 px-3 text-slate-600 dark:text-slate-400">{c.type}</td>
                            <td className="py-2 px-3">
                              {c.pk > 0 ? (
                                <span className="text-[10px] px-1.5 py-0.5 rounded bg-amber-100 dark:bg-amber-950 text-amber-800 dark:text-amber-300 font-bold">
                                  PRIMARY KEY
                                </span>
                              ) : (
                                <span className="text-slate-400">No</span>
                              )}
                            </td>
                            <td className="py-2 px-3">{c.notnull ? 'YES' : 'NO'}</td>
                            <td className="py-2 px-3 text-blue-600 dark:text-blue-400">
                              {fk ? `${fk.table}.${fk.to}` : '-'}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* Table Rows Grid */}
            <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
              <div className="p-4 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3 bg-slate-50/50 dark:bg-slate-950/40">
                <div className="flex items-center gap-2">
                  <span className="text-sm font-semibold text-slate-800 dark:text-slate-200">
                    Live Records View
                  </span>
                  <span className="text-xs text-slate-500 font-mono">
                    ({filteredRows.length} displayed)
                  </span>
                </div>

                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2.5" />
                  <input
                    type="text"
                    value={searchFilter}
                    onChange={(e) => {
                      setSearchFilter(e.target.value);
                      setCurrentPage(1);
                    }}
                    placeholder="Search records in table..."
                    className="pl-8 pr-3 py-1.5 text-xs rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-200 focus:outline-none"
                  />
                </div>
              </div>

              <div className="overflow-x-auto">
                {paginatedRows.length > 0 && tableData ? (
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-100 dark:bg-slate-800/80 text-slate-600 dark:text-slate-300 font-semibold border-b border-slate-200 dark:border-slate-700">
                      <tr>
                        <th className="py-2 px-4 w-12 text-center font-mono">#</th>
                        {tableData.columns.map((col) => (
                          <th key={col.name} className="py-2 px-4 font-mono">
                            {col.name}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-[11px] font-mono">
                      {paginatedRows.map((row, rIdx) => (
                        <tr key={rIdx} className="hover:bg-slate-50 dark:hover:bg-slate-800/50">
                          <td className="py-2 px-4 text-center text-slate-400">
                            {(currentPage - 1) * rowsPerPage + rIdx + 1}
                          </td>
                          {tableData.columns.map((col) => (
                            <td key={col.name} className="py-2 px-4">
                              {row[col.name] !== null && row[col.name] !== undefined ? String(row[col.name]) : (
                                <span className="text-slate-400 italic">null</span>
                              )}
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                ) : (
                  <div className="py-12 text-center text-slate-500 text-xs">
                    No records match search filter.
                  </div>
                )}
              </div>

              {/* Pagination */}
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
          </div>
        </div>
      )}

      {/* CSV UPLOAD MODAL */}
      {uploadModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4">
          <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 max-w-xl w-full p-6 shadow-xl space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-200 dark:border-slate-800">
              <div className="flex items-center gap-2">
                <FileSpreadsheet className="w-5 h-5 text-teal-600 dark:text-teal-400" />
                <h3 className="font-bold text-sm text-slate-900 dark:text-white">
                  Import CSV Dataset to SQLite
                </h3>
              </div>
              <button
                onClick={() => setUploadModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <label className="font-semibold text-slate-700 dark:text-slate-300 block mb-1">
                  Target SQLite Table Name:
                </label>
                <input
                  type="text"
                  value={csvTableName}
                  onChange={(e) => setCsvTableName(e.target.value.toLowerCase().replace(/[^a-z0-9_]/g, ''))}
                  className="w-full px-3 py-2 rounded border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-mono text-xs focus:outline-none"
                  placeholder="e.g. project_milestones"
                />
              </div>

              <div>
                <label className="font-semibold text-slate-700 dark:text-slate-300 block mb-1">
                  Select CSV File:
                </label>
                <input
                  type="file"
                  accept=".csv,text/csv"
                  onChange={handleFileChange}
                  className="w-full text-slate-600 dark:text-slate-400 file:mr-3 file:py-1.5 file:px-3 file:rounded file:border-0 file:text-xs file:font-semibold file:bg-teal-50 file:text-teal-700 dark:file:bg-teal-950 dark:file:text-teal-300 hover:file:bg-teal-100"
                />
              </div>

              {csvHeaders.length > 0 && (
                <div className="p-3 rounded border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 space-y-1">
                  <div className="font-semibold text-slate-800 dark:text-slate-200">
                    Preview: {csvRows.length} rows detected
                  </div>
                  <div className="font-mono text-[10px] text-slate-500 truncate">
                    Columns: {csvHeaders.join(', ')}
                  </div>
                </div>
              )}

              {importStatus && (
                <div className={`p-3 rounded text-xs ${importStatus.startsWith('Import Error') ? 'bg-rose-50 text-rose-800 dark:bg-rose-950 dark:text-rose-200' : 'bg-emerald-50 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-200'}`}>
                  {importStatus}
                </div>
              )}
            </div>

            <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-200 dark:border-slate-800">
              <button
                onClick={() => setUploadModalOpen(false)}
                className="px-3 py-1.5 rounded border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400 text-xs hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                Cancel
              </button>
              <button
                onClick={handleImportCsv}
                disabled={csvImporting || csvHeaders.length === 0 || csvRows.length === 0}
                className="px-4 py-1.5 rounded bg-teal-600 hover:bg-teal-700 text-white font-semibold text-xs disabled:opacity-50 transition-colors"
              >
                {csvImporting ? 'Importing...' : 'Confirm Import'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
