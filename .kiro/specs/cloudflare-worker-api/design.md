# Design Document - Cloudflare Worker API

## Overview

The Cloudflare Worker API is a lightweight, high-performance RESTful API built on Cloudflare Workers platform. It provides all backend functionality for the Soft Cream ERP system with direct D1 database access, ensuring fast and reliable operations.

## Architecture

### High-Level Architecture

```
Frontend (React/Next.js) 
    ↓ HTTPS
Worker API (Cloudflare Workers)
    ↓ D1 Binding
Database (Cloudflare D1)
```

### Project Structure

```
worker/
├── src/
│   ├── index.ts              # Main entry point
│   ├── router.ts             # Route definitions
│   ├── middleware/
│   │   ├── auth.ts           # Authentication middleware
│   │   ├── cors.ts           # CORS middleware
│   │   └── error.ts          # Error handling middleware
│   ├── routes/
│   │   ├── branches.ts       # Branch endpoints
│   │   ├── products.ts       # Product endpoints
│   │   ├── categories.ts     # Category endpoints
│   │   ├── inventory.ts      # Inventory endpoints
│   │   ├── sales.ts          # Sales endpoints
│   │   └── reports.ts        # Reports endpoints
│   ├── services/
│   │   ├── branches.ts       # Branch business logic
│   │   ├── products.ts       # Product business logic
│   │   ├── categories.ts     # Category business logic
│   │   ├── inventory.ts      # Inventory business logic
│   │   ├── sales.ts          # Sales business logic
│   │   └── reports.ts        # Reports business logic
│   ├── db/
│   │   ├── index.ts          # Database connection
│   │   └── schema.ts         # Drizzle schema (reused)
│   ├── types/
│   │   ├── api.ts            # API types
│   │   └── env.ts            # Environment types
│   └── utils/
│       ├── response.ts       # Response helpers
│       └── validation.ts     # Validation helpers
├── wrangler.toml             # Worker configuration
├── package.json
└── tsconfig.json
```

## Components and Interfaces

### 1. Router

**Purpose:** Route HTTP requests to appropriate handlers

**Interface:**
```typescript
interface Router {
  get(path: string, handler: RouteHandler): void
  post(path: string, handler: RouteHandler): void
  put(path: string, handler: RouteHandler): void
  delete(path: string, handler: RouteHandler): void
  handle(request: Request, env: Env): Promise<Response>
}

type RouteHandler = (
  request: Request,
  env: Env,
  params: Record<string, string>
) => Promise<Response>
```

### 2. Authentication Middleware

**Purpose:** Validate Clerk JWT tokens

**Interface:**
```typescript
interface AuthMiddleware {
  verify(request: Request, env: Env): Promise<AuthResult>
}

interface AuthResult {
  success: boolean
  userId?: string
  error?: string
}
```

### 3. CORS Middleware

**Purpose:** Handle cross-origin requests

**Interface:**
```typescript
interface CORSMiddleware {
  handle(request: Request): Response | null
  addHeaders(response: Response): Response
}
```

### 4. Service Layer

**Purpose:** Business logic separated from routes

**Interface:**
```typescript
interface BranchService {
  list(): Promise<Branch[]>
  get(id: string): Promise<Branch | null>
  create(data: CreateBranchInput): Promise<Branch>
  update(id: string, data: UpdateBranchInput): Promise<Branch>
  delete(id: string): Promise<void>
}

// Similar interfaces for other services
```

### 5. Database Layer

**Purpose:** Type-safe database access

**Interface:**
```typescript
interface Database {
  branches: DrizzleTable<Branch>
  products: DrizzleTable<Product>
  categories: DrizzleTable<Category>
  // ... other tables
}
```

## Data Models

### API Response Format

```typescript
interface APIResponse<T> {
  success: boolean
  data?: T
  error?: {
    code: string
    message: string
    details?: any
  }
  meta?: {
    page?: number
    limit?: number
    total?: number
  }
}
```

### Error Response

```typescript
interface ErrorResponse {
  success: false
  error: {
    code: string
    message: string
    details?: any
  }
}
```

## API Endpoints

### Branches

- `GET /api/branches` - List all branches
- `GET /api/branches/:id` - Get branch by ID
- `POST /api/branches` - Create branch
- `PUT /api/branches/:id` - Update branch
- `DELETE /api/branches/:id` - Delete branch

### Products

- `GET /api/products` - List products (with pagination)
- `GET /api/products/:id` - Get product by ID
- `POST /api/products` - Create product
- `PUT /api/products/:id` - Update product
- `DELETE /api/products/:id` - Delete product

### Categories

- `GET /api/categories` - List categories
- `GET /api/categories/:id` - Get category by ID
- `POST /api/categories` - Create category
- `PUT /api/categories/:id` - Update category
- `DELETE /api/categories/:id` - Delete category

### Inventory

- `GET /api/inventory` - List inventory
- `GET /api/inventory/:id` - Get inventory item
- `POST /api/inventory/adjust` - Adjust stock
- `GET /api/inventory/movements` - Get movements

### Sales

- `GET /api/sales` - List sales
- `GET /api/sales/:id` - Get sale details
- `POST /api/sales` - Create sale

### Reports

- `GET /api/reports/sales` - Sales report
- `GET /api/reports/inventory` - Inventory report
- `GET /api/reports/dashboard` - Dashboard metrics

## Error Handling

### Error Codes

- `AUTH_REQUIRED` - Authentication required
- `AUTH_INVALID` - Invalid authentication token
- `NOT_FOUND` - Resource not found
- `VALIDATION_ERROR` - Input validation failed
- `DATABASE_ERROR` - Database operation failed
- `INTERNAL_ERROR` - Internal server error

### Error Response Format

```typescript
{
  success: false,
  error: {
    code: "VALIDATION_ERROR",
    message: "Invalid input data",
    details: {
      field: "name",
      issue: "Name is required"
    }
  }
}
```

## Testing Strategy

### Unit Tests
- Test service layer functions
- Test validation logic
- Test response formatting

### Integration Tests
- Test API endpoints
- Test database operations
- Test authentication flow

### Property-Based Tests
Not applicable for this API layer (already tested in main application)

## Deployment

### Development
```bash
wrangler dev
```

### Production
```bash
wrangler publish
```

### Environment Variables
- `CLERK_SECRET_KEY` - Clerk authentication secret
- `ALLOWED_ORIGINS` - Comma-separated list of allowed origins
- `DATABASE_ID` - D1 database ID (configured in wrangler.toml)

## Performance Considerations

1. **Database Indexes:** Ensure indexes on frequently queried columns
2. **Pagination:** Implement cursor-based pagination for large datasets
3. **Caching:** Use Cloudflare Cache API for frequently accessed data
4. **Connection Pooling:** D1 handles this automatically
5. **Query Optimization:** Use Drizzle's query builder efficiently

## Security Considerations

1. **Authentication:** All protected endpoints require valid JWT
2. **Input Validation:** Validate all inputs before database operations
3. **SQL Injection:** Drizzle ORM prevents SQL injection
4. **Rate Limiting:** Implement rate limiting for public endpoints
5. **CORS:** Restrict origins to known frontends

## Migration from Next.js

### Reusable Code
- Database schema (db/schema.ts)
- Validation schemas (lib/validation/schemas.ts)
- Business logic from lib/actions/*

### New Code
- Worker entry point
- Router implementation
- Middleware layer
- API response formatting

### Frontend Changes
- Replace Server Actions with API calls
- Use fetch/axios for HTTP requests
- Handle loading states
- Handle error responses


## Advanced Features

### Workflow & Approval System

**Status Flow:**
```
draft → submitted → approved
              ↓
           rejected
```

**Implementation:**
```typescript
interface WorkflowStatus {
  status: 'draft' | 'submitted' | 'approved' | 'rejected'
  approved_by?: string
  approved_at?: Date
  rejected_by?: string
  rejected_at?: Date
  rejection_reason?: string
}

// Middleware to prevent modification of approved records
function preventApprovedModification(record: any) {
  if (record.status === 'approved') {
    throw new Error('Cannot modify approved records')
  }
}
```

### Shift Management

**Endpoints:**
- `POST /api/shifts/open` - Open new shift
- `POST /api/shifts/:id/close` - Close shift
- `GET /api/shifts/:id/summary` - Get shift summary
- `POST /api/shifts/:id/lock` - Lock shift after approval

**Shift Summary Includes:**
- Total sales
- Total expenses
- Inventory movements
- Attendance records
- Cash flow

### Expenses & Loadings

**Endpoints:**
- `GET /api/expenses` - List expenses
- `POST /api/expenses` - Create expense
- `PUT /api/expenses/:id` - Update expense
- `DELETE /api/expenses/:id` - Delete expense

**Expense Categories:**
- Utilities
- Supplies
- Maintenance
- Salaries
- Other

### Attendance Integration

**Endpoints:**
- `POST /api/attendance/check-in` - Record check-in
- `POST /api/attendance/check-out` - Record check-out
- `GET /api/attendance` - List attendance records
- `GET /api/attendance/reports` - Generate reports

**Validation:**
- No duplicate check-ins
- Check-out must follow check-in
- Timestamps must be valid

### Payroll & Points System

**Endpoints:**
- `GET /api/payroll/calculate` - Calculate payroll
- `POST /api/payroll/run` - Generate payroll run
- `GET /api/payroll/runs` - List payroll runs
- `POST /api/payroll/:id/lock` - Lock payroll

**Calculation Logic:**
```typescript
interface PayrollCalculation {
  employee_id: string
  base_salary: number
  attendance_hours: number
  hourly_rate: number
  points_earned: number
  bonus: number
  total: number
}
```

### Audit & Compliance

**Audit Log Structure:**
```typescript
interface AuditLog {
  id: string
  user_id: string
  action: 'create' | 'update' | 'delete'
  entity_type: string
  entity_id: string
  changes: Record<string, any>
  timestamp: Date
  ip_address?: string
}
```

**Endpoints:**
- `GET /api/audit/logs` - List audit logs (admin only)
- `GET /api/audit/logs/:entity_type/:entity_id` - Get entity history

**Immutability:**
- Audit logs stored in append-only table
- No delete or update operations allowed
- Indexed for fast querying

### Role-Based Access Control

**Roles:**
```typescript
enum UserRole {
  ADMIN = 'admin',
  FINANCE = 'finance',
  BRANCH_MANAGER = 'branch_manager',
  HR = 'hr',
  VIEWER = 'viewer'
}

interface RolePermissions {
  [UserRole.ADMIN]: '*'
  [UserRole.FINANCE]: ['read:*', 'approve:financial']
  [UserRole.BRANCH_MANAGER]: ['read:*', 'write:branch', 'manage:shifts']
  [UserRole.HR]: ['read:*', 'write:attendance', 'write:payroll']
  [UserRole.VIEWER]: ['read:*']
}
```

**Permission Middleware:**
```typescript
function requirePermission(permission: string) {
  return async (request: Request, env: Env) => {
    const user = await getAuthenticatedUser(request, env)
    if (!hasPermission(user.role, permission)) {
      return new Response('Forbidden', { status: 403 })
    }
  }
}
```

## Updated API Endpoints

### Shifts
- `POST /api/shifts/open` - Open shift
- `POST /api/shifts/:id/close` - Close shift
- `GET /api/shifts/:id/summary` - Get summary
- `POST /api/shifts/:id/lock` - Lock shift

### Expenses
- `GET /api/expenses` - List expenses
- `POST /api/expenses` - Create expense
- `PUT /api/expenses/:id` - Update expense
- `DELETE /api/expenses/:id` - Delete expense

### Attendance
- `POST /api/attendance/check-in` - Check in
- `POST /api/attendance/check-out` - Check out
- `GET /api/attendance` - List records
- `GET /api/attendance/reports` - Reports

### Payroll
- `GET /api/payroll/calculate` - Calculate
- `POST /api/payroll/run` - Generate run
- `GET /api/payroll/runs` - List runs
- `POST /api/payroll/:id/lock` - Lock payroll

### Audit
- `GET /api/audit/logs` - List logs (admin)
- `GET /api/audit/logs/:entity_type/:entity_id` - Entity history

### Approval Workflows
- `POST /api/:entity/:id/submit` - Submit for approval
- `POST /api/:entity/:id/approve` - Approve
- `POST /api/:entity/:id/reject` - Reject

## Security Enhancements

### Permission Checks
Every endpoint checks user role and permissions before executing.

### Audit Trail
All modifications logged automatically via middleware.

### Immutable Records
Approved records cannot be modified, only viewed.

### Data Isolation
Branch managers can only access their branch data.
