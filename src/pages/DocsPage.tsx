import React from 'react';
import { BookOpen, Layers, CheckCircle2, ShieldCheck, Cpu, Code2, Database, GitFork, Sparkles } from 'lucide-react';

export const DocsPage: React.FC = () => {
  return (
    <div className="max-w-4xl mx-auto space-y-8 pb-12">
      {/* Header */}
      <div className="border-b border-slate-200 dark:border-slate-800 pb-5">
        <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded bg-blue-50 dark:bg-blue-950/60 border border-blue-200 dark:border-blue-800 text-blue-700 dark:text-blue-300 text-xs font-mono font-semibold mb-3">
          <BookOpen className="w-3.5 h-3.5" />
          <span>Production Compiler Engine Technical Specification</span>
        </div>
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white font-display tracking-tight">
          SQLGen Pro: Enterprise Compiler Architecture & Formal Grammar
        </h1>
        <p className="text-sm text-slate-600 dark:text-slate-400 mt-1 leading-relaxed">
          Technical documentation detailing the 8-stage translation pipeline from natural language phrases into relational algebra, intermediate representation (IR), and parameterized SQL statements on SQLite.
        </p>
      </div>

      {/* Compiler Theory Core Flow */}
      <section className="space-y-4">
        <h2 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
          <Cpu className="w-5 h-5 text-blue-600 dark:text-blue-400" />
          <span>The 8 Formal Compilation Phases</span>
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
          <div className="p-4 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-1.5">
            <span className="font-mono font-bold text-blue-600 dark:text-blue-400">Phase 1: Input Preprocessing</span>
            <h4 className="font-semibold text-slate-900 dark:text-white">Lexical Normalization & Cleaning</h4>
            <p className="text-slate-600 dark:text-slate-400 leading-normal">
              Cleans user input, normalizes numerals ("five" → "5"), canonicalizes operator phrases ("greater than" → "&gt;"), and strips terminal punctuation marks.
            </p>
          </div>

          <div className="p-4 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-1.5">
            <span className="font-mono font-bold text-indigo-600 dark:text-indigo-400">Phase 2: Lexical Analysis</span>
            <h4 className="font-semibold text-slate-900 dark:text-white">Scanning, Tokenization & Fuzzy Recovery</h4>
            <p className="text-slate-600 dark:text-slate-400 leading-normal">
              Scans input stream into typed tokens: <code className="font-mono">KEYWORD</code>, <code className="font-mono">IDENTIFIER_TABLE</code>, <code className="font-mono">IDENTIFIER_COLUMN</code>, <code className="font-mono">OPERATOR</code>, <code className="font-mono">JOIN</code>, <code className="font-mono">GROUP_BY</code>, <code className="font-mono">HAVING</code>, and <code className="font-mono">LITERAL</code>. Includes Levenshtein distance calculations to automatically recover from typos.
            </p>
          </div>

          <div className="p-4 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-1.5">
            <span className="font-mono font-bold text-purple-600 dark:text-purple-400">Phase 3: Syntax Analysis</span>
            <h4 className="font-semibold text-slate-900 dark:text-white">Grammar & Abstract Syntax Tree (AST)</h4>
            <p className="text-slate-600 dark:text-slate-400 leading-normal">
              A recursive-descent parser constructs an Abstract Syntax Tree (AST) supporting Multi-Table JOINs, Nested Subqueries, GROUP BY groupings, HAVING conditions, Order By, and Limit nodes.
            </p>
          </div>

          <div className="p-4 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-1.5">
            <span className="font-mono font-bold text-teal-600 dark:text-teal-400">Phase 4: Semantic Analysis</span>
            <h4 className="font-semibold text-slate-900 dark:text-white">Catalog Binding & Type Verification</h4>
            <p className="text-slate-600 dark:text-slate-400 leading-normal">
              Validates symbols dynamically against SQLite catalog metadata. Checks table existence, attribute bindings across joined tables, type compatibility, and emits actionable suggestions ("Did you mean 'CGPA'?") instead of hard crashes.
            </p>
          </div>

          <div className="p-4 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-1.5">
            <span className="font-mono font-bold text-sky-600 dark:text-sky-400">Phase 5: Symbol Table</span>
            <h4 className="font-semibold text-slate-900 dark:text-white">Scoped Symbol Resolution</h4>
            <p className="text-slate-600 dark:text-slate-400 leading-normal">
              Maintains an active symbol table recording symbol names, entity types (Base Table, Joined Table, Column, Aggregate Alias, Parameter), storage affinities, and resolution scopes.
            </p>
          </div>

          <div className="p-4 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-1.5">
            <span className="font-mono font-bold text-amber-600 dark:text-amber-400">Phase 6: Intermediate Representation</span>
            <h4 className="font-semibold text-slate-900 dark:text-white">Relational Algebra & Three-Address Code</h4>
            <p className="text-slate-600 dark:text-slate-400 leading-normal">
              Generates mathematical relational algebra expressions (<code className="font-mono">π [...] ( σ [...] ( R ⋈ S ) )</code>) and Three-Address Code (TAC) execution quadruples (<code className="font-mono">t1 = SCAN, t2 = JOIN, t3 = GROUP_BY</code>).
            </p>
          </div>

          <div className="p-4 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-1.5">
            <span className="font-mono font-bold text-emerald-600 dark:text-emerald-400">Phase 7: SQL Code Generation</span>
            <h4 className="font-semibold text-slate-900 dark:text-white">Target SQL & Parameterization</h4>
            <p className="text-slate-600 dark:text-slate-400 leading-normal">
              Translates the structured IR into valid ANSI SQLite statements with JOIN ... ON, GROUP BY, and HAVING. Emits parameterized prepared statements (<code className="font-mono">?</code> bindings) to eliminate SQL injection vectors.
            </p>
          </div>

          <div className="p-4 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-1.5">
            <span className="font-mono font-bold text-rose-600 dark:text-rose-400">Phase 8: SQL Execution</span>
            <h4 className="font-semibold text-slate-900 dark:text-white">Prepared Statement Execution</h4>
            <p className="text-slate-600 dark:text-slate-400 leading-normal">
              Executes the parameterized statement against the real SQLite engine via <code className="font-mono">better-sqlite3</code> in WAL mode. Measures execution duration in milliseconds and returns row records.
            </p>
          </div>
        </div>
      </section>

      {/* Grammar Specification */}
      <section className="space-y-3">
        <h2 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
          <Code2 className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
          <span>Context-Free Grammar (CFG) Specification</span>
        </h2>

        <div className="p-4 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-900 text-slate-100 font-mono text-xs leading-relaxed overflow-x-auto">
          <div className="text-slate-500">// Formal Extended BNF Grammar Rules for SQLGen Pro</div>
          <div>Query            ::= Command Projection FromClause [JoinClauseList] [WhereClause] [GroupByClause] [HavingClause] [OrderClause] [LimitClause]</div>
          <div>Command          ::= 'FIND' | 'DISPLAY' | 'SHOW' | 'SELECT' | 'GET' | 'LIST'</div>
          <div>Projection       ::= '*' | AttributeList | AggregateExpr</div>
          <div>AggregateExpr    ::= ('COUNT' | 'AVG' | 'SUM' | 'MIN' | 'MAX') '(' (Attribute | '*') ')'</div>
          <div>FromClause       ::= ['FROM' | 'IN' | 'OF'] TableIdentifier</div>
          <div>JoinClause       ::= ('INNER' | 'LEFT') 'JOIN' TableIdentifier 'ON' Condition</div>
          <div>WhereClause      ::= ['WHERE' | 'WHOSE' | 'WITH'] ConditionList</div>
          <div>ConditionList    ::= Condition &#123; ('AND' | 'OR') Condition &#125;</div>
          <div>Condition        ::= Attribute Operator (StringLiteral | NumericLiteral | Subquery)</div>
          <div>Subquery         ::= '(' 'SELECT' Projection 'FROM' TableIdentifier [WhereClause] ')'</div>
          <div>GroupByClause    ::= 'GROUP BY' AttributeList</div>
          <div>HavingClause     ::= 'HAVING' AggregateExpr Operator NumericLiteral</div>
          <div>Operator         ::= '=' | '&gt;' | '&lt;' | '&gt;=' | '&lt;=' | '!=' | 'LIKE' | 'IN'</div>
          <div>OrderClause      ::= 'ORDER BY' Attribute ('ASC' | 'DESC')</div>
          <div>LimitClause      ::= 'LIMIT' IntegerLiteral</div>
        </div>
      </section>

      {/* Security & Reliability */}
      <section className="p-4 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-xs space-y-2">
        <h3 className="font-semibold text-slate-900 dark:text-white flex items-center gap-1.5">
          <ShieldCheck className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
          <span>Security & Read-Only Invariants</span>
        </h3>
        <p className="text-slate-600 dark:text-slate-400 leading-relaxed">
          SQLGen Pro enforces a strict read-only execution invariant: all query submissions are parsed and scanned for destructive DDL or DML statements (<code className="font-mono">DROP</code>, <code className="font-mono">DELETE</code>, <code className="font-mono">UPDATE</code>, <code className="font-mono">ALTER</code>). Any non-SELECT statement is rejected during Semantic Analysis and trapped in the backend Execution engine. Furthermore, parameter values are bound via prepared statements rather than raw string concatenation.
        </p>
      </section>
    </div>
  );
};
