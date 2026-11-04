import {
  CompilerPipelineResult,
  DashboardStats,
  TableOverview,
  QueryHistoryItem,
  SavedQueryItem,
  SupportTicket,
  FAQItem,
  User
} from '../types';

export const apiClient = {
  // Compiler
  compileQuery: async (query: string, execute = true, userId = 'usr-demo-1'): Promise<CompilerPipelineResult> => {
    const res = await fetch('/api/compiler/compile', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ query, execute, userId })
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.error || 'Failed to compile query.');
    }
    return res.json();
  },

  // Dashboard Stats
  getDashboardStats: async (): Promise<DashboardStats> => {
    const res = await fetch('/api/dashboard/stats');
    if (!res.ok) throw new Error('Failed to load dashboard metrics.');
    return res.json();
  },

  // Database Explorer
  getDatabaseOverview: async (): Promise<{ tables: TableOverview[] }> => {
    const res = await fetch('/api/database/overview');
    if (!res.ok) throw new Error('Failed to load database overview.');
    return res.json();
  },

  getDatabaseRelationships: async (): Promise<{ relationships: any[] }> => {
    const res = await fetch('/api/database/relationships');
    if (!res.ok) throw new Error('Failed to load database relationships.');
    return res.json();
  },

  getTableData: async (tableName: string): Promise<{ name: string; columns: any[]; foreignKeys?: any[]; rows: any[]; totalRows: number }> => {
    const res = await fetch(`/api/database/tables/${tableName}`);
    if (!res.ok) throw new Error(`Failed to load data for table ${tableName}.`);
    return res.json();
  },

  explainSql: async (sql: string): Promise<{ success: boolean; plan: any[]; error?: string }> => {
    const res = await fetch('/api/database/explain', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ sql })
    });
    return res.json();
  },

  executeRawSql: async (sql: string, userId = 'usr-demo-1') => {
    const res = await fetch('/api/database/execute-raw', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ sql, userId })
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.error || 'SQL execution failed.');
    }
    return res.json();
  },

  importCsv: async (tableName: string, headers: string[], rows: any[][]) => {
    const res = await fetch('/api/database/import-csv', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ tableName, headers, rows })
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.error || 'CSV import failed.');
    }
    return res.json();
  },

  // Query History
  getQueryHistory: async (status?: string, search?: string): Promise<{ history: QueryHistoryItem[] }> => {
    const params = new URLSearchParams();
    if (status && status !== 'ALL') params.append('status', status);
    if (search) params.append('search', search);

    const res = await fetch(`/api/queries/history?${params.toString()}`);
    if (!res.ok) throw new Error('Failed to load query history.');
    return res.json();
  },

  deleteHistoryItem: async (id: string) => {
    const res = await fetch(`/api/queries/history/${id}`, { method: 'DELETE' });
    if (!res.ok) throw new Error('Failed to delete history item.');
    return res.json();
  },

  clearAllHistory: async () => {
    const res = await fetch('/api/queries/history', { method: 'DELETE' });
    if (!res.ok) throw new Error('Failed to clear history.');
    return res.json();
  },

  // Saved Queries
  getSavedQueries: async (): Promise<{ saved: SavedQueryItem[] }> => {
    const res = await fetch('/api/queries/saved');
    if (!res.ok) throw new Error('Failed to load saved queries.');
    return res.json();
  },

  saveQuery: async (title: string, sql_query: string, nl_query?: string, userId = 'usr-demo-1') => {
    const res = await fetch('/api/queries/saved', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ title, sql_query, nl_query, userId })
    });
    if (!res.ok) throw new Error('Failed to save query.');
    return res.json();
  },

  deleteSavedQuery: async (id: string) => {
    const res = await fetch(`/api/queries/saved/${id}`, { method: 'DELETE' });
    if (!res.ok) throw new Error('Failed to delete saved query.');
    return res.json();
  },

  // Authentication
  login: async (email: string, password: string): Promise<{ success: boolean; user: User; token: string }> => {
    const res = await fetch('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password })
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.error || 'Authentication failed.');
    }
    return res.json();
  },

  register: async (name: string, email: string, password: string): Promise<{ success: boolean; user: User; token: string }> => {
    const res = await fetch('/api/auth/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, email, password })
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.error || 'Registration failed.');
    }
    return res.json();
  },

  // Support
  getFaqs: async (): Promise<{ faqs: FAQItem[] }> => {
    const res = await fetch('/api/support/faqs');
    if (!res.ok) throw new Error('Failed to load FAQs.');
    return res.json();
  },

  getTickets: async (userId?: string): Promise<{ tickets: SupportTicket[] }> => {
    const url = userId ? `/api/support/tickets?userId=${userId}` : '/api/support/tickets';
    const res = await fetch(url);
    if (!res.ok) throw new Error('Failed to load tickets.');
    return res.json();
  },

  createTicket: async (data: { subject: string; category: string; priority: string; description: string; userId?: string; userEmail?: string }) => {
    const res = await fetch('/api/support/tickets', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data)
    });
    if (!res.ok) throw new Error('Failed to create ticket.');
    return res.json();
  },

  updateTicket: async (id: string, data: { status?: string; adminResponse?: string }) => {
    const res = await fetch(`/api/support/tickets/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data)
    });
    if (!res.ok) throw new Error('Failed to update ticket.');
    return res.json();
  },

  sendSupportChatMessage: async (message: string) => {
    const res = await fetch('/api/support/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ message })
    });
    if (!res.ok) throw new Error('Failed to get chat response.');
    return res.json();
  },

  // Admin
  getAdminUsers: async (): Promise<{ users: User[] }> => {
    const res = await fetch('/api/admin/users');
    if (!res.ok) throw new Error('Failed to load users.');
    return res.json();
  },

  updateUserRole: async (id: string, role: 'admin' | 'user') => {
    const res = await fetch(`/api/admin/users/${id}/role`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ role })
    });
    if (!res.ok) throw new Error('Failed to update role.');
    return res.json();
  }
};
