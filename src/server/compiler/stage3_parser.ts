import { CompilerToken, ASTNode, JoinSpecification, SubquerySpecification } from './types';
import { getDynamicSchemaInfo } from './stage2_lexer';

export interface ParseResult {
  ast: ASTNode;
  sourceTable: string;
  sourceAlias?: string;
  joins: JoinSpecification[];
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
  subqueries: SubquerySpecification[];
  grouping: Array<{ column: string; table?: string }> | null;
  having: Array<{
    aggregate: 'COUNT' | 'AVG' | 'SUM' | 'MIN' | 'MAX';
    column: string;
    operator: '=' | '>' | '<' | '>=' | '<=' | '!=';
    value: number | string;
  }> | null;
  ordering: { column: string; table?: string; direction: 'ASC' | 'DESC' } | null;
  limit: number | null;
  syntaxErrors: string[];
}

export function parse(tokens: CompilerToken[]): ParseResult {
  const { knownTables, tableColumns } = getDynamicSchemaInfo();
  const syntaxErrors: string[] = [];

  // State collectors
  let sourceTable = 'students';
  const joins: JoinSpecification[] = [];
  const projections: Array<{ column: string; table?: string; alias?: string; aggregate?: 'COUNT' | 'AVG' | 'SUM' | 'MIN' | 'MAX' | null }> = [];
  const conditions: Array<{ column: string; table?: string; operator: '=' | '>' | '<' | '>=' | '<=' | '!=' | 'LIKE' | 'IN' | 'NOT IN'; value: string | number; logicalOp?: 'AND' | 'OR' }> = [];
  const subqueries: SubquerySpecification[] = [];
  let grouping: Array<{ column: string; table?: string }> | null = null;
  let having: Array<{ aggregate: 'COUNT' | 'AVG' | 'SUM' | 'MIN' | 'MAX'; column: string; operator: '=' | '>' | '<' | '>=' | '<=' | '!='; value: number | string }> | null = null;
  let ordering: { column: string; table?: string; direction: 'ASC' | 'DESC' } | null = null;
  let limit: number | null = null;

  // 1. Identify all referenced tables
  const tableTokens = tokens.filter(t => t.type === 'IDENTIFIER_TABLE');
  const distinctTables = Array.from(new Set(tableTokens.map(t => t.value)));

  if (distinctTables.length > 0) {
    sourceTable = distinctTables[0];
  } else {
    // Check if any column belongs specifically to another table
    const colTokens = tokens.filter(t => t.type === 'IDENTIFIER_COLUMN');
    for (const ct of colTokens) {
      for (const [tbl, cols] of Object.entries(tableColumns)) {
        if (cols.includes(ct.value)) {
          sourceTable = tbl;
          break;
        }
      }
    }
  }

  // 2. Multi-table JOIN resolution
  // Check if secondary tables are referenced or attributes from secondary tables appear
  const secondaryTables = distinctTables.filter(t => t !== sourceTable);

  // Check if any column requested belongs to another table (e.g. 'HOD' from departments while source is students)
  const allColTokens = tokens.filter(t => t.type === 'IDENTIFIER_COLUMN');
  for (const ct of allColTokens) {
    for (const [tbl, cols] of Object.entries(tableColumns)) {
      if (tbl !== sourceTable && cols.includes(ct.value) && !secondaryTables.includes(tbl)) {
        secondaryTables.push(tbl);
      }
    }
  }

  // If query mentions 'enrolled' or 'courses' together with 'students', add enrollments
  const textJoined = tokens.map(t => t.value.toLowerCase()).join(' ');
  if (
    (sourceTable === 'students' && secondaryTables.includes('courses')) ||
    (sourceTable === 'courses' && secondaryTables.includes('students')) ||
    textJoined.includes('enrolled') ||
    textJoined.includes('enrollment')
  ) {
    if (!secondaryTables.includes('enrollments') && sourceTable !== 'enrollments') {
      secondaryTables.unshift('enrollments');
    }
  }

  // Generate join specifications with foreign key links
  for (const secTable of secondaryTables) {
    if (sourceTable === 'students' && secTable === 'departments') {
      joins.push({
        type: 'INNER',
        table: 'departments',
        on: {
          leftTable: 'students',
          leftCol: 'Department',
          rightTable: 'departments',
          rightCol: 'DepartmentName'
        }
      });
    } else if (sourceTable === 'students' && secTable === 'enrollments') {
      joins.push({
        type: 'INNER',
        table: 'enrollments',
        on: {
          leftTable: 'students',
          leftCol: 'StudentID',
          rightTable: 'enrollments',
          rightCol: 'StudentID'
        }
      });
    } else if (sourceTable === 'students' && secTable === 'courses') {
      if (!joins.some(j => j.table === 'enrollments')) {
        joins.push({
          type: 'INNER',
          table: 'enrollments',
          on: {
            leftTable: 'students',
            leftCol: 'StudentID',
            rightTable: 'enrollments',
            rightCol: 'StudentID'
          }
        });
      }
      joins.push({
        type: 'INNER',
        table: 'courses',
        on: {
          leftTable: 'enrollments',
          leftCol: 'CourseID',
          rightTable: 'courses',
          rightCol: 'CourseID'
        }
      });
    } else if (sourceTable === 'courses' && secTable === 'departments') {
      joins.push({
        type: 'INNER',
        table: 'departments',
        on: {
          leftTable: 'courses',
          leftCol: 'DepartmentID',
          rightTable: 'departments',
          rightCol: 'DepartmentID'
        }
      });
    } else if (sourceTable === 'departments' && secTable === 'students') {
      joins.push({
        type: 'INNER',
        table: 'students',
        on: {
          leftTable: 'departments',
          leftCol: 'DepartmentName',
          rightTable: 'students',
          rightCol: 'Department'
        }
      });
    }
  }

  // 3. GROUP BY and Aggregates detection
  // Queries like: "Count students by city", "Average CGPA per department", "Group students by department"
  const isGroupByQuery = tokens.some(t =>
    t.type === 'GROUP_BY' ||
    (t.value.toUpperCase() === 'BY' && tokens.some(t2 => t2.type === 'AGGREGATE'))
  );

  const groupByColumnCandidates = tokens.filter(t =>
    t.type === 'IDENTIFIER_COLUMN' && ['City', 'Department', 'Gender', 'DepartmentID'].includes(t.value)
  );

  if (isGroupByQuery && groupByColumnCandidates.length > 0) {
    const groupCol = groupByColumnCandidates[0].value;
    grouping = [{ column: groupCol, table: sourceTable }];

    // Add aggregate projection + group column projection
    const aggToken = tokens.find(t => t.type === 'AGGREGATE');
    const aggType = aggToken ? (aggToken.value as any) : 'COUNT';

    projections.push({ column: groupCol, table: sourceTable });

    if (aggType === 'COUNT') {
      projections.push({
        column: '*',
        aggregate: 'COUNT',
        alias: `${sourceTable.slice(0, -1)}_count`
      });
    } else {
      const numCol = tokens.find(t => t.type === 'IDENTIFIER_COLUMN' && (t.value === 'CGPA' || t.value === 'Age' || t.value === 'Credits'));
      const targetCol = numCol ? numCol.value : (sourceTable === 'students' ? 'CGPA' : 'Credits');
      projections.push({
        column: targetCol,
        table: sourceTable,
        aggregate: aggType,
        alias: `${aggType.toLowerCase()}_${targetCol.toLowerCase()}`
      });
    }
  }

  // 4. HAVING clause detection (e.g. "having more than 5 students", "having average CGPA > 8.5")
  const havingTokenIndex = tokens.findIndex(t => t.type === 'HAVING');
  if (havingTokenIndex !== -1 && havingTokenIndex + 1 < tokens.length) {
    // Scan subsequent tokens for comparison and value
    const subsequentTokens = tokens.slice(havingTokenIndex + 1);
    const opToken = subsequentTokens.find(t => t.type === 'OPERATOR');
    const numToken = subsequentTokens.find(t => t.type === 'LITERAL_NUMBER');
    const aggToken = subsequentTokens.find(t => t.type === 'AGGREGATE');

    if (numToken) {
      const agg = aggToken ? (aggToken.value as any) : 'COUNT';
      const op = opToken ? (opToken.value as any) : '>';
      const val = parseFloat(numToken.value);
      having = [{
        aggregate: agg,
        column: agg === 'COUNT' ? '*' : 'CGPA',
        operator: op,
        value: val
      }];
    }
  }

  // 5. Nested Subqueries detection (e.g. "Find students who have CGPA greater than the average CGPA" or "whose CGPA is above average")
  const lowerQuery = tokens.map(t => t.value.toLowerCase()).join(' ');
  const hasSubqueryKeyword =
    lowerQuery.includes('average') ||
    lowerQuery.includes('avg') ||
    lowerQuery.includes('than avg') ||
    lowerQuery.includes('above avg') ||
    lowerQuery.includes('below avg') ||
    lowerQuery.includes('than average') ||
    lowerQuery.includes('above average') ||
    lowerQuery.includes('below average') ||
    lowerQuery.includes('higher than the average') ||
    lowerQuery.includes('less than average') ||
    lowerQuery.includes('more than average');

  const hasComparative =
    tokens.some(t => t.type === 'OPERATOR') ||
    lowerQuery.includes('>') ||
    lowerQuery.includes('<') ||
    lowerQuery.includes('than') ||
    lowerQuery.includes('above') ||
    lowerQuery.includes('below');

  const isSubqueryAvg = hasSubqueryKeyword && hasComparative && !isGroupByQuery;

  if (isSubqueryAvg) {
    const isAbove = lowerQuery.includes('above') || lowerQuery.includes('greater') || lowerQuery.includes('higher') || lowerQuery.includes('more') || lowerQuery.includes('>');
    const op = isAbove ? '>' : '<';
    const numColToken = tokens.find(t => t.type === 'IDENTIFIER_COLUMN' && (t.value === 'CGPA' || t.value === 'Age' || t.value === 'Credits'));
    const compareCol = numColToken ? numColToken.value : (sourceTable === 'students' ? 'CGPA' : 'Credits');

    subqueries.push({
      outerColumn: compareCol,
      outerTable: sourceTable,
      operator: op,
      subquery: {
        operation: 'SELECT',
        sourceTable,
        projections: [{ column: compareCol, aggregate: 'AVG', alias: `avg_${compareCol.toLowerCase()}` }],
        conditions: [],
        relationalAlgebra: `π [AVG(${compareCol})] ( ${sourceTable} )`,
        threeAddressCode: [`t_sub = SCAN (${sourceTable})`, `t_avg = AGGREGATE (t_sub, AVG(${compareCol}))`, `EMIT_SUBQUERY -> t_avg`]
      }
    });

    if (projections.length === 0) {
      projections.push({ column: '*' });
    }
  }

  // 6. Standard Projections if not already filled by GroupBy or Subquery
  if (projections.length === 0) {
    // Check for explicit aggregate without group by (e.g. "Count all students", "Show average CGPA")
    const aggToken = tokens.find(t => t.type === 'AGGREGATE');
    if (aggToken) {
      const aggType = aggToken.value as 'COUNT' | 'AVG' | 'SUM' | 'MIN' | 'MAX';
      const colToken = tokens.find(t => t.type === 'IDENTIFIER_COLUMN');
      if (aggType === 'COUNT') {
        projections.push({
          column: colToken ? colToken.value : '*',
          table: sourceTable,
          aggregate: 'COUNT',
          alias: `total_${sourceTable}`
        });
      } else {
        const targetCol = colToken ? colToken.value : (sourceTable === 'students' ? 'CGPA' : 'Credits');
        projections.push({
          column: targetCol,
          table: sourceTable,
          aggregate: aggType,
          alias: `${aggType.toLowerCase()}_${targetCol.toLowerCase()}`
        });
      }
    } else {
      // Find projected columns
      const colTokens = tokens.filter(t => t.type === 'IDENTIFIER_COLUMN');
      const isAll = tokens.some(t => t.value.toUpperCase() === 'ALL');

      if (colTokens.length > 0 && !isAll) {
        // e.g. "Find the gender of student S103" -> gender is projection
        const ofIndex = tokens.findIndex(t => t.value.toUpperCase() === 'OF');
        const whoseIndex = tokens.findIndex(t => ['WHOSE', 'WHERE', 'WITH'].includes(t.value.toUpperCase()));

        if (ofIndex !== -1) {
          const preOfCols = colTokens.filter(c => c.tokenNumber < tokens[ofIndex].tokenNumber);
          if (preOfCols.length > 0) {
            preOfCols.forEach(c => projections.push({ column: c.value, table: sourceTable }));
          }
        } else if (whoseIndex !== -1) {
          const preWhoseCols = colTokens.filter(c => c.tokenNumber < tokens[whoseIndex].tokenNumber);
          if (preWhoseCols.length > 0) {
            preWhoseCols.forEach(c => projections.push({ column: c.value, table: sourceTable }));
          }
        }

        // Check if query is join projection like "Find student name and department HOD"
        if (joins.length > 0 && projections.length === 0) {
          for (const c of colTokens) {
            projections.push({ column: c.value });
          }
        }

        if (projections.length === 0) {
          // If query specifies column
          const byIndex = tokens.findIndex(t => t.value.toUpperCase() === 'BY');
          const firstCol = colTokens[0];
          if (byIndex === -1 || firstCol.tokenNumber < tokens[byIndex].tokenNumber) {
            projections.push({ column: firstCol.value, table: sourceTable });
          }
        }
      }

      if (projections.length === 0) {
        projections.push({ column: '*' });
      }
    }
  }

  // 7. Limit & Order By
  const limitTokenIndex = tokens.findIndex(t => t.type === 'LIMIT');
  if (limitTokenIndex !== -1 && limitTokenIndex + 1 < tokens.length) {
    const nextToken = tokens[limitTokenIndex + 1];
    if (nextToken.type === 'LITERAL_NUMBER') {
      limit = parseInt(nextToken.value, 10);
    }
  }

  const orderDirToken = tokens.find(t => t.type === 'ORDER_DIR');
  const orderByKeywordIndex = tokens.findIndex(t => t.value.toUpperCase() === 'BY');
  const orderColToken = tokens.find(t => t.type === 'IDENTIFIER_COLUMN' && (
    t.value === 'CGPA' || t.value === 'Age' || t.value === 'Credits' || t.value === 'Name'
  ));

  if (orderDirToken || limitTokenIndex !== -1 || (orderByKeywordIndex !== -1 && !isGroupByQuery)) {
    const colToOrder = orderColToken ? orderColToken.value : (sourceTable === 'students' ? 'CGPA' : 'Credits');
    const direction = (orderDirToken && orderDirToken.value === 'ASC') ? 'ASC' : 'DESC';
    ordering = { column: colToOrder, table: sourceTable, direction };
  }

  // 8. WHERE conditions extraction
  for (let i = 0; i < tokens.length; i++) {
    const token = tokens[i];
    if (token.type === 'OPERATOR') {
      let leftCol: string | null = null;
      for (let j = i - 1; j >= 0; j--) {
        if (tokens[j].type === 'IDENTIFIER_COLUMN') {
          leftCol = tokens[j].value;
          break;
        }
      }
      if (!leftCol) {
        leftCol = sourceTable === 'students' ? 'CGPA' : 'Credits';
      }

      let rightVal: string | number | null = null;
      if (i + 1 < tokens.length) {
        const next = tokens[i + 1];
        if (next.type === 'LITERAL_NUMBER') {
          rightVal = parseFloat(next.value);
        } else if (next.type === 'LITERAL_STRING') {
          rightVal = next.value;
        }
      }

      if (leftCol && rightVal !== null) {
        const hasAnd = tokens.slice(0, i).some(t => t.value.toUpperCase() === 'AND');
        const logicalOp = (conditions.length > 0 && hasAnd) ? 'AND' : undefined;
        conditions.push({
          column: leftCol,
          table: sourceTable,
          operator: token.value as any,
          value: rightVal,
          logicalOp
        });
      }
    }
  }

  // Pattern B: StudentID pattern ("S103", "S101", etc.)
  const studentIdToken = tokens.find(t => /^s[0-9]{3}$/i.test(t.value));
  if (studentIdToken && !conditions.some(c => c.column === 'StudentID')) {
    conditions.push({
      column: 'StudentID',
      table: 'students',
      operator: '=',
      value: studentIdToken.value.toUpperCase()
    });
  }

  // Pattern C: City detection ("from Chennai", "in Bengaluru", "Mumbai")
  const knownCities = ['Chennai', 'Bengaluru', 'Hyderabad', 'Mumbai', 'Pune', 'Kochi', 'Madurai', 'Coimbatore', 'Kolkata', 'Delhi'];
  const cityToken = tokens.find(t => knownCities.some(c => c.toLowerCase() === t.value.toLowerCase()));
  if (cityToken && !conditions.some(c => c.column === 'City') && !grouping?.some(g => g.column === 'City')) {
    const matchedCity = knownCities.find(c => c.toLowerCase() === cityToken.value.toLowerCase()) || cityToken.value;
    const logicalOp = conditions.length > 0 ? 'AND' : undefined;
    conditions.push({
      column: 'City',
      table: 'students',
      operator: '=',
      value: matchedCity,
      logicalOp
    });
  }

  // Pattern D: Department detection ("IT department", "CSE department", "ECE")
  const knownDepts = ['CSE', 'IT', 'ECE', 'MECH', 'EEE'];
  const deptToken = tokens.find(t => knownDepts.some(d => d.toLowerCase() === t.value.toLowerCase()));
  if (deptToken && !conditions.some(c => c.column === 'Department') && !grouping?.some(g => g.column === 'Department')) {
    const matchedDept = knownDepts.find(d => d.toLowerCase() === deptToken.value.toLowerCase()) || deptToken.value.toUpperCase();
    const logicalOp = conditions.length > 0 ? 'AND' : undefined;
    conditions.push({
      column: 'Department',
      table: 'students',
      operator: '=',
      value: matchedDept,
      logicalOp
    });
  }

  // 9. Build Abstract Syntax Tree (AST)
  const ast: ASTNode = {
    id: 'node-root',
    name: 'SelectStatement',
    type: 'SELECT_QUERY',
    children: [
      {
        id: 'node-proj',
        name: 'ProjectionClause',
        type: 'PROJECTION',
        children: projections.map((p, idx) => ({
          id: `node-proj-${idx}`,
          name: p.aggregate ? `${p.aggregate}(${p.column})` : `${p.table ? p.table + '.' : ''}${p.column}`,
          type: p.aggregate ? 'AGGREGATE_EXPRESSION' : 'COLUMN_REFERENCE',
          value: p.column,
          details: { alias: p.alias, aggregate: p.aggregate, table: p.table }
        }))
      },
      {
        id: 'node-from',
        name: 'FromClause',
        type: 'FROM',
        value: sourceTable,
        children: [
          {
            id: 'node-table',
            name: `Table: ${sourceTable}`,
            type: 'TABLE_REFERENCE',
            value: sourceTable
          }
        ]
      }
    ]
  };

  // Append JOIN nodes to AST
  if (joins.length > 0) {
    const joinListNode: ASTNode = {
      id: 'node-joins',
      name: `JoinList (${joins.length} relations)`,
      type: 'JOIN_SPECIFICATION',
      children: joins.map((j, idx) => ({
        id: `node-join-${idx}`,
        name: `${j.type} JOIN ${j.table} ON ${j.on.leftTable}.${j.on.leftCol} = ${j.on.rightTable}.${j.on.rightCol}`,
        type: 'JOIN_CLAUSE',
        details: j
      }))
    };
    ast.children!.push(joinListNode);
  }

  // Append WHERE node to AST
  if (conditions.length > 0) {
    ast.children!.push({
      id: 'node-where',
      name: 'WhereClause',
      type: 'WHERE',
      children: conditions.map((cond, idx) => ({
        id: `node-cond-${idx}`,
        name: `${cond.column} ${cond.operator} ${typeof cond.value === 'string' ? `'${cond.value}'` : cond.value}`,
        type: 'BINARY_EXPRESSION',
        details: cond
      }))
    });
  }

  // Append SUBQUERY node to AST
  if (subqueries.length > 0) {
    ast.children!.push({
      id: 'node-subqueries',
      name: `SubqueryPredicates (${subqueries.length})`,
      type: 'SUBQUERY_SPECIFICATION',
      children: subqueries.map((s, idx) => ({
        id: `node-subq-${idx}`,
        name: `${s.outerColumn} ${s.operator} (SELECT ...)`,
        type: 'NESTED_SUBQUERY',
        details: { outerColumn: s.outerColumn, operator: s.operator, ir: s.subquery }
      }))
    });
  }

  // Append GROUP BY & HAVING nodes to AST
  if (grouping && grouping.length > 0) {
    ast.children!.push({
      id: 'node-groupby',
      name: `GroupByClause (${grouping.map(g => g.column).join(', ')})`,
      type: 'GROUP_BY',
      details: { grouping }
    });
  }

  if (having && having.length > 0) {
    ast.children!.push({
      id: 'node-having',
      name: `HavingClause (${having.map(h => `${h.aggregate}(${h.column}) ${h.operator} ${h.value}`).join(' AND ')})`,
      type: 'HAVING',
      details: { having }
    });
  }

  // Append ORDER BY node to AST
  if (ordering) {
    ast.children!.push({
      id: 'node-orderby',
      name: `OrderByClause (${ordering.column} ${ordering.direction})`,
      type: 'ORDER_BY',
      details: ordering
    });
  }

  // Append LIMIT node to AST
  if (limit) {
    ast.children!.push({
      id: 'node-limit',
      name: `LimitClause (${limit})`,
      type: 'LIMIT',
      value: limit
    });
  }

  return {
    ast,
    sourceTable,
    sourceAlias: undefined,
    joins,
    projections,
    conditions,
    subqueries,
    grouping,
    having,
    ordering,
    limit,
    syntaxErrors
  };
}
