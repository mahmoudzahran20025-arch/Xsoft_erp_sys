# 🏛️ PROJECT MASTER PLAN - Xsoft ERP System

> **Single Source of Truth & Context Anchor**  
> Created: 2026-01-21 | Status: Active  
> Stack: Next.js 14 + Cloudflare Workers + D1/SQLite + Clerk Auth

---

## 📋 Table of Contents

1. [Project Overview](#-project-overview)
2. [Known Issues & Bugs](#-known-issues--bugs)
3. [Architectural & Code Standards (The Law)](#️-architectural--code-standards-the-law)
4. [The Execution Roadmap (13 Stages)](#️-the-execution-roadmap-13-stages)
5. [Technical Specifications](#-technical-specifications)
6. [File Structure Reference](#-file-structure-reference)

---

## 🎯 Project Overview

### Purpose
A comprehensive ERP system for **Soft Cream** business operations, managing:
- Multi-branch operations
- Employee management (Users, Roles, Shifts)
- Task & Workflow management
- Inventory control
- Sales & POS
- Attendance tracking
- Reporting & Analytics

### Tech Stack
| Layer | Technology | Notes |
|-------|-----------|-------|
| Frontend | Next.js 14 (App Router) | Server & Client Components |
| UI Library | Shadcn/ui + Tailwind CSS | Radix primitives |
| Auth | Clerk | JWT-based, role management |
| Backend | Cloudflare Workers | Edge-deployed API |
| Database | D1 (SQLite) | Cloudflare's edge database |
| ORM | Drizzle | Type-safe queries |
| Validation | Zod | Schema validation |
| State | React Query (TanStack) | Server state management |

---

## 🚨 Known Issues & Bugs

> [!CAUTION]
> These are the HIGH PRIORITY issues that must be fixed before feature development.

### 1. Infinite Loop in Branches Page
- **Location**: `app/dashboard/branches/page.tsx`
- **Symptom**: Endless API calls to `/api/branches`
- **Root Cause**: Unstable `useEffect` dependencies or missing memoization
- **Impact**: Performance degradation, potential Cloudflare billing issues

### 2. D1_TYPE_ERROR with Dates
- **Location**: Multiple services in `worker/src/services/`
- **Symptom**: `D1_TYPE_ERROR` when saving/reading Date objects
- **Root Cause**: D1/SQLite doesn't handle JavaScript `Date` objects directly
- **Fix Required**: Convert ALL dates to ISO 8601 strings before DB operations

### 3. Read-Only UI in Users Page
- **Location**: `app/dashboard/users/page.tsx`
- **Symptom**: Edit/Delete buttons non-functional
- **Root Cause**: Missing event handlers and API integration

### 4. Admin Auth Bug (Fixed ✅)
- **Status**: Resolved in previous session
- **Details**: Admin role now correctly has access to all branches

---

## 🛡️ Architectural & Code Standards (The Law)

> [!IMPORTANT]
> These standards are NON-NEGOTIABLE. All code must comply.

### 1. Backend Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                    CLOUDFLARE WORKER                        │
│  ┌─────────┐    ┌──────────┐    ┌─────────────────────┐    │
│  │ Routes  │───▶│ Services │───▶│ Database (D1)       │    │
│  │ (API)   │    │ (Logic)  │    │ via Drizzle ORM     │    │
│  └─────────┘    └──────────┘    └─────────────────────┘    │
└─────────────────────────────────────────────────────────────┘
```

**Rules:**
- ✅ Worker is the **Single Source of Truth (SSOT)**
- ✅ ALL business logic lives in `worker/src/services/`
- ❌ NO business logic in Frontend
- ❌ NO direct DB access from Frontend

### 2. Database Standards (D1/SQLite)

```typescript
// ❌ NEVER DO THIS - Will cause D1_TYPE_ERROR
const task = {
  created_at: new Date(),  // JavaScript Date object
  due_date: new Date()
};

// ✅ ALWAYS DO THIS - ISO String format
const task = {
  created_at: new Date().toISOString(),  // "2026-01-21T12:35:54.000Z"
  due_date: new Date().toISOString()
};
```

**Date Handling Rules:**
| Operation | Format | Example |
|-----------|--------|---------|
| Save to DB | ISO 8601 String | `"2026-01-21T12:35:54.000Z"` |
| Read from DB | Parse to Date | `new Date(row.created_at)` |
| API Response | ISO String | `"2026-01-21T12:35:54.000Z"` |
| UI Display | Formatted | `formatDate(isoString)` |

### 3. Frontend Standards (Next.js 14)

**Component Rules:**
```typescript
// ✅ CORRECT: Stable useEffect with proper dependencies
const [data, setData] = useState([]);
const fetchData = useCallback(async () => {
  const result = await api.getBranches();
  setData(result);
}, []); // Stable reference

useEffect(() => {
  fetchData();
}, [fetchData]); // Won't cause infinite loop

// ❌ WRONG: Unstable reference causes infinite loop
useEffect(() => {
  async function loadData() {
    const result = await api.getBranches();
    setData(result); // State change → re-render → useEffect → repeat!
  }
  loadData();
}); // Missing dependency array!
```

**Preferred Approach - TanStack Query:**
```typescript
// ✅ BEST: Use TanStack Query (React Query)
import { useQuery } from '@tanstack/react-query';

function BranchesPage() {
  const { data, isLoading, error } = useQuery({
    queryKey: ['branches'],
    queryFn: () => api.getBranches(),
  });
  // No infinite loops, built-in caching, loading states
}
```

### 4. Type Safety Standards

**Shared Types Location:** `shared/` directory

```typescript
// shared/types/api-response.ts
export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: {
    code: string;
    message: string;
  };
  meta?: {
    total: number;
    page: number;
    limit: number;
  };
}

// shared/types/user.ts
export interface User {
  id: string;
  clerkId: string;
  email: string;
  name: string;
  role: 'Admin' | 'Manager' | 'Employee';
  branchId: string | null;
  branchAccess: 'all' | 'assigned' | 'none';
  createdAt: string; // ISO String, NOT Date
  updatedAt: string; // ISO String, NOT Date
}
```

### 5. API Design Standards

**RESTful Endpoints:**
| Method | Endpoint | Action |
|--------|----------|--------|
| GET | `/api/users` | List all (with pagination) |
| GET | `/api/users/:id` | Get single |
| POST | `/api/users` | Create |
| PUT | `/api/users/:id` | Update |
| DELETE | `/api/users/:id` | Delete |

**Standard Response Format:**
```typescript
// Success Response
{
  "success": true,
  "data": { ... },
  "meta": { "total": 100, "page": 1, "limit": 20 }
}

// Error Response
{
  "success": false,
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Email is required"
  }
}
```

### 6. Validation Standards (Zod)

```typescript
// ✅ ALWAYS validate inputs with Zod
import { z } from 'zod';

export const createUserSchema = z.object({
  email: z.string().email('Invalid email format'),
  name: z.string().min(2, 'Name must be at least 2 characters'),
  role: z.enum(['Admin', 'Manager', 'Employee']),
  branchId: z.string().uuid().optional(),
});

// In route handler
const validation = createUserSchema.safeParse(body);
if (!validation.success) {
  return errorResponse('VALIDATION_ERROR', validation.error.message);
}
```

---

## 🗺️ The Execution Roadmap (13 Stages)

### STAGE 0: Deep Analysis & Documentation
> **Priority: CRITICAL** | Status: In Progress

| Task | Status | Notes |
|------|--------|-------|
| Identify Admin Auth Bug | ✅ Fixed | Branch access now works |
| Identify D1 Date Crash | ⏳ Pending | High Priority |
| Identify Infinite Loop in Branches | ⏳ Pending | High Priority |
| Document current architecture | ⏳ Pending | This document |

---

### STAGE 1: Architecture Foundation
> **Priority: HIGH** | Dependencies: None

**Goal**: Create utility functions and API wrappers that ALL modules will use.

| Task | File | Description |
|------|------|-------------|
| Create `formatDate` | `lib/utils/date.ts` | Convert ISO → human readable |
| Create `formatCurrency` | `lib/utils/currency.ts` | EGP formatting |
| Create `toISOString` | `lib/utils/date.ts` | Safe Date → ISO conversion |
| Define API Response Types | `shared/types/api.ts` | Unified response wrappers |
| Create `handleApiError` | `lib/utils/api-error.ts` | Unified error handling |

**Code Example:**
```typescript
// lib/utils/date.ts
export function formatDate(isoString: string, locale = 'ar-EG'): string {
  if (!isoString) return '-';
  return new Date(isoString).toLocaleDateString(locale, {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });
}

export function toISOString(date: Date | string | null): string | null {
  if (!date) return null;
  if (typeof date === 'string') return date;
  return date.toISOString();
}
```

---

### STAGE 2: Data Layer (Repository Pattern)
> **Priority: HIGH** | Dependencies: Stage 1

**Goal**: Fix all date handling bugs in services and ensure atomic operations.

| Task | File | Description |
|------|------|-------------|
| Refactor Task Service | `worker/src/services/tasks.ts` | Fix Date → ISO conversion |
| Refactor Branch Service | `worker/src/services/branches.ts` | Fix Date handling |
| Refactor User Service | `worker/src/services/users.ts` | Ensure proper types |
| Refactor Shift Service | `worker/src/services/shifts.ts` | Fix datetime handling |

**Pattern to Apply:**
```typescript
// worker/src/services/tasks.ts
export async function createTask(db: D1Database, data: CreateTaskInput): Promise<Task> {
  const now = new Date().toISOString(); // ✅ Always ISO String
  
  const result = await db.prepare(`
    INSERT INTO tasks (id, title, description, status, due_date, created_at, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `).bind(
    generateId(),
    data.title,
    data.description,
    'pending',
    data.dueDate, // Already ISO String from validation
    now,
    now
  ).run();
  
  return result;
}
```

---

### STAGE 3: API Layer (RESTful Design)
> **Priority: HIGH** | Dependencies: Stage 2

**Goal**: Standardize all API routes with consistent patterns.

| Task | Files | Description |
|------|-------|-------------|
| Standardize Users API | `worker/src/routes/users.ts` | Full CRUD |
| Standardize Branches API | `worker/src/routes/branches.ts` | Full CRUD |
| Standardize Tasks API | `worker/src/routes/tasks.ts` | Full CRUD + Status |
| Standardize Shifts API | `worker/src/routes/shifts.ts` | Full CRUD |
| Implement Error Middleware | `worker/src/middleware/error.ts` | Unified catching |

**Route Structure Template:**
```typescript
// worker/src/routes/[module].ts
router.get('/api/[module]', authMiddleware, listHandler);
router.get('/api/[module]/:id', authMiddleware, getHandler);
router.post('/api/[module]', authMiddleware, adminOnlyMiddleware, createHandler);
router.put('/api/[module]/:id', authMiddleware, adminOnlyMiddleware, updateHandler);
router.delete('/api/[module]/:id', authMiddleware, adminOnlyMiddleware, deleteHandler);
```

---

### STAGE 4: Component Library (Reusable UI)
> **Priority: MEDIUM** | Dependencies: Stage 3

**Goal**: Build reusable UI components to avoid code duplication.

| Component | Location | Features |
|-----------|----------|----------|
| DataTable | `components/ui/data-table.tsx` | Pagination, Search, Filter, Sort |
| ActionModal | `components/ui/action-modal.tsx` | Create/Edit forms |
| DeleteConfirmDialog | `components/ui/delete-confirm.tsx` | Confirmation dialogs |
| StatusBadge | `components/ui/status-badge.tsx` | Colored status indicators |
| LoadingSkeleton | `components/ui/loading-skeleton.tsx` | Table/Card skeletons |

---

### STAGE 5: Feature Modules (Execution)
> **Priority: HIGH** | Dependencies: Stage 4

**Goal**: Complete CRUD functionality for all modules.

#### 5.1 Users Module
| Feature | Status | Notes |
|---------|--------|-------|
| List Users | ⏳ | With pagination |
| View User Details | ⏳ | Profile card |
| Create User | ⏳ | Form with validation |
| Edit User | ⏳ | **Currently broken** |
| Delete User | ⏳ | With confirmation |
| Manage Roles | ⏳ | Role switcher UI |

#### 5.2 Branches Module
| Feature | Status | Notes |
|---------|--------|-------|
| List Branches | ⏳ | **Fix infinite loop** |
| View Branch Details | ⏳ | With stats |
| Create Branch | ⏳ | Form + location |
| Edit Branch | ⏳ | With manager assignment |
| Delete Branch | ⏳ | With cascade handling |

#### 5.3 Tasks Module
| Feature | Status | Notes |
|---------|--------|-------|
| List Tasks | ⏳ | **Fix D1_TYPE_ERROR** |
| Create Task | ⏳ | With due date |
| Edit Task | ⏳ | Status workflow |
| Delete Task | ⏳ | Archive pattern |
| Status Transitions | ⏳ | Pending → In Progress → Done |

#### 5.4 Shifts Module
| Feature | Status | Notes |
|---------|--------|-------|
| Manager View | ⏳ | Assign employees to shifts |
| Employee View | ⏳ | See assigned shifts |
| Create Shift | ⏳ | Date + Time + Branch |
| Attendance Integration | ⏳ | Link to attendance records |

---

### STAGE 6: State Management & Caching
> **Priority: MEDIUM** | Dependencies: Stage 5

**Goal**: Optimize data fetching and implement optimistic updates.

| Task | Description |
|------|-------------|
| TanStack Query Setup | Configure React Query with proper defaults |
| Optimistic Updates | UI updates before server confirms |
| Query Invalidation | Smart cache invalidation after mutations |
| Stale Time Config | Reduce unnecessary refetches |

```typescript
// lib/providers/query-provider.tsx
const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 1000 * 60 * 5, // 5 minutes
      gcTime: 1000 * 60 * 30, // 30 minutes
      retry: 1,
    },
  },
});
```

---

### STAGE 7: Error Boundaries & Loading States
> **Priority: MEDIUM** | Dependencies: Stage 6

**Goal**: Replace white screens with proper UX.

| Component | Purpose |
|-----------|---------|
| ErrorBoundary | Catch React errors, show fallback UI |
| PageError | "Something went wrong" page |
| TableSkeleton | Animated loading for tables |
| CardSkeleton | Animated loading for cards |
| EmptyState | "No data found" with action |

---

### STAGE 8: Performance Optimization
> **Priority: LOW** | Dependencies: Stage 7

**Goal**: Lazy load heavy components, optimize bundle size.

| Task | Description |
|------|-------------|
| Lazy Load Modals | `React.lazy()` for form modals |
| Image Optimization | Next.js Image component |
| Bundle Analysis | Identify large dependencies |
| Code Splitting | Per-route code splitting |

---

### STAGE 9: Security & Validation
> **Priority: HIGH** | Dependencies: Stage 3

**Goal**: Enforce validation on ALL inputs, double-check RBAC.

| Task | Description |
|------|-------------|
| Zod Schemas | All API inputs validated |
| RBAC Audit | Verify Admin sees all, Manager sees branch |
| Input Sanitization | Prevent XSS in user inputs |
| Rate Limiting | Cloudflare-level rate limits |

---

### STAGE 10: Testing & QA
> **Priority: HIGH** | Dependencies: Stage 9

**Goal**: Comprehensive testing for critical paths.

| Test Type | Scope |
|-----------|-------|
| Unit Tests | Service functions (Vitest) |
| Integration Tests | API routes |
| E2E Tests | Critical user flows (Playwright) |
| Manual Testing | Date handling across timezones |

**Critical Test Cases:**
- [ ] Date parsing in Egypt timezone (UTC+2)
- [ ] Role switching (Admin → Manager → Employee)
- [ ] Branch context switching
- [ ] Concurrent updates to same record

---

### STAGE 11: Monitoring & Logging
> **Priority: MEDIUM** | Dependencies: Stage 10

**Goal**: Visibility into production issues.

| Task | Description |
|------|-------------|
| Error Logging | Log errors to Cloudflare Dashboard |
| Performance Metrics | Track response times |
| Alert Setup | Notify on error spikes |

---

### STAGE 12: Documentation & Handoff
> **Priority: LOW** | Dependencies: Stage 11

**Goal**: Complete documentation for maintainability.

| Document | Purpose |
|----------|---------|
| README.md | Setup & deployment guide |
| API_DOCS.md | API reference |
| ARCHITECTURE.md | System design overview |
| CONTRIBUTING.md | Code standards for team |

---

## 📐 Technical Specifications

### Database Schema Reference

```sql
-- Users Table
CREATE TABLE users (
  id TEXT PRIMARY KEY,
  clerk_id TEXT UNIQUE NOT NULL,
  email TEXT NOT NULL,
  name TEXT NOT NULL,
  role TEXT CHECK(role IN ('Admin', 'Manager', 'Employee')),
  branch_id TEXT REFERENCES branches(id),
  branch_access TEXT DEFAULT 'assigned',
  created_at TEXT NOT NULL,  -- ISO 8601 String
  updated_at TEXT NOT NULL   -- ISO 8601 String
);

-- Branches Table
CREATE TABLE branches (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  address TEXT,
  manager_id TEXT REFERENCES users(id),
  is_active INTEGER DEFAULT 1,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

-- Tasks Table
CREATE TABLE tasks (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  description TEXT,
  status TEXT DEFAULT 'pending',
  assigned_to TEXT REFERENCES users(id),
  branch_id TEXT REFERENCES branches(id),
  due_date TEXT,  -- ISO 8601 String
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);
```

---

## 📁 File Structure Reference

```
SOFT-CREAM-ERB-SYS/
├── app/                          # Next.js App Router
│   ├── api/                      # API Routes (proxies to Worker)
│   ├── dashboard/                # Dashboard pages
│   │   ├── branches/             # Branch management
│   │   ├── users/                # User management
│   │   ├── tasks/                # Task management
│   │   ├── shifts/               # Shift management
│   │   └── ...
│   └── layout.tsx
├── components/                   # React Components
│   ├── auth/                     # Auth guards
│   ├── ui/                       # Shadcn UI components
│   └── ...
├── lib/                          # Utilities & Hooks
│   ├── hooks/                    # Custom React hooks
│   ├── utils/                    # Helper functions
│   └── validation/               # Zod schemas
├── shared/                       # Shared types (FE + BE)
│   └── types/
├── worker/                       # Cloudflare Worker
│   └── src/
│       ├── routes/               # API route handlers
│       ├── services/             # Business logic
│       ├── middleware/           # Auth, logging, etc.
│       ├── db/                   # Schema & migrations
│       └── types/                # Backend types
└── docs/                         # Documentation
```

---

## ✅ Execution Protocol

When implementing any stage, follow this checklist:

1. **Create Branch**: `git checkout -b stage-X-description`
2. **Read This File**: Reference standards before coding
3. **Implement**: Follow patterns defined above
4. **Test**: Run relevant test suite
5. **PR**: Create pull request with description
6. **Review**: Get approval before merge

---

> [!NOTE]
> **Context Injection Complete**: This file serves as the persistent memory anchor.  
> To execute any stage, reference: "Implement STAGE X following PROJECT_MASTER_PLAN.md"

---

**Document Version**: 1.0  
**Last Updated**: 2026-01-21  
**Maintainer**: AI Assistant (Claude)
