import { IntermediateRepresentation } from './types';
import { ParseResult } from './stage3_parser';

export function generateIR(parseResult: ParseResult): IntermediateRepresentation {
  const { sourceTable, sourceAlias, joins, projections, conditions, subqueries, grouping, having, ordering, limit } = parseResult;

  // 1. Relational Algebra Formula Construction
  let baseRelation = sourceTable;

  // Append joins in relational algebra
  if (joins.length > 0) {
    for (const j of joins) {
      baseRelation = `( ${baseRelation} ⋈_{${j.on.leftTable}.${j.on.leftCol} = ${j.on.rightTable}.${j.on.rightCol}} ${j.table} )`;
    }
  }

  // Conditions filter σ
  let filteredRelation = baseRelation;
  if (conditions.length > 0) {
    const condStr = conditions
      .map(c => `${c.logicalOp ? ` ${c.logicalOp} ` : ''}${c.column} ${c.operator} ${typeof c.value === 'string' ? `'${c.value}'` : c.value}`)
      .join('');
    filteredRelation = `σ [${condStr}] ( ${filteredRelation} )`;
  }

  // Subqueries in Relational Algebra
  if (subqueries.length > 0) {
    for (const s of subqueries) {
      filteredRelation = `σ [${s.outerColumn} ${s.operator} ( ${s.subquery.relationalAlgebra} )] ( ${filteredRelation} )`;
    }
  }

  // Group By & Having γ
  let groupedRelation = filteredRelation;
  if (grouping && grouping.length > 0) {
    const groupKeys = grouping.map(g => g.column).join(', ');
    const aggExprs = projections.filter(p => p.aggregate).map(p => `${p.aggregate}(${p.column})`).join(', ') || 'COUNT(*)';
    groupedRelation = `γ [${groupKeys}, ${aggExprs}] ( ${groupedRelation} )`;

    if (having && having.length > 0) {
      const havingStr = having.map(h => `${h.aggregate}(${h.column}) ${h.operator} ${h.value}`).join(' AND ');
      groupedRelation = `σ [${havingStr}] ( ${groupedRelation} )`;
    }
  }

  // Ordering τ
  let orderedRelation = groupedRelation;
  if (ordering) {
    orderedRelation = `τ [${ordering.column} ${ordering.direction}] ( ${orderedRelation} )`;
  }

  // Limit λ
  let limitedRelation = orderedRelation;
  if (limit) {
    limitedRelation = `λ [LIMIT ${limit}] ( ${limitedRelation} )`;
  }

  // Projection π
  const projStr = projections
    .map(p => {
      const colName = p.table ? `${p.table}.${p.column}` : p.column;
      return p.aggregate ? `${p.aggregate}(${colName})` : colName;
    })
    .join(', ');

  const relationalAlgebra = `π [${projStr}] ( ${limitedRelation} )`;

  // 2. Three-Address Code (TAC) Instructions
  const threeAddressCode: string[] = [];
  let tempIndex = 1;

  threeAddressCode.push(`// --- SQLGen Pro Intermediate Representation: Quadruples & 3-Address Instructions ---`);
  threeAddressCode.push(`t${tempIndex} = SCAN_RELATION (${sourceTable})`);
  let prevTemp = `t${tempIndex}`;

  // Joins
  if (joins.length > 0) {
    for (const j of joins) {
      tempIndex++;
      const nextScan = `t_sec_${j.table}`;
      threeAddressCode.push(`${nextScan} = SCAN_RELATION (${j.table})`);
      threeAddressCode.push(`t${tempIndex} = HASH_JOIN (${prevTemp}, ${nextScan}, ON: ${j.on.leftTable}.${j.on.leftCol} == ${j.on.rightTable}.${j.on.rightCol})`);
      prevTemp = `t${tempIndex}`;
    }
  }

  // Conditions
  if (conditions.length > 0) {
    tempIndex++;
    const condExpr = conditions
      .map(c => `${c.logicalOp ? `${c.logicalOp.toLowerCase()} ` : ''}(${c.column} ${c.operator} ${JSON.stringify(c.value)})`)
      .join(' ');
    threeAddressCode.push(`t${tempIndex} = FILTER (${prevTemp}, PREDICATE: ${condExpr})`);
    prevTemp = `t${tempIndex}`;
  }

  // Subqueries
  if (subqueries.length > 0) {
    for (let s = 0; s < subqueries.length; s++) {
      const sub = subqueries[s];
      tempIndex++;
      threeAddressCode.push(`t_sub${s + 1} = EVAL_SUBQUERY (${sub.subquery.threeAddressCode.slice(-2)[0]})`);
      threeAddressCode.push(`t${tempIndex} = FILTER (${prevTemp}, PREDICATE: (${sub.outerColumn} ${sub.operator} t_sub${s + 1}))`);
      prevTemp = `t${tempIndex}`;
    }
  }

  // Grouping
  if (grouping && grouping.length > 0) {
    tempIndex++;
    const groupKeys = grouping.map(g => g.column).join(', ');
    const aggs = projections.filter(p => p.aggregate).map(p => `${p.aggregate}(${p.column})`).join(', ');
    threeAddressCode.push(`t${tempIndex} = GROUP_BY (${prevTemp}, KEYS: [${groupKeys}], AGGS: [${aggs || 'COUNT(*)'}])`);
    prevTemp = `t${tempIndex}`;

    if (having && having.length > 0) {
      tempIndex++;
      const havingExpr = having.map(h => `(${h.aggregate}(${h.column}) ${h.operator} ${h.value})`).join(' AND ');
      threeAddressCode.push(`t${tempIndex} = FILTER_GROUP (${prevTemp}, HAVING: ${havingExpr})`);
      prevTemp = `t${tempIndex}`;
    }
  }

  // Ordering
  if (ordering) {
    tempIndex++;
    threeAddressCode.push(`t${tempIndex} = SORT (${prevTemp}, KEY: ${ordering.column}, DIR: ${ordering.direction})`);
    prevTemp = `t${tempIndex}`;
  }

  // Limit
  if (limit) {
    tempIndex++;
    threeAddressCode.push(`t${tempIndex} = SLICE (${prevTemp}, OFFSET: 0, COUNT: ${limit})`);
    prevTemp = `t${tempIndex}`;
  }

  // Projection
  tempIndex++;
  threeAddressCode.push(`t${tempIndex} = PROJECT (${prevTemp}, ATTRIBUTES: [${projStr}])`);
  threeAddressCode.push(`EMIT_RESULT -> t${tempIndex}`);

  return {
    operation: 'SELECT',
    sourceTable,
    sourceAlias,
    joins,
    projections,
    conditions,
    subqueries,
    grouping,
    having,
    ordering,
    limit,
    relationalAlgebra,
    threeAddressCode
  };
}
