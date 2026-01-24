# SQL-First Architecture

**Version**: 2.0.0
**Date**: 2026-01-22
**Status**: ACTIVE

---

## Architectural Principles

### Core Mandate
```
The system is SQL-FIRST.
Direct SQL queries are the primary data access layer.
ORMs are OPTIONAL helpers, not architectural dependencies.
UI must NEVER depend on ORM logic.
Backend owns all SQL execution.
```

### Directory Structure
```
worker/src/
├── db/
│   ├── sql/                    # Pure SQL queries
│   │   ├── executor.ts         # Core D1 access layer
│   │   ├── index.ts            # Query exports
│   │   ├── tasks.sql.ts        # Task queries
│   │   ├── attendance.sql.ts   # Attendance queries
│   │   ├── users.sql.ts        # User queries (TBD)
│   │   └── ...
│   └── schema.ts               # Drizzle schema (reference only)
│
├── repositories/               # Data access layer
│   ├── tasks.repository.ts     # Task CRUD + batch
│   ├── attendance.repository.ts # Attendance CRUD + schedule
│   └── index.ts
│
├── routes/                     # API routes (business logic)
│   ├── tasks-v2.ts             # SQL-first tasks API
│   └── ...
│
└── services/                   # Legacy (migrating away)
```

---

## Layer Responsibilities

### 1. SQL Layer (`/db/sql/`)
**Purpose**: Pure SQL query strings. No ORM magic.

```typescript
// CORRECT: Pure SQL
export const TASKS_QUERIES = {
  findById: `SELECT * FROM tasks WHERE id = ?`,
  insert: `INSERT INTO tasks (...) VALUES (?, ?, ?)`,
};

// WRONG: ORM abstraction
const task = await db.select().from(tasks).where(eq(tasks.id, id));
```

### 2. Repository Layer (`/repositories/`)
**Purpose**: Data access operations. Uses SQLExecutor.

```typescript
class TasksRepository {
  async findById(id: string): Promise<Task | null> {
    return this.sql.queryOne<Task>(TASKS_QUERIES.findById, [id]);
  }
}
```

### 3. Route Layer (`/routes/`)
**Purpose**: HTTP handling + business logic only.

```typescript
router.get('/:id', async (c) => {
  const repo = getTasksRepository();
  const task = await repo.findById(id);
  return c.json({ success: true, data: task });
});
```

---

## SQLExecutor API

### Basic Queries
```typescript
import { getSQLExecutor } from './db/sql';

const sql = getSQLExecutor();

// SELECT multiple
const result = await sql.query<Task>('SELECT * FROM tasks', []);
// → { rows: Task[], meta: { changes, duration, last_row_id } }

// SELECT one
const task = await sql.queryOne<Task>('SELECT * FROM tasks WHERE id = ?', [id]);
// → Task | null

// INSERT/UPDATE/DELETE
const result = await sql.execute('INSERT INTO tasks ...', [params]);
// → { success: boolean, changes: number, last_row_id: number }
```

### Batch Operations (Transactions)
```typescript
// Atomic batch insert
const result = await sql.batch([
  { sql: 'INSERT INTO tasks ...', params: [/* task 1 */] },
  { sql: 'INSERT INTO tasks ...', params: [/* task 2 */] },
  { sql: 'INSERT INTO tasks ...', params: [/* task 3 */] },
]);
// All succeed or all fail
```

---

## Migration Path

### Phase 1: Foundation (COMPLETE)
- [x] Create SQLExecutor
- [x] Create tasks.sql.ts queries
- [x] Create attendance.sql.ts queries
- [x] Create tasks.repository.ts
- [x] Create tasks-v2.ts routes (batch-ready)
- [x] Create database migration script

### Phase 2: Repository Pattern
- [ ] Create attendance.repository.ts
- [ ] Create users.repository.ts
- [ ] Create branches.repository.ts
- [ ] Create sales.repository.ts

### Phase 3: Route Migration
- [ ] Migrate /api/tasks to tasks-v2
- [ ] Migrate /api/attendance
- [ ] Migrate /api/users
- [ ] Migrate remaining routes

### Phase 4: Drizzle Removal
- [ ] Remove ORM service layer
- [ ] Remove drizzle-orm dependency
- [ ] Keep schema.ts as documentation only

---

## Query Patterns

### Parameterized Queries (Security)
```typescript
// CORRECT: Prepared statement
const result = await sql.query('SELECT * FROM tasks WHERE id = ?', [id]);

// WRONG: String concatenation (SQL injection risk!)
const result = await sql.query(`SELECT * FROM tasks WHERE id = '${id}'`, []);
```

### Dynamic Filters
```typescript
// Use query builders for dynamic conditions
function buildTasksQuery(filters: TaskFilters) {
  let sql = 'SELECT * FROM tasks WHERE 1=1';
  const params: unknown[] = [];

  if (filters.status) {
    sql += ' AND status = ?';
    params.push(filters.status);
  }

  return { sql, params };
}
```

### Joins
```typescript
// Explicit JOINs, no ORM relations
const query = `
  SELECT 
    t.*,
    u.full_name AS assigned_to_name
  FROM tasks t
  LEFT JOIN users u ON u.id = t.assigned_to
  WHERE t.id = ?
`;
```

---

## Performance Guidelines

### Indexes
```sql
-- Add indexes for frequently queried columns
CREATE INDEX idx_tasks_status ON tasks(status);
CREATE INDEX idx_tasks_assigned_to ON tasks(assigned_to);

-- Composite indexes for common filters
CREATE INDEX idx_attendance_employee_date ON attendance(employee_id, attendance_date);
```

### Pagination
```typescript
// Always paginate list queries
const query = 'SELECT * FROM tasks ORDER BY created_at DESC LIMIT ? OFFSET ?';
const params = [limit, (page - 1) * limit];
```

### Batch Operations
```typescript
// Use batch() for bulk inserts (atomic, faster)
await sql.batch(tasks.map(t => ({
  sql: TASKS_QUERIES.insert,
  params: [t.id, t.title, ...],
})));
```

---

## Benefits

| Aspect | Before (ORM) | After (SQL-First) |
|--------|--------------|-------------------|
| **Clarity** | Magic abstractions | Explicit SQL |
| **Performance** | ORM overhead | Direct D1 |
| **Debugging** | Hard to trace | SQL visible |
| **Batch Ops** | Limited | Native transactions |
| **Type Safety** | ORM types | Explicit interfaces |
| **Vendor Lock** | Drizzle-specific | Standard SQL |
| **Evolution** | ORM update risk | Stable |

---

## Testing

### Query Testing
```typescript
// Test SQL strings directly
import { TASKS_QUERIES } from './db/sql/tasks.sql';

test('findById query is valid', () => {
  expect(TASKS_QUERIES.findById).toContain('WHERE');
  expect(TASKS_QUERIES.findById).toContain('?');
});
```

### Repository Testing
```typescript
// Mock SQLExecutor for unit tests
const mockExecutor = {
  query: vi.fn(),
  queryOne: vi.fn(),
  execute: vi.fn(),
  batch: vi.fn(),
};
```

---

## Summary

**This architecture will still be easy to evolve after 2 years.**

Reason:
- SQL is standard, not vendor-specific
- Repositories encapsulate access patterns
- Batch operations are first-class
- No ORM magic to break on updates
- Clear separation of concerns
