# Design Document

## Overview

The Inventory ERP System is a comprehensive web-based application designed to manage restaurant branch operations with a focus on inventory management, sales tracking, cash handling, and employee management. The system follows a "Google Sheets simplicity with Database power" philosophy, providing familiar spreadsheet-like interfaces backed by robust database architecture.

The system is built on Cloudflare's edge infrastructure using Next.js 14 with App Router, TypeScript, Cloudflare D1 (SQLite at edge), Clerk authentication, and Tailwind CSS with Shadcn/ui components. The architecture emphasizes the Single Source of Truth principle for inventory data, immutable audit trails, and approval-based workflows.

## Architecture

### High-Level Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                        Client Layer                          │
│  Next.js 14 App Router + React + TypeScript + Tailwind      │
│  Shadcn/ui + Tanstack Table + React Hook Form + Zustand     │
└─────────────────────────────────────────────────────────────┘
                              │
                              ↓
┌─────────────────────────────────────────────────────────────┐
│                     Authentication Layer                     │
│                    Clerk (User Management)                   │
└─────────────────────────────────────────────────────────────┘
                              │
                              ↓
┌─────────────────────────────────────────────────────────────┐
│                      Application Layer                       │
│        Next.js API Routes + Server Actions                   │
│        Business Logic + Validation (Zod)                     │
└─────────────────────────────────────────────────────────────┘
                              │
                              ↓
┌─────────────────────────────────────────────────────────────┐
│                        Data Layer                            │
│              Cloudflare D1 (SQLite at Edge)                  │
│              Drizzle ORM + Migrations                        │
└─────────────────────────────────────────────────────────────┘
                              │
                              ↓
┌─────────────────────────────────────────────────────────────┐
│                      Storage Layer                           │
│              Cloudflare R2 (File Storage)                    │
└─────────────────────────────────────────────────────────────┘
```

### Technology Stack

**Frontend:**

- Framework: Next.js 14 (App Router)
- Language: TypeScript (strict mode)
- Styling: Tailwind CSS
- UI Components: Shadcn/ui
- Data Tables: Tanstack Table (virtual scrolling)
- Forms: React Hook Form + Zod validation
- State Management: Zustand
- Charts: Recharts
- Icons: Lucide React
- Date Handling: date-fns

**Backend & Infrastructure:**

- Database: Cloudflare D1 (SQLite at edge)
- API: Next.js API Routes + Server Actions
- Authentication: Clerk
- File Storage: Cloudflare R2
- Deployment: Cloudflare Pages
- Edge Runtime: Cloudflare Workers
- ORM: Drizzle ORM

**Developer Tools:**

- Package Manager: pnpm
- Linting: ESLint + Prettier
- Type Checking: TypeScript strict
- Testing: Vitest + Playwright

### Architectural Principles

1. **Single Source of Truth**: All inventory balances are calculated from inventory_movements table. No computed values stored as editable fields.

2. **Immutable Audit Trail**: All changes are recorded in audit_logs. Historical snapshots are immutable once approved.

3. **Approval-Based Workflows**: Documents follow Draft → Review → Approve → Post → Lock lifecycle.

4. **Edge-First Performance**: Leverage Cloudflare's edge network for low-latency data access.

5. **Type Safety**: Strict TypeScript throughout with Zod validation at boundaries.

6. **Progressive Enhancement**: Core functionality works without JavaScript, enhanced with client-side interactivity.

## Components and Interfaces

### Core Modules

#### 1. Authentication Module

**Components:**

- `LoginPage`: Clerk-powered login interface
- `RegisterPage`: User registration with role assignment
- `AuthMiddleware`: Route protection and role-based access control
- `UserSync`: Webhook handler for syncing Clerk users to database

**Interfaces:**

```typescript
interface User {
  id: string
  clerk_id: string
  email: string
  full_name: string
  role: 'Admin' | 'Manager' | 'Cashier' | 'Staff'
  branch_id: string
  active: boolean
  created_at: Date
  updated_at: Date
}

interface AuthContext {
  user: User | null
  isAuthenticated: boolean
  hasPermission: (permission: string) => boolean
  canAccessBranch: (branch_id: string) => boolean
}
```

#### 2. Branch Management Module

**Components:**

- `BranchList`: Display all branches with status
- `BranchForm`: Create/edit branch information
- `BranchSelector`: Dropdown for selecting active branch

**Interfaces:**

```typescript
interface Branch {
  id: string
  code: string
  name: string
  status: 'active' | 'inactive'
  created_at: Date
  updated_at: Date
}
```

#### 3. Product Management Module

**Components:**

- `ProductList`: Searchable product catalog
- `ProductForm`: Create/edit product with validation
- `ProductImport`: Bulk import from CSV/Excel
- `CategoryManager`: Manage product categories

**Interfaces:**

```typescript
interface Product {
  id: string
  code: string
  name: string
  category_id: string
  product_type: 'physical' | 'service' | 'composite'
  unit: string
  cost_price: number
  selling_price: number
  reorder_point: number
  tracking_method: 'perpetual' | 'periodic'
  active: boolean
  created_at: Date
  updated_at: Date
}

interface Category {
  id: string
  name: string
  parent_id: string | null
  active: boolean
}
```

#### 4. Inventory Movement Module

**Components:**

- `InventoryGrid`: Real-time inventory view with virtual scrolling
- `MovementHistory`: Audit trail of all movements
- `StockAdjustment`: Manual adjustment interface
- `LowStockAlerts`: Notifications for products below reorder point

**Interfaces:**

```typescript
interface InventoryMovement {
  id: string
  product_id: string
  branch_id: string
  movement_type:
    | 'purchase'
    | 'sale'
    | 'transfer_in'
    | 'transfer_out'
    | 'return'
    | 'waste'
    | 'adjustment'
    | 'opening_balance'
  quantity: number // positive for increase, negative for decrease
  reference_type: string | null
  reference_id: string | null
  created_by: string
  notes: string | null
  created_at: Date
}

interface CurrentInventoryBalance {
  product_id: string
  branch_id: string
  current_balance: number // computed from SUM(inventory_movements.quantity)
  last_movement_at: Date
}
```

#### 5. Daily Inventory Snapshot Module

**Components:**

- `DailyInventoryGrid`: Spreadsheet-like interface for physical counts
- `VarianceReport`: Visual variance analysis with charts
- `SnapshotApproval`: Manager approval interface
- `SnapshotHistory`: Historical snapshots view

**Interfaces:**

```typescript
interface DailyInventorySnapshot {
  id: string
  snapshot_date: Date
  product_id: string
  branch_id: string
  morning_count: number
  shift_handover: number // auto-calculated
  evening_count: number
  sales_reported: number // auto-calculated
  expected_closing: number // auto-calculated
  variance: number // auto-calculated: evening_count - expected_closing
  variance_percentage: number // auto-calculated
  notes: string | null // mandatory if abs(variance) > 2
  status: 'draft' | 'approved' | 'locked'
  created_by: string
  approved_by: string | null
  approved_at: Date | null
  created_at: Date
  updated_at: Date
}
```

#### 6. Document Management Module

**Components:**

- `DocumentWizard`: Multi-step form for creating documents
- `DocumentList`: Filterable list of all documents
- `DocumentApproval`: Approval workflow interface
- `DocumentPreview`: Read-only document view with print option

**Interfaces:**

```typescript
interface Document {
  id: string
  document_type: 'transfer' | 'return' | 'waste'
  document_number: string // auto-generated sequential
  document_date: Date
  branch_id: string // source branch
  destination_branch_id: string | null // for transfers
  status: 'draft' | 'pending' | 'approved' | 'posted' | 'locked'
  total_amount: number
  notes: string | null
  created_by: string
  approved_by: string | null
  approved_at: Date | null
  posted_at: Date | null
  created_at: Date
  updated_at: Date
}

interface DocumentItem {
  id: string
  document_id: string
  product_id: string
  quantity: number
  unit_price: number
  total_price: number // auto-calculated: quantity * unit_price
  notes: string | null
}
```

#### 7. Sales and POS Module

**Components:**

- `POSInterface`: Touch-optimized point of sale
- `SalesGrid`: Daily sales entry grid
- `SalesReport`: Sales analytics and charts
- `CustomerLookup`: Quick customer search

**Interfaces:**

```typescript
interface Sale {
  id: string
  sale_number: string // auto-generated sequential
  sale_date: Date
  branch_id: string
  cashier_id: string
  shift_id: string
  customer_name: string | null
  payment_method: 'cash' | 'card' | 'mixed'
  cash_amount: number
  card_amount: number
  total_amount: number // auto-calculated from items
  notes: string | null
  created_at: Date
}

interface SaleItem {
  id: string
  sale_id: string
  product_id: string
  quantity: number
  unit_price: number
  total_price: number // auto-calculated: quantity * unit_price
}
```

#### 8. Cash Shift Management Module

**Components:**

- `ShiftOpening`: Open new shift with opening balance
- `ShiftClosure`: Close shift with reconciliation
- `ShiftExpenses`: Record shift expenses
- `ShiftReport`: Detailed shift summary

**Interfaces:**

```typescript
interface CashShift {
  id: string
  shift_date: Date
  branch_id: string
  cashier_id: string
  opening_balance: number
  closing_balance: number | null
  expected_closing: number // auto-calculated
  variance: number // auto-calculated: closing_balance - expected_closing
  total_sales: number // auto-calculated from sales
  total_expenses: number // auto-calculated from expenses
  status: 'open' | 'closed' | 'reconciled'
  notes: string | null // mandatory if abs(variance) > 10
  opened_at: Date
  closed_at: Date | null
}

interface ShiftExpense {
  id: string
  shift_id: string
  amount: number
  category: string
  notes: string
  created_at: Date
}
```

#### 9. Employee Attendance Module

**Components:**

- `AttendanceCalendar`: Calendar view of attendance
- `CheckInOut`: Employee check-in/out interface
- `AttendanceReport`: Attendance analytics
- `ManualAdjustment`: Manager override for attendance

**Interfaces:**

```typescript
interface Attendance {
  id: string
  user_id: string
  branch_id: string
  attendance_date: Date
  check_in_time: Date
  check_out_time: Date | null
  work_hours: number | null // auto-calculated
  status: 'present' | 'absent' | 'late' | 'half_day'
  notes: string | null
  created_by: string
  created_at: Date
  updated_at: Date
}
```

#### 10. Task Management Module

**Components:**

- `TaskKanban`: Kanban board for task management
- `TaskForm`: Create/edit task
- `TaskList`: Filterable task list
- `TaskNotifications`: Task assignment notifications

**Interfaces:**

```typescript
interface Task {
  id: string
  title: string
  description: string
  assigned_to: string
  branch_id: string
  due_date: Date
  priority: 'low' | 'medium' | 'high'
  status: 'pending' | 'in_progress' | 'completed' | 'cancelled'
  completed_at: Date | null
  notes: string | null
  created_by: string
  created_at: Date
  updated_at: Date
}
```

#### 11. Notifications Module

**Components:**

- `NotificationCenter`: Centralized notification dropdown
- `NotificationBadge`: Unread count indicator
- `NotificationSettings`: User notification preferences

**Interfaces:**

```typescript
interface Notification {
  id: string
  user_id: string
  notification_type:
    | 'approval_required'
    | 'variance_alert'
    | 'low_stock'
    | 'task_assigned'
    | 'shift_variance'
  title: string
  message: string
  related_entity_type: string | null
  related_entity_id: string | null
  is_read: boolean
  read_at: Date | null
  created_at: Date
}
```

#### 12. Audit Trail Module

**Components:**

- `AuditLogViewer`: Searchable audit log interface
- `AuditTimeline`: Visual timeline of changes
- `AuditExport`: Export audit logs to CSV

**Interfaces:**

```typescript
interface AuditLog {
  id: string
  user_id: string
  action: 'create' | 'update' | 'delete' | 'approve' | 'post'
  entity_type: string
  entity_id: string
  changes: {
    old_value: any
    new_value: any
  }
  ip_address: string
  created_at: Date
}
```

#### 13. Reporting Module

**Components:**

- `ReportDashboard`: Main reporting interface with filters
- `InventoryReport`: Stock levels and movements
- `SalesReport`: Revenue and sales analytics
- `VarianceReport`: Inventory discrepancies
- `CashFlowReport`: Cash movements and reconciliation
- `ReportExport`: Export to CSV/PDF

**Interfaces:**

```typescript
interface ReportFilter {
  date_from: Date
  date_to: Date
  branch_ids: string[]
  category_ids: string[]
  product_ids: string[]
}

interface KPI {
  label: string
  value: number
  trend: 'up' | 'down' | 'neutral'
  trend_percentage: number
  format: 'currency' | 'number' | 'percentage'
}
```

### Shared UI Components

#### Grid Components

**DataGrid:**

```typescript
interface DataGridProps<T> {
  data: T[]
  columns: ColumnDef<T>[]
  onRowEdit?: (row: T) => void
  onRowDelete?: (row: T) => void
  virtualScrolling?: boolean
  frozenColumns?: number
  editable?: boolean
  loading?: boolean
}
```

**EditableCell:**

```typescript
interface EditableCellProps {
  value: any
  type: 'text' | 'number' | 'date' | 'select'
  readonly?: boolean
  autoCalculated?: boolean
  validation?: ZodSchema
  onChange?: (value: any) => void
  error?: string
}
```

#### Form Components

**FormWizard:**

```typescript
interface FormWizardProps {
  steps: WizardStep[]
  onComplete: (data: any) => void
  onCancel: () => void
}

interface WizardStep {
  title: string
  description: string
  component: React.ComponentType<any>
  validation: ZodSchema
}
```

#### Layout Components

**DashboardLayout:**

```typescript
interface DashboardLayoutProps {
  children: React.ReactNode
  sidebar: React.ReactNode
  header: React.ReactNode
}
```

**Sidebar:**

```typescript
interface SidebarProps {
  items: SidebarItem[]
  collapsed?: boolean
  onToggle?: () => void
}

interface SidebarItem {
  label: string
  icon: LucideIcon
  href: string
  badge?: number
  children?: SidebarItem[]
}
```

## Data Models

### Database Schema

The database uses Cloudflare D1 (SQLite) with Drizzle ORM. All tables follow these conventions:

- Primary keys are UUIDs
- Timestamps use integer type with mode 'timestamp'
- Soft deletes use deleted_at column
- Foreign keys enforce referential integrity

#### Core Tables

**branches**

```sql
CREATE TABLE branches (
  id TEXT PRIMARY KEY,
  code TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'active',
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);
```

**users**

```sql
CREATE TABLE users (
  id TEXT PRIMARY KEY,
  clerk_id TEXT NOT NULL UNIQUE,
  email TEXT NOT NULL UNIQUE,
  full_name TEXT NOT NULL,
  role TEXT NOT NULL,
  branch_id TEXT REFERENCES branches(id),
  active INTEGER NOT NULL DEFAULT 1,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);
```

**categories**

```sql
CREATE TABLE categories (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  parent_id TEXT REFERENCES categories(id),
  active INTEGER NOT NULL DEFAULT 1,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);
```

**products**

```sql
CREATE TABLE products (
  id TEXT PRIMARY KEY,
  code TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  category_id TEXT REFERENCES categories(id),
  product_type TEXT NOT NULL DEFAULT 'physical',
  unit TEXT NOT NULL,
  cost_price REAL NOT NULL DEFAULT 0,
  selling_price REAL NOT NULL DEFAULT 0,
  reorder_point REAL DEFAULT 0,
  tracking_method TEXT NOT NULL DEFAULT 'perpetual',
  active INTEGER NOT NULL DEFAULT 1,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);
```

**inventory_movements** (Single Source of Truth)

```sql
CREATE TABLE inventory_movements (
  id TEXT PRIMARY KEY,
  product_id TEXT NOT NULL REFERENCES products(id),
  branch_id TEXT NOT NULL REFERENCES branches(id),
  movement_type TEXT NOT NULL,
  quantity REAL NOT NULL,
  reference_type TEXT,
  reference_id TEXT,
  created_by TEXT NOT NULL REFERENCES users(id),
  notes TEXT,
  created_at INTEGER NOT NULL
);

CREATE INDEX idx_inventory_movements_product_branch
  ON inventory_movements(product_id, branch_id);
CREATE INDEX idx_inventory_movements_created_at
  ON inventory_movements(created_at);
```

**inventory_daily_snapshots** (Immutable Physical Counts)

```sql
CREATE TABLE inventory_daily_snapshots (
  id TEXT PRIMARY KEY,
  snapshot_date INTEGER NOT NULL,
  product_id TEXT NOT NULL REFERENCES products(id),
  branch_id TEXT NOT NULL REFERENCES branches(id),
  morning_count REAL NOT NULL,
  shift_handover REAL NOT NULL,
  evening_count REAL NOT NULL,
  sales_reported REAL NOT NULL,
  expected_closing REAL NOT NULL,
  variance REAL NOT NULL,
  variance_percentage REAL NOT NULL,
  notes TEXT,
  status TEXT NOT NULL DEFAULT 'draft',
  created_by TEXT NOT NULL REFERENCES users(id),
  approved_by TEXT REFERENCES users(id),
  approved_at INTEGER,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL,
  UNIQUE(snapshot_date, product_id, branch_id)
);
```

**documents**

```sql
CREATE TABLE documents (
  id TEXT PRIMARY KEY,
  document_type TEXT NOT NULL,
  document_number TEXT NOT NULL UNIQUE,
  document_date INTEGER NOT NULL,
  branch_id TEXT NOT NULL REFERENCES branches(id),
  destination_branch_id TEXT REFERENCES branches(id),
  status TEXT NOT NULL DEFAULT 'draft',
  total_amount REAL NOT NULL DEFAULT 0,
  notes TEXT,
  created_by TEXT NOT NULL REFERENCES users(id),
  approved_by TEXT REFERENCES users(id),
  approved_at INTEGER,
  posted_at INTEGER,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);
```

**document_items**

```sql
CREATE TABLE document_items (
  id TEXT PRIMARY KEY,
  document_id TEXT NOT NULL REFERENCES documents(id),
  product_id TEXT NOT NULL REFERENCES products(id),
  quantity REAL NOT NULL,
  unit_price REAL NOT NULL,
  total_price REAL NOT NULL,
  notes TEXT,
  created_at INTEGER NOT NULL
);
```

**sales**

```sql
CREATE TABLE sales (
  id TEXT PRIMARY KEY,
  sale_number TEXT NOT NULL UNIQUE,
  sale_date INTEGER NOT NULL,
  branch_id TEXT NOT NULL REFERENCES branches(id),
  cashier_id TEXT NOT NULL REFERENCES users(id),
  shift_id TEXT NOT NULL REFERENCES cash_shifts(id),
  customer_name TEXT,
  payment_method TEXT NOT NULL,
  cash_amount REAL NOT NULL DEFAULT 0,
  card_amount REAL NOT NULL DEFAULT 0,
  total_amount REAL NOT NULL,
  notes TEXT,
  created_at INTEGER NOT NULL
);
```

**sale_items**

```sql
CREATE TABLE sale_items (
  id TEXT PRIMARY KEY,
  sale_id TEXT NOT NULL REFERENCES sales(id),
  product_id TEXT NOT NULL REFERENCES products(id),
  quantity REAL NOT NULL,
  unit_price REAL NOT NULL,
  total_price REAL NOT NULL,
  created_at INTEGER NOT NULL
);
```

**cash_shifts**

```sql
CREATE TABLE cash_shifts (
  id TEXT PRIMARY KEY,
  shift_date INTEGER NOT NULL,
  branch_id TEXT NOT NULL REFERENCES branches(id),
  cashier_id TEXT NOT NULL REFERENCES users(id),
  opening_balance REAL NOT NULL,
  closing_balance REAL,
  expected_closing REAL,
  variance REAL,
  total_sales REAL,
  total_expenses REAL,
  status TEXT NOT NULL DEFAULT 'open',
  notes TEXT,
  opened_at INTEGER NOT NULL,
  closed_at INTEGER
);
```

**shift_expenses**

```sql
CREATE TABLE shift_expenses (
  id TEXT PRIMARY KEY,
  shift_id TEXT NOT NULL REFERENCES cash_shifts(id),
  amount REAL NOT NULL,
  category TEXT NOT NULL,
  notes TEXT NOT NULL,
  created_at INTEGER NOT NULL
);
```

**attendance**

```sql
CREATE TABLE attendance (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id),
  branch_id TEXT NOT NULL REFERENCES branches(id),
  attendance_date INTEGER NOT NULL,
  check_in_time INTEGER NOT NULL,
  check_out_time INTEGER,
  work_hours REAL,
  status TEXT NOT NULL,
  notes TEXT,
  created_by TEXT NOT NULL REFERENCES users(id),
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL,
  UNIQUE(user_id, attendance_date)
);
```

**tasks**

```sql
CREATE TABLE tasks (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  description TEXT NOT NULL,
  assigned_to TEXT NOT NULL REFERENCES users(id),
  branch_id TEXT NOT NULL REFERENCES branches(id),
  due_date INTEGER NOT NULL,
  priority TEXT NOT NULL DEFAULT 'medium',
  status TEXT NOT NULL DEFAULT 'pending',
  completed_at INTEGER,
  notes TEXT,
  created_by TEXT NOT NULL REFERENCES users(id),
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);
```

**notifications**

```sql
CREATE TABLE notifications (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id),
  notification_type TEXT NOT NULL,
  title TEXT NOT NULL,
  message TEXT NOT NULL,
  related_entity_type TEXT,
  related_entity_id TEXT,
  is_read INTEGER NOT NULL DEFAULT 0,
  read_at INTEGER,
  created_at INTEGER NOT NULL
);

CREATE INDEX idx_notifications_user_read
  ON notifications(user_id, is_read);
```

**audit_logs**

```sql
CREATE TABLE audit_logs (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id),
  action TEXT NOT NULL,
  entity_type TEXT NOT NULL,
  entity_id TEXT NOT NULL,
  changes TEXT NOT NULL, -- JSON
  ip_address TEXT NOT NULL,
  created_at INTEGER NOT NULL
);

CREATE INDEX idx_audit_logs_entity
  ON audit_logs(entity_type, entity_id);
CREATE INDEX idx_audit_logs_user
  ON audit_logs(user_id);
```

**system_settings**

```sql
CREATE TABLE system_settings (
  id TEXT PRIMARY KEY,
  setting_key TEXT NOT NULL UNIQUE,
  setting_value TEXT NOT NULL,
  setting_type TEXT NOT NULL,
  updated_by TEXT REFERENCES users(id),
  updated_at INTEGER NOT NULL
);
```

### Database Views

**current_inventory_balances** (Computed View)

```sql
CREATE VIEW current_inventory_balances AS
SELECT
  product_id,
  branch_id,
  SUM(quantity) as current_balance,
  MAX(created_at) as last_movement_at
FROM inventory_movements
GROUP BY product_id, branch_id;
```

### Business Logic Calculations

**Inventory Balance Calculation:**

```typescript
async function getCurrentInventoryBalance(
  product_id: string,
  branch_id: string
): Promise<number> {
  const result = await db
    .select({ total: sum(inventoryMovements.quantity) })
    .from(inventoryMovements)
    .where(
      and(
        eq(inventoryMovements.product_id, product_id),
        eq(inventoryMovements.branch_id, branch_id)
      )
    )

  return result[0]?.total ?? 0
}
```

**Daily Snapshot Calculations:**

```typescript
function calculateDailySnapshot(data: {
  morning_count: number
  evening_count: number
  sales_reported: number
  shift_handover: number
}): {
  expected_closing: number
  variance: number
  variance_percentage: number
} {
  // Expected closing = morning + handover - sales
  const expected_closing =
    data.morning_count + data.shift_handover - data.sales_reported

  // Variance = actual - expected
  const variance = data.evening_count - expected_closing

  // Variance percentage
  const variance_percentage =
    expected_closing !== 0 ? (variance / expected_closing) * 100 : 0

  return {
    expected_closing,
    variance,
    variance_percentage,
  }
}
```

**Cash Shift Calculations:**

```typescript
function calculateShiftClosure(data: {
  opening_balance: number
  total_sales: number
  total_expenses: number
  closing_balance: number
}): {
  expected_closing: number
  variance: number
} {
  // Expected = opening + sales - expenses
  const expected_closing =
    data.opening_balance + data.total_sales - data.total_expenses

  // Variance = actual - expected
  const variance = data.closing_balance - expected_closing

  return {
    expected_closing,
    variance,
  }
}
```

## Correctness Properties

_A property is a characteristic or behavior that should hold true across all valid executions of a system—essentially, a formal statement about what the system should do. Properties serve as the bridge between human-readable specifications and machine-verifiable correctness guarantees._

### Property 1: User Registration Synchronization

_For any_ user registration in Clerk, the user data should be synchronized to the local database with matching clerk_id, email, and full_name.
**Validates: Requirements 1.2**

### Property 2: Role Validation

_For any_ user creation or update, the role must be one of: Admin, Manager, Cashier, or Staff. Any other role value should be rejected.
**Validates: Requirements 1.3**

### Property 3: Unauthenticated Access Redirect

_For any_ attempt to access a protected route without authentication, the system should redirect to the login page.
**Validates: Requirements 1.6**

### Property 4: Role-Based Access Control

_For any_ user with a specific role, they should only be able to access features permitted for that role, and should be denied access to restricted features.
**Validates: Requirements 1.7, 1.8, 1.9, 1.10**

### Property 5: Branch Code Uniqueness

_For any_ two branches in the system, their branch codes must be unique. Attempting to create a branch with an existing code should be rejected.
**Validates: Requirements 2.2**

### Property 6: Branch Status Validation

_For any_ branch creation or update, the status must be either 'active' or 'inactive'. Any other status value should be rejected.
**Validates: Requirements 2.3**

### Property 7: Branch Default Status

_For any_ branch creation without explicit status, the status should be automatically set to 'active'.
**Validates: Requirements 2.4**

### Property 8: Branch Deletion Protection

_For any_ branch that has associated data (users, products, inventory movements, etc.), deletion should be prevented with an appropriate error message.
**Validates: Requirements 2.6**

### Property 9: Product Code Uniqueness

_For any_ two products in the system, their product codes must be unique. Attempting to create a product with an existing code should be rejected.
**Validates: Requirements 3.2**

### Property 10: Product Type Validation

_For any_ product creation or update, the product_type must be one of: physical, service, or composite. Any other type value should be rejected.
**Validates: Requirements 3.3**

### Property 11: Product Tracking Method Validation

_For any_ product creation or update, the tracking_method must be either 'perpetual' or 'periodic'. Any other value should be rejected.
**Validates: Requirements 3.4**

### Property 12: Product Default Active Status

_For any_ product creation without explicit active status, the active field should be automatically set to true.
**Validates: Requirements 3.5**

### Property 13: Product Price Change Audit

_For any_ product price update (cost_price or selling_price), an audit log entry should be created recording the old and new values with timestamp.
**Validates: Requirements 3.8**

### Property 14: Product Deletion Protection

_For any_ product that has inventory movements, deletion should be prevented with an appropriate error message.
**Validates: Requirements 3.9**

### Property 15: Inventory Movement Recording

_For any_ inventory change operation (purchase, sale, transfer, etc.), a corresponding inventory movement record should be created.
**Validates: Requirements 4.1**

### Property 16: Inventory Movement Required Fields

_For any_ inventory movement creation, the fields product_id, branch_id, movement_type, quantity, and created_by must be provided. Missing any required field should result in rejection.
**Validates: Requirements 4.2**

### Property 17: Movement Type Validation

_For any_ inventory movement creation, the movement_type must be one of: purchase, sale, transfer_in, transfer_out, return, waste, adjustment, or opening_balance. Any other type should be rejected.
**Validates: Requirements 4.3**

### Property 18: Movement Quantity Sign Convention

_For any_ inventory movement, increases (purchase, transfer_in, return) should have positive quantity, and decreases (sale, transfer_out, waste) should have negative quantity.
**Validates: Requirements 4.4**

### Property 19: Inventory Balance Calculation (Single Source of Truth)

_For any_ product and branch combination, the current inventory balance should equal the sum of all inventory movement quantities for that product and branch. This balance should never be stored as an editable field.
**Validates: Requirements 4.5, 4.6**

### Property 20: Movement Traceability

_For any_ inventory movement, the reference_type, reference_id, and created_by fields should be populated to maintain complete traceability.
**Validates: Requirements 4.7, 4.8**

### Property 21: Posted Movement Immutability

_For any_ inventory movement that has been posted, deletion should be prevented. Only draft movements can be deleted.
**Validates: Requirements 4.10**

### Property 22: Movement Timestamp Recording

_For any_ inventory movement creation, the created_at timestamp should be automatically populated with the current time.
**Validates: Requirements 4.11**

### Property 23: Snapshot Immutability After Approval

_For any_ daily inventory snapshot that has been approved or locked, modifications to count values (morning_count, evening_count) should be prevented.
**Validates: Requirements 5.1, 5.7, 5.8**

### Property 24: Snapshot Required Fields

_For any_ daily snapshot creation, the fields snapshot_date, product_id, branch_id, morning_count, and evening_count must be provided. Missing any required field should result in rejection.
**Validates: Requirements 5.2**

### Property 25: Snapshot Variance Calculation

_For any_ daily inventory snapshot, the variance should equal evening_count minus system_closing_balance, and variance_percentage should equal (variance / system_closing_balance) \* 100.
**Validates: Requirements 5.3, 5.10**

### Property 26: High Variance Notes Requirement

_For any_ daily snapshot where the absolute value of variance exceeds 2, the notes field must be provided. Attempting to save without notes should be rejected.
**Validates: Requirements 5.4**

### Property 27: Snapshot Status Validation

_For any_ snapshot creation or update, the status must be one of: draft, approved, or locked. Any other status value should be rejected.
**Validates: Requirements 5.5**

### Property 28: Snapshot Default Status

_For any_ snapshot creation without explicit status, the status should be automatically set to 'draft'.
**Validates: Requirements 5.6**

### Property 29: Snapshot Approval Audit

_For any_ snapshot that is approved, the approved_by and approved_at fields should be populated with the approver's ID and current timestamp.
**Validates: Requirements 5.9**

### Property 30: Snapshot Variance Flagging

_For any_ snapshot, if variance_percentage exceeds 5%, it should be flagged as critical; if between 2% and 5%, it should be flagged as warning; otherwise, it should be flagged as success.
**Validates: Requirements 5.11, 5.12**

### Property 31: Document Type Validation

_For any_ document creation, the document_type must be one of: transfer, return, or waste. Any other type should be rejected.
**Validates: Requirements 6.1**

### Property 32: Document Required Fields

_For any_ document creation, the fields document_type, document_number, document_date, branch_id, and created_by must be provided. Missing any required field should result in rejection.
**Validates: Requirements 6.2**

### Property 33: Document Number Uniqueness and Sequencing

_For any_ two documents of the same type, their document numbers must be unique and sequential. The system should auto-generate the next sequential number.
**Validates: Requirements 6.3**

### Property 34: Document Status Validation

_For any_ document creation or update, the status must be one of: draft, pending, approved, posted, or locked. Any other status value should be rejected.
**Validates: Requirements 6.4**

### Property 35: Document Default Status

_For any_ document creation without explicit status, the status should be automatically set to 'draft'.
**Validates: Requirements 6.5**

### Property 36: Document Item Editability

_For any_ document with status 'draft', document items should be editable. For any document with status 'approved', 'posted', or 'locked', document items should be read-only.
**Validates: Requirements 6.6, 6.7**

### Property 37: Document Posting Creates Movements

_For any_ document that is posted, corresponding inventory movements should be created for all document items with appropriate movement types.
**Validates: Requirements 6.8**

### Property 38: Transfer Document Destination Requirement

_For any_ document with document_type 'transfer', the destination_branch_id field must be provided. Missing this field should result in rejection.
**Validates: Requirements 6.9**

### Property 39: Transfer Document Dual Movements

_For any_ transfer document that is posted, two inventory movements should be created: one transfer_out movement for the source branch with negative quantity, and one transfer_in movement for the destination branch with positive quantity.
**Validates: Requirements 6.10**

### Property 40: Transfer Stock Validation

_For any_ transfer document being validated, the source branch must have sufficient stock for all items. Insufficient stock should result in rejection with specific product details.
**Validates: Requirements 6.11**

### Property 41: Document Approval Audit

_For any_ document that is approved, the approved_by and approved_at fields should be populated with the approver's ID and current timestamp.
**Validates: Requirements 6.12**

### Property 42: Sale Required Fields

_For any_ sale creation, the fields sale_date, branch_id, cashier_id, shift_id, and total_amount must be provided. Missing any required field should result in rejection.
**Validates: Requirements 7.1**

### Property 43: Sale Items Requirement

_For any_ sale creation, at least one sale item must be provided. Attempting to create a sale without items should be rejected.
**Validates: Requirements 7.2**

### Property 44: Sale Completion Creates Movements

_For any_ completed sale, inventory movements with movement_type 'sale' should be created for each sale item with negative quantity.
**Validates: Requirements 7.4**

### Property 45: Sale Total Calculation

_For any_ sale, the total_amount should equal the sum of all sale items' total_price values.
**Validates: Requirements 7.5**

### Property 46: Payment Method Validation

_For any_ sale creation, the payment_method must be one of: cash, card, or mixed. Any other payment method should be rejected.
**Validates: Requirements 7.6**

### Property 47: Mixed Payment Amounts Requirement

_For any_ sale with payment_method 'mixed', both cash_amount and card_amount must be provided and their sum should equal total_amount.
**Validates: Requirements 7.7**

### Property 48: Sale Shift Association

_For any_ sale creation, it must be associated with an active (open) cash shift. The shift_id must reference an open shift for the cashier.
**Validates: Requirements 7.8**

### Property 49: Sale Without Open Shift Prevention

_For any_ sale creation attempt when no cash shift is open for the cashier, the operation should be rejected with an appropriate error message.
**Validates: Requirements 7.9**

### Property 50: Sale Number Uniqueness and Sequencing

_For any_ two sales, their sale numbers must be unique and sequential. The system should auto-generate the next sequential number.
**Validates: Requirements 7.11**

### Property 51: Cash Shift Required Fields

_For any_ cash shift creation, the fields shift_date, branch_id, cashier_id, opening_balance, and status must be provided. Missing any required field should result in rejection.
**Validates: Requirements 8.1**

### Property 52: Shift Opening Balance Requirement

_For any_ cash shift opening, the opening_balance field must be provided. Missing this field should result in rejection.
**Validates: Requirements 8.2**

### Property 53: Shift Status Validation

_For any_ shift creation or update, the status must be one of: open, closed, or reconciled. Any other status value should be rejected.
**Validates: Requirements 8.3**

### Property 54: Shift Opening Defaults

_For any_ shift opening, the status should be set to 'open' and the opened_at timestamp should be set to the current time.
**Validates: Requirements 8.4**

### Property 55: Single Open Shift Per Cashier

_For any_ cashier, only one shift can be in 'open' status at a time. Attempting to open a second shift should be rejected.
**Validates: Requirements 8.5**

### Property 56: Shift Closing Balance Requirement

_For any_ shift closing, the closing_balance field must be provided. Missing this field should result in rejection.
**Validates: Requirements 8.6**

### Property 57: Shift Expected Closing Calculation

_For any_ closed shift, the expected_closing should equal opening_balance plus total cash sales minus total expenses.
**Validates: Requirements 8.7**

### Property 58: Shift Variance Calculation

_For any_ closed shift, the variance should equal closing_balance minus expected_closing.
**Validates: Requirements 8.8**

### Property 59: High Shift Variance Notes Requirement

_For any_ shift closing where the absolute value of variance exceeds 10, the notes field must be provided. Attempting to close without notes should be rejected.
**Validates: Requirements 8.9**

### Property 60: Shift Closing Audit

_For any_ shift closing, the status should be set to 'closed' and the closed_at timestamp should be set to the current time.
**Validates: Requirements 8.10**

### Property 61: Shift Total Sales Calculation

_For any_ shift, the total_sales should equal the sum of all sales associated with that shift.
**Validates: Requirements 8.12**

### Property 62: Attendance Required Fields

_For any_ attendance record creation, the fields user_id, branch_id, attendance_date, check_in_time, and status must be provided. Missing any required field should result in rejection.
**Validates: Requirements 9.1**

### Property 63: Check-In Timestamp Recording

_For any_ employee check-in, the check_in_time should be automatically populated with the current timestamp.
**Validates: Requirements 9.2**

### Property 64: Check-Out Timestamp Recording

_For any_ employee check-out, the check_out_time should be automatically populated with the current timestamp.
**Validates: Requirements 9.3**

### Property 65: Work Hours Calculation

_For any_ attendance record with both check_in_time and check_out_time, the work_hours should equal the time difference in hours.
**Validates: Requirements 9.4**

### Property 66: Attendance Status Validation

_For any_ attendance record creation or update, the status must be one of: present, absent, late, or half_day. Any other status value should be rejected.
**Validates: Requirements 9.5**

### Property 67: Late Check-In Flagging

_For any_ attendance record where check_in_time is after the scheduled start time, the status should be automatically set to 'late'.
**Validates: Requirements 9.6**

### Property 68: Attendance Audit Trail

_For any_ attendance record creation or modification, the created_by field should be populated with the user ID performing the action.
**Validates: Requirements 9.8**

### Property 69: Task Required Fields

_For any_ task creation, the fields title, description, assigned_to, branch_id, due_date, and status must be provided. Missing title, assigned_to, or due_date should result in rejection.
**Validates: Requirements 10.1, 10.2**

### Property 70: Task Status Validation

_For any_ task creation or update, the status must be one of: pending, in_progress, completed, or cancelled. Any other status value should be rejected.
**Validates: Requirements 10.3**

### Property 71: Task Default Status

_For any_ task creation without explicit status, the status should be automatically set to 'pending'.
**Validates: Requirements 10.4**

### Property 72: Task Priority Validation

_For any_ task creation or update, the priority must be one of: low, medium, or high. Any other priority value should be rejected.
**Validates: Requirements 10.5**

### Property 73: Overdue Task Flagging

_For any_ task where due_date is in the past and status is not 'completed', the task should be flagged as overdue.
**Validates: Requirements 10.6**

### Property 74: Task Completion Timestamp

_For any_ task status change to 'completed', the completed_at timestamp should be automatically populated with the current time.
**Validates: Requirements 10.8**

### Property 75: Task Notification Creation

_For any_ task creation or update, a notification should be created for the assigned user.
**Validates: Requirements 10.10**

### Property 76: Notification Required Fields

_For any_ notification creation, the fields user_id, notification_type, title, message, and related_entity_id must be provided. Missing any required field should result in rejection.
**Validates: Requirements 11.1**

### Property 77: Notification Default Read Status

_For any_ notification creation, the is_read field should be automatically set to false.
**Validates: Requirements 11.2**

### Property 78: Notification Type Validation

_For any_ notification creation, the notification_type must be one of: approval_required, variance_alert, low_stock, task_assigned, or shift_variance. Any other type should be rejected.
**Validates: Requirements 11.3**

### Property 79: Notification Read Status Update

_For any_ notification view action, the is_read field should be set to true and the read_at timestamp should be populated with the current time.
**Validates: Requirements 11.4**

### Property 80: Variance Alert Notification

_For any_ inventory snapshot with variance exceeding the threshold, a variance_alert notification should be created for the branch manager.
**Validates: Requirements 11.5**

### Property 81: Low Stock Notification

_For any_ product where current stock falls below reorder_point, a low_stock notification should be created for the branch manager.
**Validates: Requirements 11.6**

### Property 82: Approval Required Notification

_For any_ document with status 'pending', an approval_required notification should be created for users with approval permissions.
**Validates: Requirements 11.7**

### Property 83: Task Assignment Notification

_For any_ task assignment, a task_assigned notification should be created for the assigned user.
**Validates: Requirements 11.8**

### Property 84: Mark All Notifications Read

_For any_ mark-all-read action by a user, all unread notifications for that user should have is_read set to true and read_at populated.
**Validates: Requirements 11.9**

### Property 85: Audit Log Required Fields

_For any_ audit log creation, the fields user_id, action, entity_type, entity_id, and changes must be provided. Missing any required field should result in rejection.
**Validates: Requirements 12.1**

### Property 86: Audit Log Creation on CUD Operations

_For any_ create, update, or delete operation on a tracked entity, an audit log entry should be automatically created.
**Validates: Requirements 12.2**

### Property 87: Audit Log Timestamp Recording

_For any_ audit log creation, the created_at timestamp should be automatically populated with the current time.
**Validates: Requirements 12.3**

### Property 88: Audit Log Changes Structure

_For any_ update operation audit log, the changes field should contain a JSON object with old_value and new_value properties.
**Validates: Requirements 12.4**

### Property 89: Audit Log IP Address Recording

_For any_ audit log creation, the ip_address field should be populated with the user's IP address.
**Validates: Requirements 12.5**

### Property 90: Audit Log Action Validation

_For any_ audit log creation, the action must be one of: create, update, delete, approve, or post. Any other action value should be rejected.
**Validates: Requirements 12.6**

### Property 91: Audit Log Immutability

_For any_ audit log entry, deletion and modification operations should be prevented. Audit logs are immutable.
**Validates: Requirements 12.7**

## Error Handling

### Error Categories

**Validation Errors (400 Bad Request):**

- Missing required fields
- Invalid data types
- Constraint violations (uniqueness, foreign keys)
- Business rule violations (insufficient stock, duplicate open shifts)

**Authentication Errors (401 Unauthorized):**

- Missing or invalid authentication token
- Expired session

**Authorization Errors (403 Forbidden):**

- Insufficient permissions for requested action
- Role-based access control violations

**Not Found Errors (404 Not Found):**

- Requested resource does not exist
- Invalid entity ID

**Conflict Errors (409 Conflict):**

- Attempting to modify immutable data
- Concurrent modification conflicts

**Server Errors (500 Internal Server Error):**

- Unexpected system errors
- Database connection failures
- External service failures

### Error Response Format

```typescript
interface ErrorResponse {
  error: {
    code: string
    message: string
    details?: any
    field?: string // for validation errors
    timestamp: string
    request_id: string
  }
}
```

### Error Handling Strategies

**Client-Side:**

- Display user-friendly error messages
- Highlight problematic form fields
- Provide recovery actions (retry, cancel, edit)
- Log errors to monitoring service

**Server-Side:**

- Validate all inputs with Zod schemas
- Use try-catch blocks for async operations
- Log detailed error information
- Return appropriate HTTP status codes
- Implement error boundaries in React components

**Database:**

- Use transactions for multi-step operations
- Implement optimistic locking for concurrent updates
- Handle constraint violations gracefully
- Provide meaningful error messages for foreign key violations

### Specific Error Scenarios

**Insufficient Stock:**

```typescript
{
  error: {
    code: "INSUFFICIENT_STOCK",
    message: "Insufficient stock for transfer",
    details: {
      product_id: "abc123",
      product_name: "Product A",
      requested: 10,
      available: 5
    }
  }
}
```

**Duplicate Open Shift:**

```typescript
{
  error: {
    code: "DUPLICATE_OPEN_SHIFT",
    message: "Cashier already has an open shift",
    details: {
      cashier_id: "user123",
      existing_shift_id: "shift456"
    }
  }
}
```

**High Variance Without Notes:**

```typescript
{
  error: {
    code: "NOTES_REQUIRED",
    message: "Notes are required for variance exceeding threshold",
    field: "notes",
    details: {
      variance: 5.5,
      threshold: 2
    }
  }
}
```

## Testing Strategy

### Testing Approach

The system will use a dual testing approach combining unit tests and property-based tests to ensure comprehensive coverage and correctness.

**Unit Tests:**

- Verify specific examples and edge cases
- Test integration points between components
- Validate error conditions and error messages
- Test UI component rendering and interactions
- Focus on concrete scenarios with known inputs and outputs

**Property-Based Tests:**

- Verify universal properties across all inputs
- Test business rules with randomized data
- Validate calculations and formulas
- Ensure data integrity constraints
- Provide comprehensive input coverage through randomization

Both testing approaches are complementary and necessary. Unit tests catch specific bugs and validate concrete behavior, while property-based tests verify that general rules hold across the entire input space.

### Property-Based Testing Configuration

**Framework:** fast-check (for TypeScript/JavaScript)

**Configuration:**

- Minimum 100 iterations per property test
- Each property test references its design document property
- Tag format: `Feature: inventory-erp-system, Property {number}: {property_text}`

**Example Property Test:**

```typescript
import fc from 'fast-check'
import { describe, it, expect } from 'vitest'

describe('Feature: inventory-erp-system, Property 19: Inventory Balance Calculation', () => {
  it('should calculate balance as sum of all movements', async () => {
    await fc.assert(
      fc.asyncProperty(
        fc.array(
          fc.record({
            product_id: fc.uuid(),
            branch_id: fc.uuid(),
            quantity: fc.float({ min: -100, max: 100 }),
          })
        ),
        async (movements) => {
          // Setup: Create movements in database
          for (const movement of movements) {
            await createInventoryMovement(movement)
          }

          // Calculate expected balance
          const expectedBalance = movements.reduce(
            (sum, m) => sum + m.quantity,
            0
          )

          // Get actual balance from system
          const actualBalance = await getCurrentInventoryBalance(
            movements[0].product_id,
            movements[0].branch_id
          )

          // Assert
          expect(actualBalance).toBeCloseTo(expectedBalance, 2)
        }
      ),
      { numRuns: 100 }
    )
  })
})
```

### Unit Testing Strategy

**Test Organization:**

- Co-locate tests with source files using `.test.ts` suffix
- Group related tests using `describe` blocks
- Use descriptive test names that explain what is being tested

**Test Coverage Goals:**

- 80% code coverage minimum
- 100% coverage for business logic functions
- All error paths tested
- All edge cases documented and tested

**Example Unit Test:**

```typescript
import { describe, it, expect } from 'vitest'
import { calculateDailySnapshot } from './calculations'

describe('calculateDailySnapshot', () => {
  it('should calculate variance correctly', () => {
    const result = calculateDailySnapshot({
      morning_count: 100,
      evening_count: 95,
      sales_reported: 10,
      shift_handover: 5,
    })

    expect(result.expected_closing).toBe(95) // 100 + 5 - 10
    expect(result.variance).toBe(0) // 95 - 95
    expect(result.variance_percentage).toBe(0)
  })

  it('should handle high variance', () => {
    const result = calculateDailySnapshot({
      morning_count: 100,
      evening_count: 85,
      sales_reported: 10,
      shift_handover: 0,
    })

    expect(result.expected_closing).toBe(90) // 100 + 0 - 10
    expect(result.variance).toBe(-5) // 85 - 90
    expect(result.variance_percentage).toBeCloseTo(-5.56, 2)
  })

  it('should handle zero expected closing', () => {
    const result = calculateDailySnapshot({
      morning_count: 0,
      evening_count: 0,
      sales_reported: 0,
      shift_handover: 0,
    })

    expect(result.expected_closing).toBe(0)
    expect(result.variance).toBe(0)
    expect(result.variance_percentage).toBe(0)
  })
})
```

### Integration Testing

**Scope:**

- Test complete user workflows end-to-end
- Verify database transactions and rollbacks
- Test authentication and authorization flows
- Validate API endpoints with real database

**Tools:**

- Playwright for E2E testing
- Vitest for integration tests
- Test database with migrations

**Example Integration Test:**

```typescript
import { test, expect } from '@playwright/test'

test('complete daily inventory workflow', async ({ page }) => {
  // Login as manager
  await page.goto('/login')
  await page.fill('[name="email"]', 'manager@test.com')
  await page.fill('[name="password"]', 'password')
  await page.click('button[type="submit"]')

  // Navigate to daily inventory
  await page.click('text=Inventory')
  await page.click('text=Daily Count')

  // Enter morning count
  await page.fill('[data-testid="morning-count-product-1"]', '100')

  // Enter evening count
  await page.fill('[data-testid="evening-count-product-1"]', '95')

  // Verify variance calculation
  const variance = await page.textContent('[data-testid="variance-product-1"]')
  expect(variance).toContain('-5')

  // Save draft
  await page.click('text=Save Draft')
  await expect(page.locator('text=Draft saved successfully')).toBeVisible()

  // Request approval
  await page.click('text=Request Approval')
  await expect(page.locator('text=Approval requested')).toBeVisible()

  // Approve (as manager)
  await page.click('text=Approve')
  await expect(page.locator('text=Snapshot approved')).toBeVisible()

  // Verify snapshot is locked
  const morningCountInput = page.locator(
    '[data-testid="morning-count-product-1"]'
  )
  await expect(morningCountInput).toBeDisabled()
})
```

### Performance Testing

**Metrics:**

- Page load time < 2 seconds
- Grid rendering with 1000 rows < 3 seconds
- API response time < 500ms (p95)
- Database query time < 100ms (p95)

**Tools:**

- Lighthouse for frontend performance
- k6 for load testing
- Database query profiling

### Test Data Management

**Strategies:**

- Use factories for generating test data
- Seed database with realistic test data
- Clean up test data after each test
- Use transactions for test isolation

**Example Factory:**

```typescript
import { faker } from '@faker-js/faker'

export function createTestProduct(overrides = {}) {
  return {
    id: faker.string.uuid(),
    code: faker.string.alphanumeric(10).toUpperCase(),
    name: faker.commerce.productName(),
    category_id: faker.string.uuid(),
    product_type: 'physical',
    unit: 'piece',
    cost_price: faker.number.float({ min: 1, max: 100 }),
    selling_price: faker.number.float({ min: 2, max: 200 }),
    reorder_point: faker.number.int({ min: 5, max: 50 }),
    tracking_method: 'perpetual',
    active: true,
    created_at: new Date(),
    updated_at: new Date(),
    ...overrides,
  }
}
```

### Continuous Integration

**CI Pipeline:**

1. Lint code (ESLint + Prettier)
2. Type check (TypeScript)
3. Run unit tests
4. Run property-based tests
5. Run integration tests
6. Generate coverage report
7. Build application
8. Deploy to staging (on main branch)

**Quality Gates:**

- All tests must pass
- Code coverage > 80%
- No TypeScript errors
- No ESLint errors
- Build succeeds

---

This design document provides a comprehensive blueprint for implementing the Inventory ERP System with clear architecture, detailed component specifications, complete data models, and rigorous testing strategies. The system is designed to be maintainable, scalable, and correct by construction through property-based testing and strict type safety.
