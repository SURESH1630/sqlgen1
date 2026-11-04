import { IntermediateRepresentation } from './types';

export interface SqlGenerationResult {
  formattedSql: string;
  parameterizedSql: string;
  parameters: any[];
}

export function generateSql(ir: IntermediateRepresentation): SqlGenerationResult {
  const { sourceTable, sourceAlias, joins, projections, conditions, subqueries, grouping, having, ordering, limit } = ir;
  const parameters: any[] = [];

  // 1. SELECT clause
  const selectItems = projections.map(p => {
    const colName = p.table && joins && joins.length > 0 ? `${p.table}.${p.column}` : p.column;
    if (p.aggregate) {
      const aliasPart = p.alias ? ` AS ${p.alias}` : '';
      return `${p.aggregate}(${colName})${aliasPart}`;
    }
    const aliasPart = p.alias ? ` AS ${p.alias}` : '';
    return `${colName}${aliasPart}`;
  });
  const selectClause = `SELECT ${selectItems.join(', ')}`;

  // 2. FROM clause with JOINs
  let fromClause = `FROM ${sourceTable}${sourceAlias ? ` AS ${sourceAlias}` : ''}`;
  if (joins && joins.length > 0) {
    for (const j of joins) {
      fromClause += ` ${j.type} JOIN ${j.table} ON ${j.on.leftTable}.${j.on.leftCol} = ${j.on.rightTable}.${j.on.rightCol}`;
    }
  }

  // 3. WHERE clause (conditions + subqueries)
  const whereFormattedParts: string[] = [];
  const whereParamParts: string[] = [];

  if (conditions && conditions.length > 0) {
    for (let i = 0; i < conditions.length; i++) {
      const cond = conditions[i];
      const prefix = i > 0 && cond.logicalOp ? `${cond.logicalOp} ` : '';
      const colRef = cond.table && joins && joins.length > 0 ? `${cond.table}.${cond.column}` : cond.column;

      // Formatted literal
      const literal = typeof cond.value === 'string' ? `'${cond.value}'` : cond.value;
      whereFormattedParts.push(`${prefix}${colRef} ${cond.operator} ${literal}`);

      // Parameterized
      whereParamParts.push(`${prefix}${colRef} ${cond.operator} ?`);
      parameters.push(cond.value);
    }
  }

  // Nested subqueries in WHERE
  if (subqueries && subqueries.length > 0) {
    for (let s = 0; s < subqueries.length; s++) {
      const sub = subqueries[s];
      const prefix = (whereFormattedParts.length > 0 || s > 0) ? 'AND ' : '';
      const outerColRef = sub.outerTable && joins && joins.length > 0 ? `${sub.outerTable}.${sub.outerColumn}` : sub.outerColumn;

      // Compile subquery SQL
      const subProj = sub.subquery.projections.map(p => p.aggregate ? `${p.aggregate}(${p.column})` : p.column).join(', ');
      const subSql = `SELECT ${subProj} FROM ${sub.subquery.sourceTable}`;

      whereFormattedParts.push(`${prefix}${outerColRef} ${sub.operator} (${subSql})`);
      whereParamParts.push(`${prefix}${outerColRef} ${sub.operator} (${subSql})`);
    }
  }

  const whereFormatted = whereFormattedParts.length > 0 ? `WHERE ${whereFormattedParts.join(' ')}` : '';
  const whereParameterized = whereParamParts.length > 0 ? `WHERE ${whereParamParts.join(' ')}` : '';

  // 4. GROUP BY clause
  let groupByClause = '';
  if (grouping && grouping.length > 0) {
    const groupCols = grouping.map(g => g.table && joins && joins.length > 0 ? `${g.table}.${g.column}` : g.column);
    groupByClause = `GROUP BY ${groupCols.join(', ')}`;
  }

  // 5. HAVING clause
  let havingClause = '';
  if (having && having.length > 0) {
    const havingItems = having.map(h => `${h.aggregate}(${h.column}) ${h.operator} ${h.value}`);
    havingClause = `HAVING ${havingItems.join(' AND ')}`;
  }

  // 6. ORDER BY clause
  let orderClause = '';
  if (ordering) {
    const orderColRef = ordering.table && joins && joins.length > 0 ? `${ordering.table}.${ordering.column}` : ordering.column;
    orderClause = `ORDER BY ${orderColRef} ${ordering.direction}`;
  }

  // 7. LIMIT clause
  let limitClause = '';
  if (limit) {
    limitClause = `LIMIT ${limit}`;
  }

  // Assemble full SQL strings
  const formattedPieces = [selectClause, fromClause];
  if (whereFormatted) formattedPieces.push(whereFormatted);
  if (groupByClause) formattedPieces.push(groupByClause);
  if (havingClause) formattedPieces.push(havingClause);
  if (orderClause) formattedPieces.push(orderClause);
  if (limitClause) formattedPieces.push(limitClause);
  const formattedSql = formattedPieces.join(' ') + ';';

  const paramPieces = [selectClause, fromClause];
  if (whereParameterized) paramPieces.push(whereParameterized);
  if (groupByClause) paramPieces.push(groupByClause);
  if (havingClause) paramPieces.push(havingClause);
  if (orderClause) paramPieces.push(orderClause);
  if (limitClause) paramPieces.push(limitClause);
  const parameterizedSql = paramPieces.join(' ') + ';';

  return {
    formattedSql,
    parameterizedSql,
    parameters
  };
}
