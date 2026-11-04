import { CompilerToken } from './types';
import { getDynamicSchemaCatalog } from '../database/db';

// Levenshtein distance algorithm for fuzzy token matching & typo recovery
export function levenshteinDistance(a: string, b: string): number {
  const m = a.length;
  const n = b.length;
  const dp: number[][] = Array.from({ length: m + 1 }, () => Array(n + 1).fill(0));

  for (let i = 0; i <= m; i++) dp[i][0] = i;
  for (let j = 0; j <= n; j++) dp[0][j] = j;

  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      if (a[i - 1].toLowerCase() === b[j - 1].toLowerCase()) {
        dp[i][j] = dp[i - 1][j - 1];
      } else {
        dp[i][j] = 1 + Math.min(dp[i - 1][j], dp[i][j - 1], dp[i - 1][j - 1]);
      }
    }
  }

  return dp[m][n];
}

// Canonical table names
export const DEFAULT_KNOWN_TABLES = ['students', 'courses', 'departments', 'enrollments'];

// Canonical column synonyms & mappings
export const SYNONYM_MAP: Record<string, { table: string; canonical: string }> = {
  // students columns
  'studentid': { table: 'students', canonical: 'StudentID' },
  'student_id': { table: 'students', canonical: 'StudentID' },
  'stuid': { table: 'students', canonical: 'StudentID' },
  'rollno': { table: 'students', canonical: 'StudentID' },
  'roll_number': { table: 'students', canonical: 'StudentID' },
  'id': { table: 'students', canonical: 'StudentID' },
  'name': { table: 'students', canonical: 'Name' },
  'studentname': { table: 'students', canonical: 'Name' },
  'student_name': { table: 'students', canonical: 'Name' },
  'fullname': { table: 'students', canonical: 'Name' },
  'gender': { table: 'students', canonical: 'Gender' },
  'sex': { table: 'students', canonical: 'Gender' },
  'city': { table: 'students', canonical: 'City' },
  'location': { table: 'students', canonical: 'City' },
  'town': { table: 'students', canonical: 'City' },
  'hometown': { table: 'students', canonical: 'City' },
  'age': { table: 'students', canonical: 'Age' },
  'cgpa': { table: 'students', canonical: 'CGPA' },
  'gpa': { table: 'students', canonical: 'CGPA' },
  'marks': { table: 'students', canonical: 'CGPA' },
  'score': { table: 'students', canonical: 'CGPA' },
  'grades': { table: 'students', canonical: 'CGPA' },

  // departments columns
  'department': { table: 'departments', canonical: 'Department' },
  'departmentname': { table: 'departments', canonical: 'DepartmentName' },
  'dept': { table: 'departments', canonical: 'Department' },
  'departmentid': { table: 'departments', canonical: 'DepartmentID' },
  'dept_id': { table: 'departments', canonical: 'DepartmentID' },
  'hod': { table: 'departments', canonical: 'HOD' },
  'head': { table: 'departments', canonical: 'HOD' },
  'chair': { table: 'departments', canonical: 'HOD' },
  'chairperson': { table: 'departments', canonical: 'HOD' },
  'budget': { table: 'departments', canonical: 'Budget' },
  'funds': { table: 'departments', canonical: 'Budget' },
  'building': { table: 'departments', canonical: 'Building' },

  // courses columns
  'courseid': { table: 'courses', canonical: 'CourseID' },
  'course_id': { table: 'courses', canonical: 'CourseID' },
  'coursename': { table: 'courses', canonical: 'CourseName' },
  'course_name': { table: 'courses', canonical: 'CourseName' },
  'subject': { table: 'courses', canonical: 'CourseName' },
  'credits': { table: 'courses', canonical: 'Credits' },
  'credit': { table: 'courses', canonical: 'Credits' },
  'credit_hours': { table: 'courses', canonical: 'Credits' },

  // enrollments columns
  'enrollmentid': { table: 'enrollments', canonical: 'EnrollmentID' },
  'semester': { table: 'enrollments', canonical: 'Semester' },
  'term': { table: 'enrollments', canonical: 'Semester' },
  'grade': { table: 'enrollments', canonical: 'Grade' }
};

// Table synonyms
export const TABLE_SYNONYMS: Record<string, string> = {
  'student': 'students',
  'students': 'students',
  'pupil': 'students',
  'pupils': 'students',
  'scholar': 'students',
  'course': 'courses',
  'courses': 'courses',
  'subject': 'courses',
  'subjects': 'courses',
  'module': 'courses',
  'modules': 'courses',
  'class': 'courses',
  'classes': 'courses',
  'department': 'departments',
  'departments': 'departments',
  'dept': 'departments',
  'depts': 'departments',
  'faculty': 'departments',
  'faculties': 'departments',
  'division': 'departments',
  'enrollment': 'enrollments',
  'enrollments': 'enrollments',
  'registration': 'enrollments',
  'registrations': 'enrollments'
};

export function getDynamicSchemaInfo(): { knownTables: string[]; tableColumns: Record<string, string[]> } {
  try {
    const catalog = getDynamicSchemaCatalog();
    if (catalog.length > 0) {
      const knownTables = catalog.map(t => t.name.toLowerCase());
      const tableColumns: Record<string, string[]> = {};
      for (const t of catalog) {
        tableColumns[t.name.toLowerCase()] = t.columns.map(c => c.name);
      }
      return { knownTables, tableColumns };
    }
  } catch {
    // fallback to static schema if db not yet initialized
  }

  return {
    knownTables: DEFAULT_KNOWN_TABLES,
    tableColumns: {
      students: ['StudentID', 'Name', 'Gender', 'Department', 'City', 'Age', 'CGPA'],
      courses: ['CourseID', 'CourseName', 'Credits', 'DepartmentID'],
      departments: ['DepartmentID', 'DepartmentName', 'HOD', 'Budget', 'Building'],
      enrollments: ['EnrollmentID', 'StudentID', 'CourseID', 'Semester', 'Grade']
    }
  };
}

/**
 * Fuzzy matches an unknown word against all known tables and column identifiers
 */
export function findBestFuzzyMatch(
  word: string,
  knownTables: string[],
  tableColumns: Record<string, string[]>
): { target: string; entityType: 'table' | 'column'; distance: number } | null {
  const cleanWord = word.toLowerCase();
  if (cleanWord.length < 3) return null;

  let bestMatch: { target: string; entityType: 'table' | 'column'; distance: number } | null = null;
  const maxAllowedDistance = cleanWord.length <= 4 ? 1 : 2;

  // Check tables
  for (const table of knownTables) {
    const dist = levenshteinDistance(cleanWord, table);
    if (dist <= maxAllowedDistance && (!bestMatch || dist < bestMatch.distance)) {
      bestMatch = { target: table, entityType: 'table', distance: dist };
    }
  }

  // Check columns across tables
  for (const table of Object.keys(tableColumns)) {
    for (const col of tableColumns[table]) {
      const dist = levenshteinDistance(cleanWord, col.toLowerCase());
      if (dist <= maxAllowedDistance && (!bestMatch || dist < bestMatch.distance)) {
        bestMatch = { target: col, entityType: 'column', distance: dist };
      }
    }
  }

  return bestMatch;
}

export function tokenize(normalizedText: string): CompilerToken[] {
  const { knownTables, tableColumns } = getDynamicSchemaInfo();
  const tokens: CompilerToken[] = [];
  let tokenCounter = 1;

  // Advanced multi-token patterns
  // Clean special phrase indicators for joins, group by, subqueries
  const tokenRegex = /'([^']*)'|"([^"]*)"|(>=|<=|!=|>|<|=)|([A-Za-z0-9_]+(?:\.[0-9]+)?)|([^\sA-Za-z0-9_])/g;
  let match: RegExpExecArray | null;

  while ((match = tokenRegex.exec(normalizedText)) !== null) {
    const rawMatch = match[0];
    const startIndex = match.index;
    const endIndex = startIndex + rawMatch.length;
    const lower = rawMatch.toLowerCase();

    // 1. Quoted String Literal
    if (match[1] !== undefined || match[2] !== undefined) {
      const literalVal = match[1] !== undefined ? match[1] : match[2];
      tokens.push({
        tokenNumber: tokenCounter++,
        value: literalVal,
        type: 'LITERAL_STRING',
        description: `String constant literal '${literalVal}'`,
        colorTag: 'emerald',
        startIndex,
        endIndex
      });
      continue;
    }

    // 2. Comparison Operator
    if (match[3] !== undefined) {
      tokens.push({
        tokenNumber: tokenCounter++,
        value: match[3],
        type: 'OPERATOR',
        description: `Relational comparison operator (${match[3]})`,
        colorTag: 'indigo',
        startIndex,
        endIndex
      });
      continue;
    }

    // 3. Numeric Literal
    if (/^[0-9]+(?:\.[0-9]+)?$/.test(rawMatch)) {
      tokens.push({
        tokenNumber: tokenCounter++,
        value: rawMatch,
        type: 'LITERAL_NUMBER',
        description: `Numeric constant literal (${rawMatch})`,
        colorTag: 'amber',
        startIndex,
        endIndex
      });
      continue;
    }

    // 4. Aggregates (COUNT, AVG, SUM, MIN, MAX)
    if (['count', 'avg', 'sum', 'min', 'max', 'total', 'average', 'highest', 'lowest', 'minimum', 'maximum'].includes(lower)) {
      let aggName = 'COUNT';
      if (['avg', 'average'].includes(lower)) aggName = 'AVG';
      else if (['sum', 'total'].includes(lower)) aggName = 'SUM';
      else if (['max', 'highest', 'maximum'].includes(lower)) aggName = 'MAX';
      else if (['min', 'lowest', 'minimum'].includes(lower)) aggName = 'MIN';

      tokens.push({
        tokenNumber: tokenCounter++,
        value: aggName,
        type: 'AGGREGATE',
        description: `SQL Aggregate function [${aggName}]`,
        colorTag: 'purple',
        startIndex,
        endIndex
      });
      continue;
    }

    // 5. Multi-Table Join Keywords
    if (['join', 'joined', 'with', 'along', 'together', 'enrolled'].includes(lower)) {
      tokens.push({
        tokenNumber: tokenCounter++,
        value: 'JOIN',
        type: 'JOIN',
        description: 'Multi-table relation association keyword [JOIN]',
        colorTag: 'violet',
        startIndex,
        endIndex
      });
      continue;
    }

    // 6. Group By / Grouping Keywords
    if (['group', 'grouped', 'per', 'each'].includes(lower)) {
      tokens.push({
        tokenNumber: tokenCounter++,
        value: 'GROUP_BY',
        type: 'GROUP_BY',
        description: 'Aggregate grouping specifier [GROUP BY]',
        colorTag: 'orange',
        startIndex,
        endIndex
      });
      continue;
    }

    // 7. Having Keywords
    if (['having'].includes(lower)) {
      tokens.push({
        tokenNumber: tokenCounter++,
        value: 'HAVING',
        type: 'HAVING',
        description: 'Aggregate condition filter [HAVING]',
        colorTag: 'pink',
        startIndex,
        endIndex
      });
      continue;
    }

    // 8. Order Direction
    if (['asc', 'desc', 'ascending', 'descending', 'highest', 'lowest'].includes(lower)) {
      const dir = ['desc', 'descending', 'highest'].includes(lower) ? 'DESC' : 'ASC';
      tokens.push({
        tokenNumber: tokenCounter++,
        value: dir,
        type: 'ORDER_DIR',
        description: `Sorting order direction (${dir})`,
        colorTag: 'cyan',
        startIndex,
        endIndex
      });
      continue;
    }

    // 9. Limit keywords
    if (['top', 'first', 'limit'].includes(lower)) {
      tokens.push({
        tokenNumber: tokenCounter++,
        value: 'LIMIT',
        type: 'LIMIT',
        description: 'Row count limiter keyword [LIMIT]',
        colorTag: 'blue',
        startIndex,
        endIndex
      });
      continue;
    }

    // 10. Table Synonyms & Exact Known Tables
    if (TABLE_SYNONYMS[lower] || knownTables.includes(lower)) {
      const resolvedTable = TABLE_SYNONYMS[lower] || lower;
      tokens.push({
        tokenNumber: tokenCounter++,
        value: resolvedTable,
        type: 'IDENTIFIER_TABLE',
        description: `Relational table identifier [${resolvedTable}]`,
        colorTag: 'teal',
        startIndex,
        endIndex
      });
      continue;
    }

    // 11. Column Synonyms & Exact Known Columns
    if (SYNONYM_MAP[lower]) {
      const canonicalCol = SYNONYM_MAP[lower].canonical;
      tokens.push({
        tokenNumber: tokenCounter++,
        value: canonicalCol,
        type: 'IDENTIFIER_COLUMN',
        description: `Schema attribute [${SYNONYM_MAP[lower].table}.${canonicalCol}]`,
        colorTag: 'sky',
        startIndex,
        endIndex
      });
      continue;
    }

    // Check dynamic columns from all tables
    let dynamicMatchedCol: string | null = null;
    let dynamicMatchedTable: string | null = null;
    for (const tbl of Object.keys(tableColumns)) {
      const found = tableColumns[tbl].find(c => c.toLowerCase() === lower);
      if (found) {
        dynamicMatchedCol = found;
        dynamicMatchedTable = tbl;
        break;
      }
    }
    if (dynamicMatchedCol) {
      tokens.push({
        tokenNumber: tokenCounter++,
        value: dynamicMatchedCol,
        type: 'IDENTIFIER_COLUMN',
        description: `Schema attribute [${dynamicMatchedTable}.${dynamicMatchedCol}]`,
        colorTag: 'sky',
        startIndex,
        endIndex
      });
      continue;
    }

    // 12. Grammar Keywords
    const grammarKeywords = [
      'find', 'display', 'show', 'get', 'list', 'select',
      'from', 'where', 'and', 'or', 'order', 'by',
      'whose', 'which', 'who', 'in', 'of', 'for', 'the',
      'all', 'than', 'average', 'greater', 'less', 'above', 'below',
      'equal', 'is', 'are', 'more', 'atleast', 'their'
    ];
    if (grammarKeywords.includes(lower)) {
      tokens.push({
        tokenNumber: tokenCounter++,
        value: rawMatch.toUpperCase(),
        type: 'KEYWORD',
        description: `Grammar syntax keyword [${rawMatch.toUpperCase()}]`,
        colorTag: 'slate',
        startIndex,
        endIndex
      });
      continue;
    }

    // 13. Check for Fuzzy Typos (e.g. 'studnets', 'cpga', 'corses', 'locaton')
    const fuzzy = findBestFuzzyMatch(rawMatch, knownTables, tableColumns);
    if (fuzzy && fuzzy.distance <= 2) {
      if (fuzzy.entityType === 'table') {
        tokens.push({
          tokenNumber: tokenCounter++,
          value: fuzzy.target,
          type: 'IDENTIFIER_TABLE',
          description: `Auto-corrected table typo '${rawMatch}' → [${fuzzy.target}]`,
          colorTag: 'teal',
          startIndex,
          endIndex,
          fuzzyMatch: {
            original: rawMatch,
            suggested: fuzzy.target,
            distance: fuzzy.distance
          }
        });
        continue;
      } else {
        tokens.push({
          tokenNumber: tokenCounter++,
          value: fuzzy.target,
          type: 'IDENTIFIER_COLUMN',
          description: `Auto-corrected attribute typo '${rawMatch}' → [${fuzzy.target}]`,
          colorTag: 'sky',
          startIndex,
          endIndex,
          fuzzyMatch: {
            original: rawMatch,
            suggested: fuzzy.target,
            distance: fuzzy.distance
          }
        });
        continue;
      }
    }

    // 14. Specific alphanumeric identifiers (IDs, names, codes)
    if (/^[A-Za-z][A-Za-z0-9_-]*$/.test(rawMatch)) {
      tokens.push({
        tokenNumber: tokenCounter++,
        value: rawMatch,
        type: 'LITERAL_STRING',
        description: `String constant identifier '${rawMatch}'`,
        colorTag: 'emerald',
        startIndex,
        endIndex
      });
      continue;
    }

    // 15. Punctuation / Unknown
    tokens.push({
      tokenNumber: tokenCounter++,
      value: rawMatch,
      type: 'PUNCTUATION',
      description: `Separator symbol (${rawMatch})`,
      colorTag: 'zinc',
      startIndex,
      endIndex
    });
  }

  return tokens;
}
