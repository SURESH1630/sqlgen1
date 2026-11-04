import { CompilerPipelineResult } from './types';
import { processInput } from './stage1_inputProcessor';
import { tokenize } from './stage2_lexer';
import { parse } from './stage3_parser';
import { analyzeSemantics } from './stage4_semanticAnalyzer';
import { buildSymbolTable } from './stage5_symbolTable';
import { generateIR } from './stage6_irGenerator';
import { generateSql } from './stage7_sqlGenerator';
import { executeSql } from './stage8_sqlExecutor';
import { db } from '../database/db';

export function runCompilerPipeline(naturalLanguageQuery: string, execute = true, userId = 'usr-demo-1'): CompilerPipelineResult {
  // Stage 1: Input Processing
  const inputResult = processInput(naturalLanguageQuery);

  // Stage 2: Lexical Analysis
  const tokens = tokenize(inputResult.normalizedInput);

  // Extract any fuzzy corrections detected during tokenization
  const fuzzyCorrections: Array<{ original: string; suggested: string; entityType: 'table' | 'column' | 'operator' }> = [];
  for (const t of tokens) {
    if (t.fuzzyMatch) {
      fuzzyCorrections.push({
        original: t.fuzzyMatch.original,
        suggested: t.fuzzyMatch.suggested,
        entityType: t.type === 'IDENTIFIER_TABLE' ? 'table' : 'column'
      });
    }
  }

  // Stage 3: Syntax Analysis (Parser & AST)
  const parseResult = parse(tokens);

  // Stage 4: Semantic Analysis
  const semanticReport = analyzeSemantics(parseResult);

  // Stage 5: Symbol Table
  const symbolTable = buildSymbolTable(parseResult);

  // Stage 6: Intermediate Representation
  const ir = generateIR(parseResult);

  // Stage 7: SQL Code Generation
  const sqlResult = generateSql(ir);

  // Stage 8: SQL Execution
  let executionResult;
  if (execute && semanticReport.passed) {
    // If there are subqueries in parameterized form, execute formattedSql or parameterizedSql
    const sqlToRun = (ir.subqueries && ir.subqueries.length > 0) ? sqlResult.formattedSql : sqlResult.parameterizedSql;
    const paramsToRun = (ir.subqueries && ir.subqueries.length > 0) ? [] : sqlResult.parameters;
    executionResult = executeSql(sqlToRun, paramsToRun);

    // Persist into query_history table
    try {
      const historyId = `qh-${Date.now()}-${Math.random().toString(36).substr(2, 5)}`;
      const insertHistory = db.prepare(`
        INSERT INTO query_history (id, user_id, nl_query, sql_query, status, duration_ms, row_count, created_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, datetime('now'))
      `);
      insertHistory.run(
        historyId,
        userId,
        naturalLanguageQuery,
        sqlResult.formattedSql,
        executionResult.success ? 'SUCCESS' : 'FAILED',
        executionResult.executionTimeMs,
        executionResult.rowCount
      );
    } catch (e) {
      console.error('Failed to log query history:', e);
    }
  }

  return {
    success: semanticReport.passed && (!executionResult || executionResult.success),
    originalQuery: inputResult.originalInput,
    normalizedQuery: inputResult.normalizedInput,
    tokens,
    ast: parseResult.ast,
    semanticReport,
    symbolTable,
    intermediateRepresentation: ir,
    generatedSql: sqlResult.formattedSql,
    parameterizedSql: sqlResult.parameterizedSql,
    parameters: sqlResult.parameters,
    fuzzyCorrections,
    executionResult,
    error: semanticReport.passed ? (executionResult && !executionResult.success ? executionResult.error : undefined) : semanticReport.summary
  };
}
