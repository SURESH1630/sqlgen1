# SQLGen – Compiler-Based Natural Language Query Translator

SQLGen is a professional full-stack web application that translates natural English questions into verified, parameter-safe SQL queries using formal compiler design theory. Backed by a persistent on-disk SQLite database, it demonstrates an authentic 8-stage compiler pipeline designed for B.Tech Compiler Design capstone evaluations and viva demonstrations.

---

## 🚀 Key Features

1. **Natural Language Query Studio**: Translate plain English sentences (e.g. *"Find students from Chennai whose CGPA is above 8"*) to SQL and execute them against the SQLite database in real time.
2. **8-Stage Compiler Explorer**:
   - **Stage 1: Input Preprocessing**: Lexical case normalization and synonym mapping.
   - **Stage 2: Lexical Analysis**: Scanning into typed tokens (`KEYWORD`, `IDENTIFIER_TABLE`, `IDENTIFIER_COLUMN`, `OPERATOR`, `LITERAL_STRING`, `LITERAL_NUMBER`, `AGGREGATE`).
   - **Stage 3: Syntax Analysis**: Recursive-descent parser producing an Abstract Syntax Tree (AST).
   - **Stage 4: Semantic Analysis**: Schema binding against SQLite catalog, type compatibility checks, and read-only invariants.
   - **Stage 5: Symbol Table**: Scoped identifier directory with catalog data type affinities.
   - **Stage 6: Intermediate Representation (IR)**: Relational algebra formula (`π [...] ( σ [...] )`) and Three-Address Code quadruples.
   - **Stage 7: SQL Code Generation**: Parameterized prepared statements preventing SQL injection.
   - **Stage 8: SQL Execution**: Safe prepared statement execution against SQLite with latency measurement.
3. **Database Explorer**: Direct inspection of `students`, `courses`, and `departments` tables with column data types, row counts, and custom CSV import.
4. **SQL Console**: Interactive SQL scratchpad with syntax highlighting, sample snippets, and CSV export.
5. **Query History & Saved Queries**: Audit log with execution duration, status, and rerun capabilities.
6. **Support Center & Assistant**: Automated compiler knowledge base chatbot and support ticket queue.
7. **System Administration**: User role management (promoting/demoting admins and users) and ticket resolution.

---

## 🛠️ Technology Stack

- **Frontend**: React 19, TypeScript, Tailwind CSS v4, Lucide Icons, Recharts.
- **Backend**: Node.js, Express.js.
- **Database**: SQLite (`better-sqlite3`) on `./data/sqlgen.db`.
- **AI Integration**: Optional Google GenAI SDK (`@google/genai`) for conversational documentation assistance (the deterministic compiler runs without any API key).

---

## 📦 Database Schema & Seed Data

The database initializes automatically with three relational tables:
- `students` (28 records): `StudentID` (PK), `Name`, `Gender`, `Department`, `City`, `Age`, `CGPA`.
- `courses` (7 records): `CourseID` (PK), `CourseName`, `Credits`.
- `departments` (5 records): `DepartmentID` (PK), `DepartmentName`, `HOD`.

---

## 💻 Local Development Setup

### 1. Prerequisites
- Node.js 18+ (tested on Node.js 20 & 22)
- npm or yarn

### 2. Installation
```bash
# Clone the repository
git clone <repo-url>
cd sqlgen

# Install dependencies
npm install
```

### 3. Environment Variables
Create a `.env` file based on `.env.example`:
```bash
cp .env.example .env
```
*(Note: GEMINI_API_KEY is completely optional. The compiler engine is 100% deterministic and runs without it).*

### 4. Running the Unified Dev Server
Starts both the Express API and Vite React frontend concurrently on port 3000:
```bash
npm run dev
```
Open `http://localhost:3000` in your browser.

---

## 🚢 Production Build & Deployment

### Build for Production
```bash
npm run build
```

### Run in Production Mode
```bash
npm start
```

### Deploying to Render / Railway / Google Cloud Run
- **Build Command**: `npm install && npm run build`
- **Start Command**: `npm start`
- **Port**: Set `PORT=3000` or use the host's `$PORT` environment variable.

---

## 🎓 Academic Viva Benchmark Queries

1. `Find the gender of student S103.`
2. `Display all students.`
3. `Find students from Chennai.`
4. `Show students whose CGPA is greater than 8.`
5. `Count the total number of students.`
6. `Display the top five students by CGPA.`
7. `Find students from the IT department.`
8. `Display students in descending CGPA order.`
9. `Show the average CGPA.`
10. `Find students from Chennai whose CGPA is above 8.`
