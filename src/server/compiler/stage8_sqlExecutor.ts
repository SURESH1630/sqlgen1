import { db } from '../database/db';

export interface ExecutionResult {
  success: boolean;
  columns: string[];
  rows: any[];
  rowCount: number;
  executionTimeMs: number;
  error?: string;
}

export function executeSql(sql: string, params: any[] = []): ExecutionResult {
  const startTime = performance.now();

  try {
    const trimmed = sql.trim().toUpperCase();

    // Security invariant: strictly forbid write/destructive operations for non-admins
    const forbiddenPatterns = [
      /\bDROP\b/i,
      /\bDELETE\b/i,
      /\bINSERT\b/i,
      /\bUPDATE\b/i,
      /\bALTER\b/i,
      /\bTRUNCATE\b/i,
      /\bGRANT\b/i,
      /\bREVOKE\b/i
    ];

    for (const pattern of forbiddenPatterns) {
      if (pattern.test(trimmed)) {
        throw new Error(`Security Violation: Destructive operation '${pattern.source}' is restricted.`);
      }
    }

    if (!trimmed.startsWith('SELECT') && !trimmed.startsWith('PRAGMA') && !trimmed.startsWith('EXPLAIN')) {
      throw new Error(`Security Violation: Only read-only queries (SELECT) are permitted in this execution context.`);
    }

    // Execute via prepared statement with parameters or raw if no parameters
    let rows: any[] = [];
    if (params && params.length > 0) {
      const stmt = db.prepare(sql);
      rows = stmt.all(...params);
    } else {
      const stmt = db.prepare(sql);
      rows = stmt.all();
    }

    const endTime = performance.now();
    const executionTimeMs = parseFloat((endTime - startTime).toFixed(2));

    // Extract column keys
    let columns: string[] = [];
    if (rows.length > 0) {
      columns = Object.keys(rows[0]);
    }

    return {
      success: true,
      columns,
      rows,
      rowCount: rows.length,
      executionTimeMs
    };
  } catch (err: any) {
    const endTime = performance.now();
    return {
      success: false,
      columns: [],
      rows: [],
      rowCount: 0,
      executionTimeMs: parseFloat((endTime - startTime).toFixed(2)),
      error: err.message || 'SQL execution failed.'
    };
  }
}
