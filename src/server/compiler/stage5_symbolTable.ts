import { SymbolTableEntry } from './types';
import { ParseResult } from './stage3_parser';
import { getDynamicSchemaInfo } from './stage2_lexer';
import { DEFAULT_COLUMN_TYPES } from './stage4_semanticAnalyzer';

export function buildSymbolTable(parseResult: ParseResult): SymbolTableEntry[] {
  const tableEntries: SymbolTableEntry[] = [];
  const { tableColumns } = getDynamicSchemaInfo();
  const { sourceTable, joins, projections, conditions, subqueries, grouping, ordering } = parseResult;

  // 1. Register Source Table
  tableEntries.push({
    identifier: sourceTable,
    type: 'TABLE',
    table: sourceTable,
    dataType: 'BASE_RELATION',
    description: `Primary base relation [${sourceTable}] in SQLite catalog`,
    status: 'RESOLVED',
    scope: 'GLOBAL'
  });

  // 2. Register Joined Tables
  for (const join of joins) {
    tableEntries.push({
      identifier: join.table,
      type: 'TABLE',
      table: join.table,
      dataType: 'JOINED_RELATION',
      description: `${join.type} JOIN [${join.table}] ON ${join.on.leftTable}.${join.on.leftCol} = ${join.on.rightTable}.${join.on.rightCol}`,
      status: 'RESOLVED',
      scope: `JOIN:${join.table}`
    });
  }

  // 3. Register Columns for all active tables
  const activeTables = [sourceTable, ...joins.map(j => j.table)];
  for (const tbl of activeTables) {
    const cols = tableColumns[tbl.toLowerCase()] || [];
    const types = DEFAULT_COLUMN_TYPES[tbl] || {};

    for (const col of cols) {
      const isProjected = projections.some(p => p.column === col || p.column === '*');
      const isConditioned = conditions.some(c => c.column === col);
      const isGrouped = grouping?.some(g => g.column === col);
      const isOrdered = ordering?.column === col;

      let usage = 'Catalog Attribute';
      if (isProjected && isConditioned) usage = 'Selected & Filtered Attribute';
      else if (isGrouped) usage = 'Categorical Pivot Attribute';
      else if (isProjected) usage = 'Projected Output Attribute';
      else if (isConditioned) usage = 'Predicate Filter Attribute';
      else if (isOrdered) usage = 'Sort Order Key';

      tableEntries.push({
        identifier: col,
        type: 'COLUMN',
        table: tbl,
        dataType: types[col] || 'TEXT',
        description: `${usage} [${tbl}.${col}]`,
        status: (isProjected || isConditioned || isGrouped || isOrdered) ? 'RESOLVED' : 'SYSTEM_DEFAULT',
        scope: `TABLE:${tbl}`
      });
    }
  }

  // 4. Register Aggregate Aliases
  for (const proj of projections) {
    if (proj.aggregate && proj.alias) {
      tableEntries.push({
        identifier: proj.alias,
        type: 'AGGREGATE_ALIAS',
        table: proj.table || sourceTable,
        dataType: 'DERIVED_SCALAR',
        description: `Calculated aggregate ${proj.aggregate}(${proj.column}) AS ${proj.alias}`,
        status: 'RESOLVED',
        scope: 'QUERY_PROJECTION'
      });
    }
  }

  // 5. Register Subqueries
  for (let s = 0; s < subqueries.length; s++) {
    const sub = subqueries[s];
    tableEntries.push({
      identifier: `:subquery_${s + 1}`,
      type: 'SUBQUERY_ALIAS',
      table: sub.outerTable || sourceTable,
      dataType: 'SCALAR_SUBQUERY',
      description: `Nested subquery expression evaluating over ${sub.outerColumn} ${sub.operator} (SELECT ...)`,
      status: 'RESOLVED',
      scope: 'SUBQUERY_CONTEXT'
    });
  }

  // 6. Register Literal Parameter Bindings
  for (let i = 0; i < conditions.length; i++) {
    const cond = conditions[i];
    tableEntries.push({
      identifier: `:param_${cond.column.toLowerCase()}_${i + 1}`,
      type: 'LITERAL_PARAM',
      table: cond.table || sourceTable,
      dataType: typeof cond.value === 'number' ? 'NUMERIC_PARAM' : 'STRING_PARAM',
      description: `Bound SQL parameter value: ${JSON.stringify(cond.value)}`,
      status: 'RESOLVED',
      scope: 'EXECUTION_CONTEXT'
    });
  }

  return tableEntries;
}
