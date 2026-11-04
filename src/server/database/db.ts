import Database from 'better-sqlite3';
import path from 'path';
import fs from 'fs';

// Ensure data directory exists
const dataDir = path.resolve(process.cwd(), 'data');
if (!fs.existsSync(dataDir)) {
  fs.mkdirSync(dataDir, { recursive: true });
}

const dbPath = path.join(dataDir, 'sqlgen.db');
export const db = new Database(dbPath);

// Enable WAL mode & foreign keys for high concurrency & referential integrity
db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');

export interface DynamicColumnMeta {
  cid: number;
  name: string;
  type: string;
  notnull: number;
  dflt_value: any;
  pk: number;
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

export interface DynamicTableMeta {
  name: string;
  rowCount: number;
  columns: DynamicColumnMeta[];
  foreignKeys: DynamicForeignKeyMeta[];
}

export interface SchemaRelationship {
  sourceTable: string;
  sourceColumn: string;
  targetTable: string;
  targetColumn: string;
  relationType: 'MANY_TO_ONE' | 'ONE_TO_MANY' | 'ONE_TO_ONE';
}

export function initDatabase() {
  // Schema creation
  db.exec(`
    CREATE TABLE IF NOT EXISTS departments (
      DepartmentID TEXT PRIMARY KEY,
      DepartmentName TEXT NOT NULL UNIQUE,
      HOD TEXT NOT NULL,
      Budget REAL NOT NULL DEFAULT 500000.0,
      Building TEXT NOT NULL DEFAULT 'Main Block'
    );

    CREATE TABLE IF NOT EXISTS courses (
      CourseID TEXT PRIMARY KEY,
      CourseName TEXT NOT NULL,
      Credits INTEGER NOT NULL,
      DepartmentID TEXT,
      FOREIGN KEY (DepartmentID) REFERENCES departments(DepartmentID)
    );

    CREATE TABLE IF NOT EXISTS students (
      StudentID TEXT PRIMARY KEY,
      Name TEXT NOT NULL,
      Gender TEXT NOT NULL,
      Department TEXT NOT NULL,
      City TEXT NOT NULL,
      Age INTEGER NOT NULL,
      CGPA REAL NOT NULL
    );

    CREATE TABLE IF NOT EXISTS enrollments (
      EnrollmentID TEXT PRIMARY KEY,
      StudentID TEXT NOT NULL,
      CourseID TEXT NOT NULL,
      Semester TEXT NOT NULL,
      Grade TEXT NOT NULL,
      FOREIGN KEY (StudentID) REFERENCES students(StudentID),
      FOREIGN KEY (CourseID) REFERENCES courses(CourseID)
    );

    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      email TEXT UNIQUE NOT NULL,
      password TEXT NOT NULL,
      role TEXT NOT NULL DEFAULT 'user',
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS query_history (
      id TEXT PRIMARY KEY,
      user_id TEXT,
      nl_query TEXT NOT NULL,
      sql_query TEXT NOT NULL,
      status TEXT NOT NULL,
      duration_ms REAL NOT NULL,
      row_count INTEGER NOT NULL,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS saved_queries (
      id TEXT PRIMARY KEY,
      user_id TEXT,
      title TEXT NOT NULL,
      nl_query TEXT NOT NULL,
      sql_query TEXT NOT NULL,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS support_tickets (
      id TEXT PRIMARY KEY,
      user_id TEXT,
      user_email TEXT NOT NULL,
      subject TEXT NOT NULL,
      category TEXT NOT NULL,
      priority TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'Open',
      description TEXT NOT NULL,
      admin_response TEXT,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS faqs (
      id TEXT PRIMARY KEY,
      question TEXT NOT NULL,
      answer TEXT NOT NULL,
      category TEXT NOT NULL
    );
  `);

  // Seed default admin and demo user
  const userCount = db.prepare('SELECT COUNT(*) as count FROM users').get() as { count: number };
  if (userCount.count === 0) {
    const insertUser = db.prepare(`
      INSERT INTO users (id, name, email, password, role, created_at)
      VALUES (?, ?, ?, ?, ?, datetime('now'))
    `);
    insertUser.run('usr-admin-1', 'Database Administrator', 'admin@sqlgen.pro', 'Admin@123', 'admin');
    insertUser.run('usr-demo-1', 'Data Analyst', 'analyst@sqlgen.pro', 'Analyst@123', 'user');
  }

  // Seed departments
  const deptCount = db.prepare('SELECT COUNT(*) as count FROM departments').get() as { count: number };
  if (deptCount.count === 0) {
    const insertDept = db.prepare(`
      INSERT INTO departments (DepartmentID, DepartmentName, HOD, Budget, Building) VALUES (?, ?, ?, ?, ?)
    `);
    const depts = [
      ['D101', 'CSE', 'Dr. Ramesh Kumar', 1200000.0, 'Turing Hall'],
      ['D102', 'IT', 'Dr. Priya Sundaram', 950000.0, 'Shannon Block'],
      ['D103', 'ECE', 'Dr. Arvind Menon', 850000.0, 'Tesla Annex'],
      ['D104', 'MECH', 'Dr. K. Balaji', 1100000.0, 'Newton Complex'],
      ['D105', 'EEE', 'Dr. Meenakshi S.', 750000.0, 'Faraday Wing']
    ];
    for (const d of depts) {
      insertDept.run(...d);
    }
  } else {
    // Migration: ensure department names match student department abbreviations for seamless joins
    try {
      db.prepare("UPDATE departments SET DepartmentName = 'CSE' WHERE DepartmentID = 'D101'").run();
      db.prepare("UPDATE departments SET DepartmentName = 'IT' WHERE DepartmentID = 'D102'").run();
      db.prepare("UPDATE departments SET DepartmentName = 'ECE' WHERE DepartmentID = 'D103'").run();
      db.prepare("UPDATE departments SET DepartmentName = 'MECH' WHERE DepartmentID = 'D104'").run();
      db.prepare("UPDATE departments SET DepartmentName = 'EEE' WHERE DepartmentID = 'D105'").run();
    } catch (e) {
      // Ignore if already updated
    }
  }

  // Seed courses
  const courseCount = db.prepare('SELECT COUNT(*) as count FROM courses').get() as { count: number };
  if (courseCount.count === 0) {
    const insertCourse = db.prepare(`
      INSERT INTO courses (CourseID, CourseName, Credits, DepartmentID) VALUES (?, ?, ?, ?)
    `);
    const courses = [
      ['CS201', 'Database Management Systems', 4, 'D101'],
      ['CS202', 'Compiler Design', 4, 'D101'],
      ['CS203', 'Data Structures & Algorithms', 4, 'D101'],
      ['IT301', 'Web Application Development', 3, 'D102'],
      ['IT302', 'Cloud Computing Architecture', 3, 'D102'],
      ['EC101', 'Digital Signal Processing', 3, 'D103'],
      ['ME201', 'Thermodynamics & Heat Transfer', 3, 'D104'],
      ['EE205', 'Power Grid Systems', 3, 'D105']
    ];
    for (const c of courses) {
      insertCourse.run(...c);
    }
  }

  // Seed students (28 realistic records)
  const studentCount = db.prepare('SELECT COUNT(*) as count FROM students').get() as { count: number };
  if (studentCount.count === 0) {
    const insertStudent = db.prepare(`
      INSERT INTO students (StudentID, Name, Gender, Department, City, Age, CGPA)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `);

    const students = [
      ['S101', 'Aarav Sharma', 'Male', 'CSE', 'Chennai', 20, 8.92],
      ['S102', 'Deepika Raman', 'Female', 'IT', 'Bengaluru', 21, 9.15],
      ['S103', 'Karthik Raja', 'Male', 'CSE', 'Chennai', 20, 8.45],
      ['S104', 'Ananya Iyer', 'Female', 'IT', 'Chennai', 22, 9.60],
      ['S105', 'Rohan Varma', 'Male', 'ECE', 'Hyderabad', 21, 7.80],
      ['S106', 'Sneha Patel', 'Female', 'CSE', 'Mumbai', 20, 8.75],
      ['S107', 'Vignesh Pillai', 'Male', 'IT', 'Chennai', 21, 8.30],
      ['S108', 'Pooja Hegde', 'Female', 'ECE', 'Bengaluru', 22, 8.10],
      ['S109', 'Siddharth Rao', 'Male', 'MECH', 'Pune', 21, 7.40],
      ['S110', 'Nisha Krishnan', 'Female', 'IT', 'Chennai', 20, 9.35],
      ['S111', 'Arjun Nambiar', 'Male', 'CSE', 'Kochi', 21, 8.85],
      ['S112', 'Divya Nair', 'Female', 'CSE', 'Chennai', 22, 9.05],
      ['S113', 'Gautam Menon', 'Male', 'EEE', 'Coimbatore', 21, 7.90],
      ['S114', 'Meera Subramanian', 'Female', 'IT', 'Madurai', 20, 8.65],
      ['S115', 'Rahul Deshmukh', 'Male', 'MECH', 'Mumbai', 22, 7.25],
      ['S116', 'Swathi Reddy', 'Female', 'CSE', 'Hyderabad', 20, 9.40],
      ['S117', 'Manoj Kumar', 'Male', 'IT', 'Chennai', 21, 8.15],
      ['S118', 'Tanvi Joshi', 'Female', 'ECE', 'Pune', 21, 8.50],
      ['S119', 'Aditya Sen', 'Male', 'CSE', 'Kolkata', 22, 8.90],
      ['S120', 'Harini Venkat', 'Female', 'IT', 'Chennai', 20, 8.95],
      ['S121', 'Kiran Bedi', 'Male', 'EEE', 'Delhi', 21, 7.65],
      ['S122', 'Preeti Sundar', 'Female', 'CSE', 'Chennai', 22, 9.20],
      ['S123', 'Varun Kapoor', 'Male', 'IT', 'Bengaluru', 21, 8.40],
      ['S124', 'Shruti Das', 'Female', 'ECE', 'Kolkata', 20, 7.95],
      ['S125', 'Naveen Chandran', 'Male', 'MECH', 'Chennai', 22, 8.05],
      ['S126', 'Bhavna Kulkarni', 'Female', 'CSE', 'Pune', 21, 8.80],
      ['S127', 'Akash Murthy', 'Male', 'IT', 'Bengaluru', 20, 8.70],
      ['S128', 'Lavanya Natarajan', 'Female', 'CSE', 'Chennai', 21, 9.50]
    ];

    for (const s of students) {
      insertStudent.run(...s);
    }
  }

  // Seed enrollments (multi-table join relation)
  const enrollmentCount = db.prepare('SELECT COUNT(*) as count FROM enrollments').get() as { count: number };
  if (enrollmentCount.count === 0) {
    const insertEnrollment = db.prepare(`
      INSERT INTO enrollments (EnrollmentID, StudentID, CourseID, Semester, Grade)
      VALUES (?, ?, ?, ?, ?)
    `);
    const enrollments = [
      ['E101', 'S101', 'CS201', 'Fall 2026', 'A+'],
      ['E102', 'S101', 'CS202', 'Fall 2026', 'A'],
      ['E103', 'S102', 'IT301', 'Fall 2026', 'A+'],
      ['E104', 'S102', 'IT302', 'Fall 2026', 'A'],
      ['E105', 'S103', 'CS201', 'Fall 2026', 'B+'],
      ['E106', 'S104', 'IT301', 'Fall 2026', 'O'],
      ['E107', 'S105', 'EC101', 'Fall 2026', 'B'],
      ['E108', 'S106', 'CS202', 'Fall 2026', 'A'],
      ['E109', 'S107', 'IT302', 'Fall 2026', 'B+'],
      ['E110', 'S108', 'EC101', 'Fall 2026', 'A'],
      ['E111', 'S109', 'ME201', 'Fall 2026', 'B'],
      ['E112', 'S110', 'IT301', 'Fall 2026', 'O'],
      ['E113', 'S111', 'CS203', 'Fall 2026', 'A'],
      ['E114', 'S112', 'CS201', 'Fall 2026', 'A+'],
      ['E115', 'S113', 'EE205', 'Fall 2026', 'B+'],
      ['E116', 'S116', 'CS203', 'Fall 2026', 'O'],
      ['E117', 'S122', 'CS202', 'Fall 2026', 'A+'],
      ['E118', 'S128', 'CS201', 'Fall 2026', 'O']
    ];
    for (const e of enrollments) {
      insertEnrollment.run(...e);
    }
  }

  // Seed Enterprise FAQs
  const faqCount = db.prepare('SELECT COUNT(*) as count FROM faqs').get() as { count: number };
  if (faqCount.count === 0) {
    const insertFaq = db.prepare(`
      INSERT INTO faqs (id, question, answer, category) VALUES (?, ?, ?, ?)
    `);
    const faqs = [
      [
        'faq-1',
        'How does SQLGen Pro translate natural language queries?',
        'SQLGen Pro employs a deterministic 8-stage compiler architecture: Input Normalization, Lexical Analysis with fuzzy typo correction, Syntax Analysis with AST construction, Semantic Type and Catalog Binding, Scoped Symbol Resolution, Relational Algebra & TAC IR Generation, ANSI SQL Code Generation, and Parameterized Execution on SQLite.',
        'Architecture'
      ],
      [
        'faq-2',
        'Does SQLGen Pro support multi-table JOINs and Aggregates?',
        'Yes. SQLGen Pro natively resolves multi-table relationships (e.g. students joined with departments or enrollments and courses), aggregates (COUNT, AVG, SUM, MIN, MAX), GROUP BY groupings, HAVING filters, and nested subqueries (e.g. comparing student CGPA against average CGPA).',
        'Query Capabilities'
      ],
      [
        'faq-3',
        'How does error recovery and fuzzy token matching work?',
        'The Lexer and Semantic Analyzer feature fuzzy Levenshtein matching and domain synonym dictionaries. If an attribute or relation is misspelled (such as "cpga" or "studnets"), the engine provides immediate semantic corrections ("Did you mean CGPA?") and can gracefully recover execution without hard crashes.',
        'Resilience'
      ],
      [
        'faq-4',
        'How are SQL injection vulnerabilities prevented?',
        'All synthesized queries compile through intermediate representation and are executed as parameterized prepared statements using positional parameter bindings (?) rather than string interpolation.',
        'Security'
      ]
    ];
    for (const f of faqs) {
      insertFaq.run(...f);
    }
  }
}

/**
 * Returns dynamic table catalog and column details directly from active SQLite database
 */
export function getDynamicSchemaCatalog(): DynamicTableMeta[] {
  // Query all user tables (exclude internal sqlite system tables)
  const tables = db
    .prepare("SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%' AND name NOT IN ('users', 'query_history', 'saved_queries', 'support_tickets', 'faqs') ORDER BY name ASC")
    .all() as Array<{ name: string }>;

  return tables.map(t => {
    const columns = db.prepare(`PRAGMA table_info("${t.name}")`).all() as DynamicColumnMeta[];
    const foreignKeys = db.prepare(`PRAGMA foreign_key_list("${t.name}")`).all() as DynamicForeignKeyMeta[];
    let rowCount = 0;
    try {
      const countObj = db.prepare(`SELECT COUNT(*) as count FROM "${t.name}"`).get() as { count: number };
      rowCount = countObj.count;
    } catch {
      rowCount = 0;
    }
    return {
      name: t.name,
      rowCount,
      columns,
      foreignKeys
    };
  });
}

/**
 * Returns relationship graph definitions for the active database
 */
export function getSchemaRelationships(): SchemaRelationship[] {
  const dynamicCatalog = getDynamicSchemaCatalog();
  const relationships: SchemaRelationship[] = [];

  for (const table of dynamicCatalog) {
    for (const fk of table.foreignKeys) {
      relationships.push({
        sourceTable: table.name,
        sourceColumn: fk.from,
        targetTable: fk.table,
        targetColumn: fk.to,
        relationType: 'MANY_TO_ONE'
      });
    }
  }

  // Add semantic business relationship between students.Department and departments.DepartmentName
  const hasStudents = dynamicCatalog.some(t => t.name === 'students');
  const hasDepartments = dynamicCatalog.some(t => t.name === 'departments');
  if (hasStudents && hasDepartments) {
    const exists = relationships.some(r => r.sourceTable === 'students' && r.targetTable === 'departments');
    if (!exists) {
      relationships.push({
        sourceTable: 'students',
        sourceColumn: 'Department',
        targetTable: 'departments',
        targetColumn: 'DepartmentName',
        relationType: 'MANY_TO_ONE'
      });
    }
  }

  return relationships;
}
