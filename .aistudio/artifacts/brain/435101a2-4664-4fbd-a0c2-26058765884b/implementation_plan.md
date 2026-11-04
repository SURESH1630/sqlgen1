# SQLGen – Compiler-Based Natural Language Query Translator

SQLGen is a full-stack, enterprise-grade web application and compiler engine that translates plain English queries into valid, optimized, parameter-safe SQL queries using formal compiler design principles, backed by a persistent SQLite database and an interactive visual compilation workbench.

## User Review & Critical Decisions

> [!IMPORTANT]
> The following architectural and design decisions reflect the user preferences confirmed in Phase 1:
>
> - **Confirmed SQLite Engine**: Persistent on-disk SQLite database engine via backend Node.js service for persistent tables (`students`, `courses`, `departments`), query execution, and audit logging.
> - **Compiler Explorer Experience**: Dual-mode visualization supporting both an interactive step-by-step pipeline walkthrough (with previous/next inspection controls) and an expanded full-pipeline deep dive displaying all eight compiler phases side-by-side.
> - **Zero-Slop SaaS Interface**: Professional dark/light theme dashboard with deep navy typography, crisp neutral surfaces, tabular metric alignment, and no decorative AI gimmicks.

---

## 1. Overview & Core Concept

- **What It Does**: Bridges natural human language and relational database schemas through an authentic 8-stage compiler pipeline. Users ask natural questions like *"Find students from Chennai whose CGPA is above 8"* or *"Display the top five students by CGPA"*, and SQLGen performs genuine lexical tokenization, grammatical parsing into an Abstract Syntax Tree (AST), semantic schema binding, symbol table resolution, Intermediate Representation (IR) synthesis, SQL code generation, and live execution against a real SQLite database.
- **Target Audience / Persona**: Database engineers, students, computer science faculty, and non-technical business analysts needing direct data retrieval without handcrafting SQL.
- **Key Value**: Provides transparent, verifiable, and explainable query translation where every token, grammar reduction rule, semantic invariant, and intermediate node is visible and educational.

---

## 2. User Experience & Visual Design

### Key User Flows
1. **Natural Language Query Studio**: The flagship workspace. Users select target tables, type an English query (or pick from 10+ instant academic benchmarks), trigger the compiler, view syntax-highlighted SQL with copy/save/download actions, and inspect live tabular database records with pagination and CSV export.
2. **Interactive Compiler Explorer**: A multi-stage stepper and full-pipeline explorer. Users can step through all eight compiler stages sequentially (`Input Processing` → `Lexer` → `Parser` → `Semantic Analyzer` → `Symbol Table` → `IR` → `Code Generator` → `Execution`), viewing actual tokens, visual tree graphs, semantic type checks, and structured IR at each step.
3. **Database Explorer**: Direct relational schema inspector with table schemas, column data types, row counts, sample previews, and CSV file upload/import to create or populate SQLite tables.
4. **Dedicated SQL Console**: Professional SQL scratchpad with syntax highlighting, schema auto-suggestions, parameter-safe query execution, and CSV export.
5. **Query History & Saved Queries**: Comprehensive audit log with query duration, execution status, search, and one-click rerun.
6. **Support Center & Admin Panel**: Interactive FAQ assistant, ticket submission/management, and role-based administration panel for user roles, system metrics, and ticket resolution.

### Visual Identity & Theme
- **Aesthetic Direction**: High-end developer console & database workbench inspired by modern data engines. Clean, utilitarian, and distraction-free.
- **Color Palette & Dual-Theme Architecture**:
  - Light Canvas: `#F8FAFC` slate canvas with `#FFFFFF` card surfaces and `#0F172A` deep navy primary typography.
  - Dark Canvas: `#090D16` deep neutral with `#111827` elevated structural surfaces and `#F1F5F9` text.
  - Accents: Deep royal blue (`#2563EB`) and indigo (`#4F46E5`) for primary actions and AST focus nodes.
  - Semantic Status: Emerald (`#059669`) for compiler successes, Rose (`#E11D48`) for syntax/semantic errors, Amber (`#D97706`) for compiler warnings.
- **Typography & Hierarchy**:
  - Display & Headings: `Plus Jakarta Sans` with balanced line wrapping.
  - Body & Form Controls: `DM Sans` with legible line heights (1.5–1.7).
  - Code, AST & Tabular Telemetry: `JetBrains Mono` / monospace tabular numerals (`font-mono tabular-nums`) for vertical data alignment.
- **Design Discipline**: No static pill enclosures or decorative pulse animations; unboxed metadata with `·` separators; clean hairline dividers (`border-slate-200 dark:border-slate-800`).

---

## 3. Key Product Decisions & Trade-Offs

- **Decision 1: Deterministic Rule-Based Compiler Engine vs. Pure LLM Wrapper**
  - *Chosen Approach*: Implement a genuine, rule-based academic compiler engine (Lexer, Recursive-Descent/LL(1) Parser, Semantic Schema Validator, Symbol Table, and IR Code Generator) that runs independently and deterministically without external API dependencies, with optional Gemini assistance for ambiguous natural language interpretation.
  - *Why*: Capstone viva requirements require demonstrating real compiler theory (tokens, AST nodes, type checks, symbol tables, three-address/structured IR), avoiding black-box hallucination.
  - *Alternatives Considered*: Pure LLM prompt translation was rejected because it does not demonstrate actual lexical, syntax, and semantic compilation stages.

- **Decision 2: Persistent On-Disk Relational SQLite Storage**
  - *Chosen Approach*: Use SQLite with a real on-disk `.db` database initialized with populated `students`, `courses`, and `departments` tables (including 25+ real academic records, cities, CGPAs, and departments), exposed via Express REST endpoints.
  - *Why*: Ensures realistic SQL execution, genuine schema reflection, transactional stability, and persistence between page reloads.
  - *Alternatives Considered*: In-memory mock arrays were rejected as they lack relational SQL execution capabilities and persistence.

- **Decision 3: Integrated Full-Stack Express & Vite Architecture**
  - *Chosen Approach*: Single dev server / unified server configuration routing `/api/*` endpoints to the Express backend while Vite serves the React frontend, fully compatible with Google AI Studio and independent Node.js deployment.
  - *Why*: Provides seamless API access, avoids CORS friction, and ensures simple one-command startup for evaluation.

---

## 4. Technical Architecture & Data Strategy

```
┌────────────────────────────────────────────────────────────────────────┐
│                        SQLGen Client (React 19)                        │
├────────────────────────────────────────────────────────────────────────┤
│  Top Navigation (Brand · Breadcrumbs · Theme Toggle · User Menu)       │
├──────────────────────┬─────────────────────────────────────────────────┤
│  Navigation Sidebar  │  Active Viewport:                               │
│  - Studio            │  ┌───────────────────────────────────────────┐  │
│  - Compiler Explorer │  │ Natural Language Studio / Explorer        │  │
│  - Database Explorer │  │ - Natural Query Input & Example Chips     │  │
│  - SQL Console       │  │ - 8-Stage Interactive Compiler Pipeline   │  │
│  - Query History     │  │ - AST Graph & Symbol Table Inspector      │  │
│  - Support & Tickets │  │ - SQL Output & Live Execution Results     │  │
│  - Admin Dashboard   │  └───────────────────────────────────────────┘  │
└──────────────────────┴─────────────────────────────────────────────────┘
                                   │  HTTP / REST
                                   ▼
┌────────────────────────────────────────────────────────────────────────┐
│                      Express Backend Service                           │
├──────────────────────┬─────────────────────────┬───────────────────────┤
│  Auth Middleware     │  Compiler Pipeline      │  Database Service     │
│  - Session tokens    │  1. Input Preprocessor  │  - Schema Introspect  │
│  - Role check (User/ │  2. Lexer & Tokens      │  - Read-Only SELECT   │
│    Admin)            │  3. Grammar & AST Parse │  - Parameterized Run  │
│  - Demo auth bypass  │  4. Semantic Analyzer   │  - CSV Import/Export  │
│                      │  5. Symbol Table        │                       │
│                      │  6. Structured IR       │                       │
│                      │  7. SQL Code Generator  │                       │
│                      │  8. Execution Engine    │                       │
└──────────────────────┴─────────────────────────┴───────────────────────┘
                                   │
                                   ▼
┌────────────────────────────────────────────────────────────────────────┐
│                    On-Disk SQLite Database                             │
│  Tables: students (25+ rows), courses, departments, queries, tickets   │
└────────────────────────────────────────────────────────────────────────┘
```

### Compiler Engine Architecture (The 8 Formal Stages)
1. **Input Normalization**: Case folding, punctuation trimming, synonym mapping (e.g. "top five" → `LIMIT 5`, "greater than" → `>`, "descending" → `DESC`).
2. **Lexical Analysis (Lexer)**: Regex-based finite-state scanner generating typed tokens (`KEYWORD`, `IDENTIFIER_TABLE`, `IDENTIFIER_COLUMN`, `OPERATOR`, `AGGREGATE`, `LITERAL_STRING`, `LITERAL_NUMBER`, `ORDER_DIR`, `LIMIT`).
3. **Syntax Analysis (Parser)**: Recursive-descent grammar parser constructing an Abstract Syntax Tree (`SelectQueryNode`, `ProjectionNode`, `WhereClauseNode`, `ConditionNode`, `OrderByNode`, `LimitNode`).
4. **Semantic Analysis**: Schema binding against actual SQLite metadata. Validates table existence, column presence, type compatibility, and aggregation constraints; emits detailed validation reports.
5. **Symbol Table Manager**: Hash map maintaining identifiers with scope, entity type (table, column, aggregate alias), SQLite physical column affinity, and resolution state.
6. **Intermediate Representation (IR)**: High-level relational algebra tree encoding projection list, source relations, boolean condition tree, order specifications, and limit offsets.
7. **SQL Code Generation**: Structured AST/IR visitor emitting standard parameterized SQL statements matching the SQLite engine.
8. **SQL Execution Engine**: Parameterized execution against the SQLite database with timing, row counting, column introspection, and safe read-only enforcement.

### Data Model & Persistence
- **Relational Tables**:
  - `students`: `StudentID` (PK), `Name`, `Gender`, `Department`, `City`, `Age`, `CGPA`.
  - `courses`: `CourseID` (PK), `CourseName`, `Credits`.
  - `departments`: `DepartmentID` (PK), `DepartmentName`, `HOD`.
  - `query_history`: `id`, `user_id`, `nl_query`, `sql_query`, `status`, `duration_ms`, `row_count`, `created_at`.
  - `support_tickets`: `id`, `user_id`, `subject`, `category`, `priority`, `status`, `description`, `admin_response`, `created_at`.
  - `users`: `id`, `name`, `email`, `role`, `created_at`.
