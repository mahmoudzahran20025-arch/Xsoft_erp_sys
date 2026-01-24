# API Contracts Reference

**Version**: 1.0.0
**Last Updated**: 2026-01-21
**Purpose**: Canonical API shapes for all backend endpoints

---

## Global Contract

### Standard Response Wrapper
```typescript
interface ApiResponse<T> {
  success: boolean
  data?: T
  error?: { code: string; message: string; details?: Record<string, string[]> }
  meta?: PaginationMeta
}
```

### Authentication
**Header**: `Authorization: Bearer {clerk_token}`
**Middleware**: `requireAuth` | `requirePermission`

---

## Core Endpoints

### Users

**GET `/api/users/me`**
- **Auth**: `requireAuth`
- **Response**: `ApiResponse<User>`
- **User Shape**:
  ```typescript
  {
    id: string
    clerk_id: string
    email: string
    full_name: string
    role: UserRole
    branch_id: string | null
    active: boolean
    created_at: string  // ISO 8601
    updated_at: string  // ISO 8601
  }
  ```

**GET `/api/users`**
- **Auth**: `requireAuth`
- **Response**: `ApiResponse<User[]>`
- **Additional Field**: `branch_name` (joined)

**POST `/api/users`**
- **Auth**: `requirePermission('users.create')`
- **Request**:
  ```typescript
  {
    clerk_id: string
    email: string
    full_name: string
    role: UserRole
    branch_id?: string
  }
  ```

---

### Tasks

**GET `/api/tasks`**
- **Auth**: `requirePermission('tasks.read')`
- **Query Params**: `status`, `assigned_to`, `priority`, `search`, `page`, `limit`
- **Response**: `ApiResponse<Task[]>` with `meta` and `aggregations`
- **Task Shape**:
  ```typescript
  {
    id: string
    title: string
    description?: string
    assigned_to: string
    created_by: string
    branch_id: string
    status: TaskStatus
    priority: TaskPriority
    due_date: string  // ISO 8601
    completed_at?: string | null
    created_at: string
    updated_at: string
  }
  ```

**POST `/api/tasks`**
- **Auth**: `requirePermission('tasks.create')`
- **Request**:
  ```typescript
  {
    title: string
    description?: string
    assigned_to?: string
    priority: 'low' | 'medium' | 'high'
    due_date?: Date  // Converted to ISO string
  }
  ```

---

### Documents

**GET `/api/documents`**
- **Auth**: `requirePermission('documents.read')`
- **Response**: `ApiResponse<Document[]>`

**GET `/api/documents/:id`**
- **Auth**: `requirePermission('documents.read')`
- **Response**: `ApiResponse<Document>`
- **Document Shape**:
  ```typescript
  {
    id: string
    document_number: string
    document_type: DocumentType
    document_date: string  // ISO 8601
    status: DocumentStatus
    total_amount: number
    approved_by?: string | null
    approved_at?: string | null
    posted_at?: string | null
    items?: DocumentItem[]
  }
  ```

**POST `/api/documents`**
- **Auth**: `requirePermission('documents.create')`
- **Request**:
  ```typescript
  {
    document_type: DocumentType
    document_date: Date
    branch_id: string
    items: { product_id: string; quantity: number; unit_price: number }[]
  }
  ```

**PUT `/api/documents/:id/status`**
- **Auth**: `requirePermission('documents.update')`
- **Request**: `{ status: DocumentStatus }`

---

### Branches

**GET `/api/branches`**
- **Auth**: `requirePermission('branches.read')`
- **Response**: `ApiResponse<Branch[]>`

**Branch Shape**:
```typescript
{
  id: string
  code: string
  name: string
  status: 'active' | 'inactive'
  created_at: string
  updated_at: string
}
```

---

### Shifts

**GET `/api/shifts`**
- **Auth**: `requirePermission('shifts.read')`
- **Response**: `ApiResponse<Shift[]>`

**Shift Shape**:
```typescript
{
  id: string
  branch_id: string
  user_id: string
  open_time: string  // ISO 8601
  close_time?: string | null
  status: 'open' | 'closed' | 'locked'
  opening_balance: number
  closing_balance?: number | null
}
```

---

### Reports

**GET `/api/reports/sales`**
- **Auth**: `requirePermission('reports.read')`
- **Query**: `date_from`, `date_to`, `branch_ids`, `category_ids`
- **Response**: `ApiResponse<SalesReportItem[]>`

**GET `/api/reports/inventory`**
- **Auth**: `requirePermission('reports.read')`
- **Response**: `ApiResponse<InventoryReportItem[]>`

**GET `/api/reports/dashboard`**
- **Auth**: `requirePermission('reports.read')`
- **Response**: `ApiResponse<DashboardMetrics>`

---

## Error Codes

```typescript
const ERROR_CODES = {
  UNAUTHORIZED: 'UNAUTHORIZED',               // 401
  FORBIDDEN: 'FORBIDDEN',                     // 403
  NOT_FOUND: 'NOT_FOUND',                     // 404
  VALIDATION_ERROR: 'VALIDATION_ERROR',       // 400
  BUSINESS_ERROR: 'BUSINESS_ERROR',           // 422
  INTERNAL_ERROR: 'INTERNAL_ERROR',           // 500
  DATABASE_ERROR: 'DATABASE_ERROR'            // 500
}
```

---

## Contract Guarantees

1. **Success → Data**: If `success: true`, `data` field is guaranteed non-null
2. **Dates**: All timestamps ISO 8601 strings
3. **IDs**: All UUIDs v4 (text format)
4. **Auth**: All routes except `/api/users/me` require permissions
5. **Pagination**: Meta includes `page`, `limit`, `total`, `pages`

---

**Audit Status**: ✅ Verified (Phase 12 Quality Lock)
