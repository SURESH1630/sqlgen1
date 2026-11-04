export interface CompilerToken {
  tokenNumber: number;
  value: string;
  type:
    | 'KEYWORD'
    | 'IDENTIFIER_TABLE'
    | 'IDENTIFIER_COLUMN'
    | 'OPERATOR'
    | 'LITERAL_STRING'
    | 'LITERAL_NUMBER'
    | 'AGGREGATE'
    | 'ORDER_DIR'
    | 'LIMIT'
    | 'JOIN'
    | 'GROUP_BY'
    | 'HAVING'
    | 'SUBQUERY'
    | 'PUNCTUATION'
    | 'UNKNOWN';
  description: string;
  colorTag: string;
  startIndex: number;
  endIndex: number;
  fuzzyMatch?: {
    original: string;
    suggested: string;
    distance: number;
  };
}

export interface ASTNode {
  id: string;
  name: string;
  type: string;
  value?: string | number | null;
  children?: ASTNode[];
  details?: Record<string, any>;
}

export interface SemanticCheck {
  id: string;
  target: string;
  checkType:
    | 'TABLE_EXISTENCE'
    | 'COLUMN_EXISTENCE'
    | 'TYPE_COMPATIBILITY'
    | 'OPERATOR_VALIDITY'
    | 'AGGREGATE_COMPATIBILITY'
    | 'JOIN_VALIDITY'
    | 'GROUP_BY_VALIDITY'
    | 'SUBQUERY_VALIDITY'
    | 'SECURITY_CHECK';
  status: 'PASSED' | 'WARNING' | 'FAILED';
  message: string;
  suggestion?: string;
  originalTerm?: string;
  correctedTerm?: string;
}

export interface SymbolTableEntry {
  identifier: string;
  type: 'TABLE' | 'COLUMN' | 'AGGREGATE_ALIAS' | 'LITERAL_PARAM' | 'JOIN_SPEC' | 'SUBQUERY_ALIAS';
  table: string;
  dataType: string;
  description: string;
  status: 'RESOLVED' | 'UNRESOLVED' | 'SYSTEM_DEFAULT' | 'FUZZY_CORRECTED';
  scope: string;
}

export interface JoinSpecification {
  type: 'INNER' | 'LEFT' | 'RIGHT';
  table: string;
  alias?: string;
  on: {
    leftTable: string;
    leftCol: string;
    rightTable: string;
    rightCol: string;
  };
}

export interface SubquerySpecification {
  outerColumn: string;
  outerTable?: string;
  operator: '=' | '>' | '<' | '>=' | '<=' | '!=' | 'IN' | 'NOT IN';
  subquery: IntermediateRepresentation;
}

export interface IntermediateRepresentation {
  operation: 'SELECT';
  sourceTable: string;
  sourceAlias?: string;
  joins?: JoinSpecification[];
  projections: Array<{
    column: string;
    table?: string;
    alias?: string;
    aggregate?: 'COUNT' | 'AVG' | 'SUM' | 'MIN' | 'MAX' | null;
  }>;
  conditions: Array<{
    column: string;
    table?: string;
    operator: '=' | '>' | '<' | '>=' | '<=' | '!=' | 'LIKE' | 'IN' | 'NOT IN';
    value: string | number;
    logicalOp?: 'AND' | 'OR';
  }>;
  subqueries?: SubquerySpecification[];
  grouping?: Array<{
    column: string;
    table?: string;
  }> | null;
  having?: Array<{
    aggregate: 'COUNT' | 'AVG' | 'SUM' | 'MIN' | 'MAX';
    column: string;
    operator: '=' | '>' | '<' | '>=' | '<=' | '!=';
    value: number | string;
  }> | null;
  ordering?: {
    column: string;
    table?: string;
    direction: 'ASC' | 'DESC';
  } | null;
  limit?: number | null;
  relationalAlgebra: string;
  threeAddressCode: string[];
}

export interface CompilerPipelineResult {
  success: boolean;
  originalQuery: string;
  normalizedQuery: string;
  tokens: CompilerToken[];
  ast: ASTNode;
  semanticReport: {
    passed: boolean;
    checks: SemanticCheck[];
    summary: string;
    suggestions: string[];
  };
  symbolTable: SymbolTableEntry[];
  intermediateRepresentation: IntermediateRepresentation;
  generatedSql: string;
  parameterizedSql: string;
  parameters: any[];
  fuzzyCorrections?: Array<{
    original: string;
    suggested: string;
    entityType: 'table' | 'column' | 'operator';
  }>;
  executionResult?: {
    success: boolean;
    columns: string[];
    rows: any[];
    rowCount: number;
    executionTimeMs: number;
    error?: string;
  };
  error?: string;
  failedStage?: number;
}
