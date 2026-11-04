import { CompilerPipelineResult, CompilerToken, ASTNode, SemanticCheck, SymbolTableEntry, IntermediateRepresentation } from '../server/compiler/types';

export type { CompilerPipelineResult, CompilerToken, ASTNode, SemanticCheck, SymbolTableEntry, IntermediateRepresentation };

export interface User {
  id: string;
  name: string;
  email: string;
  role: 'admin' | 'user';
  created_at: string;
}

export interface DashboardStats {
  metrics: {
    totalQueries: number;
    successfulQueries: number;
    failedQueries: number;
    connectedDatabases: number;
    totalRecords: number;
    registeredUsers: number;
    averageLatencyMs: number;
  };
  recentQueries: QueryHistoryItem[];
  recentSaved: SavedQueryItem[];
  activityChart: Array<{ time: string; queries: number; avgLatency: number }>;
  tableCounts: Record<string, number>;
}

export interface DynamicForeignKeyMeta {
  id: number;
  seq: number;
  table: string;
  from: string;
  to: string;
  on_update: string;
  on_delete: string;
  match: string;
}

export interface SchemaRelationship {
  sourceTable: string;
  sourceColumn: string;
  targetTable: string;
  targetColumn: string;
  relationType: 'MANY_TO_ONE' | 'ONE_TO_MANY' | 'ONE_TO_ONE';
}

export interface TableColumnInfo {
  cid: number;
  name: string;
  type: string;
  notnull: number;
  dflt_value: any;
  pk: number;
}

export interface TableOverview {
  name: string;
  rowCount: number;
  columns: TableColumnInfo[];
  foreignKeys?: DynamicForeignKeyMeta[];
}

export interface QueryHistoryItem {
  id: string;
  user_id: string;
  nl_query: string;
  sql_query: string;
  status: 'SUCCESS' | 'FAILED';
  duration_ms: number;
  row_count: number;
  created_at: string;
}

export interface SavedQueryItem {
  id: string;
  user_id: string;
  title: string;
  nl_query: string;
  sql_query: string;
  created_at: string;
}

export interface SupportTicket {
  id: string;
  user_id: string;
  user_email: string;
  subject: string;
  category: string;
  priority: 'Low' | 'Normal' | 'High' | 'Urgent';
  status: 'Open' | 'In Progress' | 'Resolved' | 'Closed';
  description: string;
  admin_response?: string;
  created_at: string;
}

export interface FAQItem {
  id: string;
  question: string;
  answer: string;
  category: string;
}
