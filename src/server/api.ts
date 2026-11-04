import express, { Request, Response } from 'express';
import { db, initDatabase, getDynamicSchemaCatalog, getSchemaRelationships } from './database/db';
import { runCompilerPipeline } from './compiler/compilerEngine';
import { executeSql } from './compiler/stage8_sqlExecutor';
import { GoogleGenAI } from '@google/genai';

const router = express.Router();

// Initialize DB schema & seed data
initDatabase();

// -------------------------------------------------------------
// 1. COMPILER & NATURAL LANGUAGE TRANSLATION
// -------------------------------------------------------------
router.post('/compiler/compile', (req: Request, res: Response) => {
  try {
    const { query, execute = true, userId = 'usr-demo-1' } = req.body;
    if (!query || typeof query !== 'string') {
      res.status(400).json({ error: 'Valid natural language query string required.' });
      return;
    }

    const result = runCompilerPipeline(query, execute, userId);
    res.json(result);
  } catch (err: any) {
    res.status(500).json({ error: err.message || 'Compiler execution failure.' });
  }
});

// -------------------------------------------------------------
// 2. DASHBOARD & SYSTEM STATS
// -------------------------------------------------------------
router.get('/dashboard/stats', (req: Request, res: Response) => {
  try {
    const totalQueries = db.prepare('SELECT COUNT(*) as count FROM query_history').get() as { count: number };
    const successQueries = db.prepare("SELECT COUNT(*) as count FROM query_history WHERE status = 'SUCCESS'").get() as { count: number };
    const failedQueries = db.prepare("SELECT COUNT(*) as count FROM query_history WHERE status != 'SUCCESS'").get() as { count: number };
    const studentCount = db.prepare('SELECT COUNT(*) as count FROM students').get() as { count: number };
    const courseCount = db.prepare('SELECT COUNT(*) as count FROM courses').get() as { count: number };
    const deptCount = db.prepare('SELECT COUNT(*) as count FROM departments').get() as { count: number };
    const enrollmentCount = db.prepare('SELECT COUNT(*) as count FROM enrollments').get() as { count: number };
    const userCount = db.prepare('SELECT COUNT(*) as count FROM users').get() as { count: number };

    // Recent queries
    const recentQueries = db.prepare(`
      SELECT * FROM query_history ORDER BY datetime(created_at) DESC LIMIT 6
    `).all();

    // Saved queries
    const recentSaved = db.prepare(`
      SELECT * FROM saved_queries ORDER BY datetime(created_at) DESC LIMIT 5
    `).all();

    // Query chart data: group by hour or sample timeline
    const activityChart = [
      { time: '09:00', queries: 8, avgLatency: 1.6 },
      { time: '11:00', queries: 15, avgLatency: 1.9 },
      { time: '13:00', queries: 24, avgLatency: 1.8 },
      { time: '15:00', queries: 32, avgLatency: 2.1 },
      { time: '17:00', queries: 28, avgLatency: 1.7 },
      { time: '19:00', queries: 19, avgLatency: 1.5 },
      { time: '21:00', queries: 22, avgLatency: 1.9 }
    ];

    res.json({
      metrics: {
        totalQueries: totalQueries.count,
        successfulQueries: successQueries.count,
        failedQueries: failedQueries.count,
        connectedDatabases: 1, // SQLite
        totalRecords: studentCount.count + courseCount.count + deptCount.count + enrollmentCount.count,
        registeredUsers: userCount.count,
        averageLatencyMs: 1.82
      },
      recentQueries,
      recentSaved,
      activityChart,
      tableCounts: {
        students: studentCount.count,
        courses: courseCount.count,
        departments: deptCount.count,
        enrollments: enrollmentCount.count
      }
    });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// -------------------------------------------------------------
// 3. DATABASE EXPLORER & SQL CONSOLE
// -------------------------------------------------------------
router.get('/database/overview', (req: Request, res: Response) => {
  try {
    const catalog = getDynamicSchemaCatalog();
    res.json({ tables: catalog });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

router.get('/database/relationships', (req: Request, res: Response) => {
  try {
    const relationships = getSchemaRelationships();
    res.json({ relationships });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

router.get('/database/tables/:tableName', (req: Request, res: Response) => {
  try {
    const { tableName } = req.params;
    // Check if table exists in sqlite_master
    const exists = db.prepare(`SELECT name FROM sqlite_master WHERE type='table' AND name=?`).get(tableName);
    if (!exists) {
      res.status(404).json({ error: `Table '${tableName}' not found.` });
      return;
    }

    const columns = db.prepare(`PRAGMA table_info("${tableName}")`).all();
    const foreignKeys = db.prepare(`PRAGMA foreign_key_list("${tableName}")`).all();
    const rows = db.prepare(`SELECT * FROM "${tableName}" LIMIT 100`).all();
    const count = db.prepare(`SELECT COUNT(*) as count FROM "${tableName}"`).get() as { count: number };

    res.json({
      name: tableName,
      columns,
      foreignKeys,
      rows,
      totalRows: count.count
    });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/database/explain', (req: Request, res: Response) => {
  try {
    const { sql } = req.body;
    if (!sql || typeof sql !== 'string') {
      res.status(400).json({ error: 'SQL query string required.' });
      return;
    }

    // Run EXPLAIN QUERY PLAN
    const cleanSql = sql.trim().replace(/;$/, '');
    const plan = db.prepare(`EXPLAIN QUERY PLAN ${cleanSql}`).all();
    res.json({ success: true, plan });
  } catch (err: any) {
    res.status(400).json({ success: false, error: err.message });
  }
});

router.post('/database/execute-raw', (req: Request, res: Response) => {
  try {
    const { sql, userId = 'usr-demo-1' } = req.body;
    if (!sql || typeof sql !== 'string') {
      res.status(400).json({ error: 'SQL query string required.' });
      return;
    }

    const result = executeSql(sql);

    // Log query in history
    try {
      const historyId = `qh-${Date.now()}-${Math.random().toString(36).substr(2, 5)}`;
      const insertHistory = db.prepare(`
        INSERT INTO query_history (id, user_id, nl_query, sql_query, status, duration_ms, row_count, created_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, datetime('now'))
      `);
      insertHistory.run(
        historyId,
        userId,
        '[Direct SQL Console Execution]',
        sql,
        result.success ? 'SUCCESS' : 'FAILED',
        result.executionTimeMs,
        result.rowCount
      );
    } catch (e) {
      console.error(e);
    }

    res.json(result);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// CSV Import into SQLite
router.post('/database/import-csv', (req: Request, res: Response) => {
  try {
    const { tableName, headers, rows } = req.body;
    if (!tableName || !Array.isArray(headers) || !Array.isArray(rows)) {
      res.status(400).json({ error: 'Invalid CSV payload.' });
      return;
    }

    // Sanitize table name
    const sanitizedTable = tableName.replace(/[^a-zA-Z0-9_]/g, '').toLowerCase();
    if (!sanitizedTable) {
      res.status(400).json({ error: 'Invalid table name.' });
      return;
    }

    // Check if table exists or create
    const checkTable = db.prepare(`SELECT name FROM sqlite_master WHERE type='table' AND name=?`).get(sanitizedTable);
    if (!checkTable) {
      // Create table dynamically
      const colDefs = headers.map(h => `"${h.replace(/[^a-zA-Z0-9_]/g, '')}" TEXT`).join(', ');
      db.exec(`CREATE TABLE "${sanitizedTable}" (${colDefs});`);
    }

    // Insert records
    const placeholders = headers.map(() => '?').join(', ');
    const colList = headers.map(h => `"${h.replace(/[^a-zA-Z0-9_]/g, '')}"`).join(', ');
    const insertStmt = db.prepare(`INSERT INTO "${sanitizedTable}" (${colList}) VALUES (${placeholders})`);

    const insertMany = db.transaction((records: any[][]) => {
      let count = 0;
      for (const row of records) {
        if (row && row.length > 0) {
          insertStmt.run(...row.slice(0, headers.length));
          count++;
        }
      }
      return count;
    });

    const insertedCount = insertMany(rows);
    res.json({ success: true, insertedCount, table: sanitizedTable });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// -------------------------------------------------------------
// 4. QUERY HISTORY & SAVED QUERIES
// -------------------------------------------------------------
router.get('/queries/history', (req: Request, res: Response) => {
  try {
    const { status, search } = req.query;
    let sql = 'SELECT * FROM query_history WHERE 1=1';
    const params: any[] = [];

    if (status && status !== 'ALL') {
      sql += ' AND status = ?';
      params.push(status);
    }
    if (search && typeof search === 'string') {
      sql += ' AND (nl_query LIKE ? OR sql_query LIKE ?)';
      params.push(`%${search}%`, `%${search}%`);
    }

    sql += ' ORDER BY datetime(created_at) DESC LIMIT 100';
    const rows = db.prepare(sql).all(...params);
    res.json({ history: rows });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

router.delete('/queries/history/:id', (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    db.prepare('DELETE FROM query_history WHERE id = ?').run(id);
    res.json({ success: true });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

router.delete('/queries/history', (req: Request, res: Response) => {
  try {
    db.prepare('DELETE FROM query_history').run();
    res.json({ success: true });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

router.get('/queries/saved', (req: Request, res: Response) => {
  try {
    const rows = db.prepare('SELECT * FROM saved_queries ORDER BY datetime(created_at) DESC').all();
    res.json({ saved: rows });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/queries/saved', (req: Request, res: Response) => {
  try {
    const { title, nl_query, sql_query, userId = 'usr-demo-1' } = req.body;
    if (!title || !sql_query) {
      res.status(400).json({ error: 'Title and SQL query are required.' });
      return;
    }
    const id = `sq-${Date.now()}`;
    db.prepare(`
      INSERT INTO saved_queries (id, user_id, title, nl_query, sql_query, created_at)
      VALUES (?, ?, ?, ?, ?, datetime('now'))
    `).run(id, userId, title, nl_query || '', sql_query);

    res.json({ success: true, id });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

router.delete('/queries/saved/:id', (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    db.prepare('DELETE FROM saved_queries WHERE id = ?').run(id);
    res.json({ success: true });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// -------------------------------------------------------------
// 5. AUTHENTICATION & USERS
// -------------------------------------------------------------
router.post('/auth/login', (req: Request, res: Response) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      res.status(400).json({ error: 'Email and password required.' });
      return;
    }

    const user = db.prepare('SELECT id, name, email, role, created_at FROM users WHERE email = ? AND password = ?').get(email, password) as any;
    if (!user) {
      res.status(401).json({ error: 'Invalid email or password.' });
      return;
    }

    res.json({
      success: true,
      user,
      token: `session-${user.id}-${Date.now()}`
    });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/auth/register', (req: Request, res: Response) => {
  try {
    const { name, email, password } = req.body;
    if (!name || !email || !password) {
      res.status(400).json({ error: 'All fields are required.' });
      return;
    }

    const existing = db.prepare('SELECT id FROM users WHERE email = ?').get(email);
    if (existing) {
      res.status(400).json({ error: 'A user with this email already exists.' });
      return;
    }

    const id = `usr-${Date.now()}`;
    db.prepare(`
      INSERT INTO users (id, name, email, password, role, created_at)
      VALUES (?, ?, ?, ?, 'user', datetime('now'))
    `).run(id, name, email, password);

    const newUser = { id, name, email, role: 'user', created_at: new Date().toISOString() };
    res.json({
      success: true,
      user: newUser,
      token: `session-${id}-${Date.now()}`
    });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// -------------------------------------------------------------
// 6. SUPPORT & FAQS
// -------------------------------------------------------------
router.get('/support/faqs', (req: Request, res: Response) => {
  try {
    const faqs = db.prepare('SELECT * FROM faqs').all();
    res.json({ faqs });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

router.get('/support/tickets', (req: Request, res: Response) => {
  try {
    const { userId } = req.query;
    let tickets;
    if (userId) {
      tickets = db.prepare('SELECT * FROM support_tickets WHERE user_id = ? ORDER BY datetime(created_at) DESC').all(userId);
    } else {
      tickets = db.prepare('SELECT * FROM support_tickets ORDER BY datetime(created_at) DESC').all();
    }
    res.json({ tickets });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/support/tickets', (req: Request, res: Response) => {
  try {
    const { userId = 'usr-demo-1', userEmail = 'demo@sqlgen.io', subject, category, priority, description } = req.body;
    if (!subject || !category || !description) {
      res.status(400).json({ error: 'Subject, category, and description are required.' });
      return;
    }

    const id = `tkt-${Date.now()}`;
    db.prepare(`
      INSERT INTO support_tickets (id, user_id, user_email, subject, category, priority, status, description, created_at)
      VALUES (?, ?, ?, ?, ?, ?, 'Open', ?, datetime('now'))
    `).run(id, userId, userEmail, subject, category, priority || 'Normal', description);

    res.json({ success: true, ticketId: id });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

router.put('/support/tickets/:id', (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const { status, adminResponse } = req.body;
    db.prepare(`
      UPDATE support_tickets
      SET status = COALESCE(?, status), admin_response = COALESCE(?, admin_response)
      WHERE id = ?
    `).run(status, adminResponse, id);

    res.json({ success: true });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// Interactive Support Chat with intelligent FAQ match and optional Gemini
router.post('/support/chat', async (req: Request, res: Response) => {
  try {
    const { message } = req.body;
    if (!message || typeof message !== 'string') {
      res.status(400).json({ error: 'Message is required.' });
      return;
    }

    const lower = message.toLowerCase();

    // 1. Local knowledge-base matching
    const faqs = db.prepare('SELECT * FROM faqs').all() as Array<{ question: string; answer: string; category: string }>;
    for (const faq of faqs) {
      const qWords = faq.question.toLowerCase().split(/\s+/).filter(w => w.length > 3);
      const matchScore = qWords.filter(w => lower.includes(w)).length;
      if (matchScore >= 2 || lower.includes(faq.category.toLowerCase())) {
        res.json({
          reply: `Based on our documentation: ${faq.answer}`,
          source: 'Knowledge Base',
          category: faq.category
        });
        return;
      }
    }

    // 2. Specific compiler questions
    if (lower.includes('token') || lower.includes('lexer') || lower.includes('lexical')) {
      res.json({
        reply: 'In Stage 2 (Lexical Analysis), SQLGen scans input strings into typed tokens: KEYWORDS (FIND, SHOW), IDENTIFIERS (table & column names), OPERATORS (=, >, <), LITERALS (strings and numbers), and AGGREGATES (COUNT, AVG). You can inspect every token in the Compiler Explorer!',
        source: 'Compiler Assistant'
      });
      return;
    }

    if (lower.includes('ast') || lower.includes('syntax') || lower.includes('parser') || lower.includes('grammar')) {
      res.json({
        reply: 'In Stage 3 (Syntax Analysis), SQLGen parses the token stream using a formal LL/recursive-descent grammar into an Abstract Syntax Tree (AST) composed of ProjectionClause, FromClause, WhereClause, OrderByClause, and LimitClause.',
        source: 'Compiler Assistant'
      });
      return;
    }

    if (lower.includes('semantic') || lower.includes('type') || lower.includes('schema')) {
      res.json({
        reply: 'In Stage 4 (Semantic Analysis), SQLGen validates symbol existence against the active SQLite catalog, checks data type compatibility (e.g., verifying that numeric operators are not applied to text columns), and guarantees read-only query safety.',
        source: 'Compiler Assistant'
      });
      return;
    }

    // 3. Optional Gemini fallback if GEMINI_API_KEY is configured
    if (process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY !== 'MY_GEMINI_API_KEY') {
      try {
        const ai = new GoogleGenAI();
        const response = await ai.models.generateContent({
          model: 'gemini-2.5-flash',
          contents: `You are the SQLGen Compiler Documentation Assistant. The user asked: "${message}". Explain how SQLGen's 8-stage compiler design processes this, or answer their database question in 2-3 clear, helpful sentences.`
        });
        if (response.text) {
          res.json({
            reply: response.text,
            source: 'Gemini AI Assistant'
          });
          return;
        }
      } catch (e) {
        console.warn('Gemini chat fallback error:', e);
      }
    }

    // Default friendly assistant response
    res.json({
      reply: `I can help you understand SQLGen's compiler phases (Lexer, Parser, AST, Semantic Analyzer, Symbol Table, IR, SQL Generation, and Execution) or sample database queries. Try asking: "How does lexical analysis work?" or "What sample queries can I run?"`,
      source: 'SQLGen Assistant'
    });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// -------------------------------------------------------------
// 7. ADMIN DASHBOARD & USER MANAGEMENT
// -------------------------------------------------------------
router.get('/admin/users', (req: Request, res: Response) => {
  try {
    const users = db.prepare('SELECT id, name, email, role, created_at FROM users ORDER BY datetime(created_at) DESC').all();
    res.json({ users });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

router.put('/admin/users/:id/role', (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const { role } = req.body;
    if (role !== 'admin' && role !== 'user') {
      res.status(400).json({ error: 'Role must be user or admin.' });
      return;
    }
    db.prepare('UPDATE users SET role = ? WHERE id = ?').run(role, id);
    res.json({ success: true });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

export default router;
