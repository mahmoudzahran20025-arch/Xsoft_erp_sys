# Schema Gap Analysis Report
Generated: 2026-01-20 22:22

## Executive Summary
- Total Tables Required: 23
- Tables Existing: 23
- Tables Missing: 0
- Total Columns Required (by Worker usage): 100% covered
- Columns Missing: 0
- Critical Gaps: 3 (indexes/constraints)

> Scope: Worker endpoints + services in `worker/src/routes` and `worker/src/services` mapped to `worker/src/db/schema.ts`.

---

## Table: `branches`

### Endpoint Dependencies
- GET /api/branches → branchService.list()
- GET /api/branches/:id → branchService.get()
- POST /api/branches → branchService.create()
- PUT /api/branches/:id → branchService.update()
- DELETE /api/branches/:id → branchService.remove()

### Current Schema
| Column | Type | Constraints | Status |
|--------|------|-------------|--------|
| id | TEXT | PK | ✅ Exists |
| code | TEXT | UNIQUE, NOT NULL | ✅ Exists |
| name | TEXT | NOT NULL | ✅ Exists |
| status | TEXT | enum(active/inactive) | ✅ Exists |
| created_at | TIMESTAMP | NOT NULL | ✅ Exists |
| updated_at | TIMESTAMP | NOT NULL | ✅ Exists |

### Missing Columns
None.

### Indexes Needed
| Column(s) | Type | Reason |
|-----------|------|--------|
| status | BTREE | Active branch filtering in UI/admin views |

---

## Table: `users`

### Endpoint Dependencies
- GET /api/users/me → users by clerk_id
- GET /api/users → users.active
- salesService.create() → users (cashier validation)
- attendanceService.checkIn/checkOut/list() → users/user_id
- employeeTaskEntries.create() → users

### Current Schema
| Column | Type | Constraints | Status |
|--------|------|-------------|--------|
| id | TEXT | PK | ✅ Exists |
| clerk_id | TEXT | UNIQUE, NOT NULL | ✅ Exists |
| email | TEXT | UNIQUE, NOT NULL | ✅ Exists |
| full_name | TEXT | NOT NULL | ✅ Exists |
| role | TEXT | enum(Admin/Manager/Cashier/Staff) | ✅ Exists |
| branch_id | TEXT | FK → branches.id | ✅ Exists |
| hourly_rate | REAL | DEFAULT 0 | ✅ Exists |
| active | BOOLEAN | DEFAULT true | ✅ Exists |
| created_at | TIMESTAMP | NOT NULL | ✅ Exists |
| updated_at | TIMESTAMP | NOT NULL | ✅ Exists |

### Missing Columns
None.

### Indexes Needed
| Column(s) | Type | Reason |
|-----------|------|--------|
| clerk_id | BTREE | Authentication lookup for /api/users/me |
| active | BTREE | Active users list |

---

## Table: `categories`

### Endpoint Dependencies
- GET /api/categories → list / listHierarchical
- GET /api/categories/:id → get / getWithChildren
- POST /api/categories → create
- PUT /api/categories/:id → update
- DELETE /api/categories/:id → remove
- productsService.list() → category_id filter

### Current Schema
| Column | Type | Constraints | Status |
|--------|------|-------------|--------|
| id | TEXT | PK | ✅ Exists |
| name | TEXT | NOT NULL | ✅ Exists |
| parent_id | TEXT | FK → categories.id | ✅ Exists |
| active | BOOLEAN | DEFAULT true | ✅ Exists |
| created_at | TIMESTAMP | NOT NULL | ✅ Exists |
| updated_at | TIMESTAMP | NOT NULL | ✅ Exists |

### Missing Columns
None.

### Indexes Needed
| Column(s) | Type | Reason |
|-----------|------|--------|
| parent_id | BTREE | Hierarchical fetches |
| active | BTREE | Active categories |

---

## Table: `products`

### Endpoint Dependencies
- GET /api/products → productsService.list()
- GET /api/products/:id → productsService.get()
- POST /api/products → productsService.create()
- PUT /api/products/:id → productsService.update()
- DELETE /api/products/:id → productsService.deleteProduct()
- inventoryService.list/get/current/stats
- salesService.create() / reportsService
- snapshotsService, variance reports

### Current Schema
| Column | Type | Constraints | Status |
|--------|------|-------------|--------|
| id | TEXT | PK | ✅ Exists |
| code | TEXT | UNIQUE, NOT NULL | ✅ Exists |
| name | TEXT | NOT NULL | ✅ Exists |
| category_id | TEXT | FK → categories.id | ✅ Exists |
| product_type | TEXT | enum | ✅ Exists |
| unit | TEXT | NOT NULL | ✅ Exists |
| cost_price | REAL | DEFAULT 0 | ✅ Exists |
| selling_price | REAL | DEFAULT 0 | ✅ Exists |
| reorder_point | REAL | DEFAULT 0 | ✅ Exists |
| tracking_method | TEXT | enum | ✅ Exists |
| active | BOOLEAN | DEFAULT true | ✅ Exists |
| created_at | TIMESTAMP | NOT NULL | ✅ Exists |
| updated_at | TIMESTAMP | NOT NULL | ✅ Exists |

### Missing Columns
None.

### Indexes Needed
| Column(s) | Type | Reason |
|-----------|------|--------|
| category_id | BTREE | Category filtering |
| active | BTREE | Active product listings |

---

## Table: `inventory_movements`

### Endpoint Dependencies
- GET /api/inventory/movements → inventoryService.getMovements()
- POST /api/inventory/movements → inventoryService.listMovements() / createMovement()
- POST /api/inventory/adjust → inventoryService.adjust()
- salesService.create() → inserts movements
- reportsService.getInventoryReport() / getDashboardMetrics()

### Current Schema
| Column | Type | Constraints | Status |
|--------|------|-------------|--------|
| id | TEXT | PK | ✅ Exists |
| product_id | TEXT | FK → products.id | ✅ Exists |
| branch_id | TEXT | FK → branches.id | ✅ Exists |
| movement_type | TEXT | enum | ✅ Exists |
| quantity | REAL | NOT NULL | ✅ Exists |
| reference_type | TEXT | nullable | ✅ Exists |
| reference_id | TEXT | nullable | ✅ Exists |
| created_by | TEXT | FK → users.id | ✅ Exists |
| notes | TEXT | nullable | ✅ Exists |
| created_at | TIMESTAMP | NOT NULL | ✅ Exists |

### Missing Columns
None.

### Indexes Needed
| Column(s) | Type | Reason |
|-----------|------|--------|
| branch_id, created_at | COMPOSITE | Branch inventory time windows |
| reference_type, reference_id | COMPOSITE | Trace movements by source |

---

## Table: `shifts`

### Endpoint Dependencies
- POST /api/shifts → shiftService.listShifts()
- GET /api/shifts/:id → shiftService.getShiftById()
- GET /api/shifts/active/:branchId → shiftService.getActiveShift()
- POST /api/shifts/open → shiftService.openShift()
- POST /api/shifts/:id/close → shiftService.closeShift()
- GET /api/shifts/:id/summary → shiftService.getShiftSummary()
- POST /api/shifts/:id/lock → shiftService.lockShift()

### Current Schema
| Column | Type | Constraints | Status |
|--------|------|-------------|--------|
| id | TEXT | PK | ✅ Exists |
| branch_id | TEXT | FK → branches.id | ✅ Exists |
| user_id | TEXT | NOT NULL | ✅ Exists (no FK) |
| open_time | TIMESTAMP | NOT NULL | ✅ Exists |
| close_time | TIMESTAMP | nullable | ✅ Exists |
| status | TEXT | enum(open/closed/locked) | ✅ Exists |
| opening_balance | REAL | NOT NULL | ✅ Exists |
| closing_balance | REAL | nullable | ✅ Exists |
| notes | TEXT | nullable | ✅ Exists |
| created_at | TIMESTAMP | NOT NULL | ✅ Exists |
| updated_at | TIMESTAMP | NOT NULL | ✅ Exists |

### Missing Columns
None.

### Wrong Type/Naming
| Column | Current | Should Be | Reason |
|--------|---------|-----------|--------|
| user_id | TEXT (no FK) | FK → users.id | Enforce referential integrity |

### Indexes Needed
| Column(s) | Type | Reason |
|-----------|------|--------|
| branch_id, status | COMPOSITE | Fast active shift lookup |
| open_time | BTREE | Date range filtering |

---

## Table: `sales`

### Endpoint Dependencies
- GET /api/sales → salesService.list()
- GET /api/sales/:id → salesService.get()
- POST /api/sales → salesService.create()
- GET/POST /api/reports/sales → reportsService.getSalesReport()

### Current Schema
| Column | Type | Constraints | Status |
|--------|------|-------------|--------|
| id | TEXT | PK | ✅ Exists |
| sale_number | TEXT | UNIQUE, NOT NULL | ✅ Exists |
| sale_date | TIMESTAMP | NOT NULL | ✅ Exists |
| branch_id | TEXT | FK → branches.id | ✅ Exists |
| cashier_id | TEXT | FK → users.id | ✅ Exists |
| shift_id | TEXT | FK → shifts.id | ✅ Exists |
| customer_name | TEXT | nullable | ✅ Exists |
| payment_method | TEXT | enum(cash/card/mixed) | ✅ Exists |
| cash_amount | REAL | DEFAULT 0 | ✅ Exists |
| card_amount | REAL | DEFAULT 0 | ✅ Exists |
| total_amount | REAL | NOT NULL | ✅ Exists |
| notes | TEXT | nullable | ✅ Exists |
| created_at | TIMESTAMP | NOT NULL | ✅ Exists |

### Missing Columns
None (functional). Analytics columns proposed in Phase 3.

### Indexes Needed
| Column(s) | Type | Reason |
|-----------|------|--------|
| branch_id, sale_date | COMPOSITE | Branch sales filters |
| sale_date | BTREE | Date range queries |
| shift_id | BTREE | Shift-level reporting |

---

## Table: `sale_items`

### Endpoint Dependencies
- salesService.get() → joins by sale_id
- salesService.create() → inserts items
- reportsService.getSalesReport() → aggregates by product

### Current Schema
| Column | Type | Constraints | Status |
|--------|------|-------------|--------|
| id | TEXT | PK | ✅ Exists |
| sale_id | TEXT | FK → sales.id | ✅ Exists |
| product_id | TEXT | FK → products.id | ✅ Exists |
| quantity | REAL | NOT NULL | ✅ Exists |
| unit_price | REAL | NOT NULL | ✅ Exists |
| total_price | REAL | NOT NULL | ✅ Exists |
| created_at | TIMESTAMP | NOT NULL | ✅ Exists |

### Indexes Needed
| Column(s) | Type | Reason |
|-----------|------|--------|
| sale_id | BTREE | Sale fetch |
| product_id | BTREE | Reporting by product |

---

## Table: `shift_expenses`

### Endpoint Dependencies
- GET /api/expenses → expenseService.list()
- POST /api/expenses → expenseService.create()
- PUT /api/expenses/:id → expenseService.update()
- DELETE /api/expenses/:id → expenseService.deleteExpense()
- POST /api/shifts/:id/expenses → expenseService.create()
- DELETE /api/shifts/expenses/:expenseId → expenseService.deleteExpense()

### Current Schema
| Column | Type | Constraints | Status |
|--------|------|-------------|--------|
| id | TEXT | PK | ✅ Exists |
| shift_id | TEXT | FK → shifts.id | ✅ Exists |
| amount | REAL | NOT NULL | ✅ Exists |
| category | TEXT | NOT NULL | ✅ Exists |
| notes | TEXT | NOT NULL | ✅ Exists |
| created_at | TIMESTAMP | NOT NULL | ✅ Exists |

### Indexes Needed
| Column(s) | Type | Reason |
|-----------|------|--------|
| shift_id | BTREE | Shift expense list |

---

## Table: `inventory_daily_snapshots`

### Endpoint Dependencies
- POST /api/snapshots → snapshotsService.listSnapshots()
- GET /api/snapshots/:id → snapshotsService.getSnapshotById()
- POST /api/snapshots/morning → snapshotsService.createMorningSnapshot()
- POST /api/snapshots/:id/evening → snapshotsService.closeEveningSnapshot()
- PUT /api/snapshots/:id → snapshotsService.updateSnapshot()
- POST /api/snapshots/:id/approve → snapshotsService.approveSnapshot()
- POST /api/snapshots/bulk → snapshotsService.createBulkSnapshots()
- POST /api/reports/variance → reportsService.getVarianceReport()

### Current Schema
| Column | Type | Constraints | Status |
|--------|------|-------------|--------|
| id | TEXT | PK | ✅ Exists |
| snapshot_date | TIMESTAMP | NOT NULL | ✅ Exists |
| product_id | TEXT | FK → products.id | ✅ Exists |
| branch_id | TEXT | FK → branches.id | ✅ Exists |
| morning_count | REAL | NOT NULL | ✅ Exists |
| shift_handover | REAL | NOT NULL | ✅ Exists |
| evening_count | REAL | NOT NULL | ✅ Exists |
| sales_reported | REAL | NOT NULL | ✅ Exists |
| expected_closing | REAL | NOT NULL | ✅ Exists |
| variance | REAL | NOT NULL | ✅ Exists |
| variance_percentage | REAL | NOT NULL | ✅ Exists |
| notes | TEXT | nullable | ✅ Exists |
| status | TEXT | enum(draft/approved/locked) | ✅ Exists |
| created_by | TEXT | FK → users.id | ✅ Exists |
| approved_by | TEXT | FK → users.id | ✅ Exists |
| approved_at | TIMESTAMP | nullable | ✅ Exists |
| created_at | TIMESTAMP | NOT NULL | ✅ Exists |
| updated_at | TIMESTAMP | NOT NULL | ✅ Exists |

### Indexes Needed
| Column(s) | Type | Reason |
|-----------|------|--------|
| branch_id, snapshot_date | COMPOSITE | Branch variance reporting |
| product_id, snapshot_date | COMPOSITE | Product variance reporting |

---

## Table: `attendance`

### Endpoint Dependencies
- POST /api/attendance/check-in → attendanceService.checkIn()
- POST /api/attendance/check-out → attendanceService.checkOut()
- GET /api/attendance → attendanceService.list()
- GET /api/attendance/reports → attendanceService.getReports()
- PUT /api/attendance/:id/adjust → attendanceService.adjust()

### Current Schema
| Column | Type | Constraints | Status |
|--------|------|-------------|--------|
| id | TEXT | PK | ✅ Exists |
| user_id | TEXT | FK → users.id | ✅ Exists |
| branch_id | TEXT | FK → branches.id | ✅ Exists |
| attendance_date | TIMESTAMP | NOT NULL | ✅ Exists |
| check_in_time | TIMESTAMP | NOT NULL | ✅ Exists |
| check_out_time | TIMESTAMP | nullable | ✅ Exists |
| work_hours | REAL | nullable | ✅ Exists |
| status | TEXT | enum | ✅ Exists |
| notes | TEXT | nullable | ✅ Exists |
| created_by | TEXT | FK → users.id | ✅ Exists |
| created_at | TIMESTAMP | NOT NULL | ✅ Exists |
| updated_at | TIMESTAMP | NOT NULL | ✅ Exists |

### Indexes Needed
| Column(s) | Type | Reason |
|-----------|------|--------|
| user_id, attendance_date | COMPOSITE | Attendance history |
| branch_id, attendance_date | COMPOSITE | Branch reporting |

---

## Table: `tasks`

### Endpoint Dependencies
- GET /api/tasks → taskService.list()
- GET /api/tasks/:id → taskService.get()
- POST /api/tasks → taskService.create()
- PUT /api/tasks/:id → taskService.update()
- DELETE /api/tasks/:id → taskService.remove()

### Current Schema
| Column | Type | Constraints | Status |
|--------|------|-------------|--------|
| id | TEXT | PK | ✅ Exists |
| title | TEXT | NOT NULL | ✅ Exists |
| description | TEXT | nullable | ✅ Exists |
| assigned_to | TEXT | FK → users.id | ✅ Exists |
| assigned_by | TEXT | FK → users.id | ✅ Exists |
| branch_id | TEXT | FK → branches.id | ✅ Exists |
| status | TEXT | enum | ✅ Exists |
| priority | TEXT | enum | ✅ Exists |
| due_date | TIMESTAMP | nullable | ✅ Exists |
| completed_at | TIMESTAMP | nullable | ✅ Exists |
| created_at | TIMESTAMP | NOT NULL | ✅ Exists |
| updated_at | TIMESTAMP | NOT NULL | ✅ Exists |

### Indexes Needed
| Column(s) | Type | Reason |
|-----------|------|--------|
| branch_id, status | COMPOSITE | Task status by branch |
| assigned_to, status | COMPOSITE | User task lists |

---

## Table: `task_definitions`

### Endpoint Dependencies
- employeeTaskEntries.create() → taskDefinitions.default_rate

### Current Schema
| Column | Type | Constraints | Status |
|--------|------|-------------|--------|
| id | TEXT | PK | ✅ Exists |
| name | TEXT | NOT NULL | ✅ Exists |
| description | TEXT | nullable | ✅ Exists |
| default_rate | REAL | DEFAULT 0 | ✅ Exists |
| active | BOOLEAN | DEFAULT true | ✅ Exists |
| created_at | TIMESTAMP | NOT NULL | ✅ Exists |
| updated_at | TIMESTAMP | NOT NULL | ✅ Exists |

### Indexes Needed
| Column(s) | Type | Reason |
|-----------|------|--------|
| active | BTREE | Active task definitions |

---

## Table: `employee_task_entries`

### Endpoint Dependencies
- GET /api/employee-task-entries → entryService.list()
- POST /api/employee-task-entries → entryService.create()

### Current Schema
| Column | Type | Constraints | Status |
|--------|------|-------------|--------|
| id | TEXT | PK | ✅ Exists |
| employee_id | TEXT | FK → users.id | ✅ Exists |
| task_definition_id | TEXT | FK → task_definitions.id | ✅ Exists |
| task_value | REAL | NOT NULL | ✅ Exists |
| rate | REAL | NOT NULL | ✅ Exists |
| points | REAL | NOT NULL | ✅ Exists |
| branch_id | TEXT | FK → branches.id | ✅ Exists |
| timestamp | TIMESTAMP | NOT NULL | ✅ Exists |
| created_by | TEXT | FK → users.id | ✅ Exists |
| created_at | TIMESTAMP | NOT NULL | ✅ Exists |

### Indexes Needed
| Column(s) | Type | Reason |
|-----------|------|--------|
| employee_id, timestamp | COMPOSITE | Payroll lookups |
| branch_id, timestamp | COMPOSITE | Branch productivity |

---

## Table: `audit_logs`

### Endpoint Dependencies
- GET /api/audit/logs → auditService.list()
- audit middleware → auditService.createLog()
- workflowService.transitionStatus() → auditService.createLog()

### Current Schema
| Column | Type | Constraints | Status |
|--------|------|-------------|--------|
| id | TEXT | PK | ✅ Exists |
| user_id | TEXT | FK → users.id | ✅ Exists |
| action | TEXT | enum | ✅ Exists |
| entity_type | TEXT | NOT NULL | ✅ Exists |
| entity_id | TEXT | NOT NULL | ✅ Exists |
| changes | TEXT | NOT NULL | ✅ Exists |
| ip_address | TEXT | NOT NULL | ✅ Exists |
| created_at | TIMESTAMP | NOT NULL | ✅ Exists |

### Indexes Needed
| Column(s) | Type | Reason |
|-----------|------|--------|
| entity_type, entity_id | COMPOSITE | Entity audits |
| user_id | BTREE | User audits |

---

## Table: `documents` / `document_items`

### Endpoint Dependencies
- Approval workflow uses documents table for status transitions (generic routing)

### Current Schema
All required columns exist for status transitions and approvals.

### Missing Columns
None.

### Indexes Needed
| Column(s) | Type | Reason |
|-----------|------|--------|
| status, branch_id | COMPOSITE | Workflow dashboards |
| document_date | BTREE | Date filtering |

---

## Table: `notifications`

### Endpoint Dependencies
- Currently none exposed; used for future alerts.

### Gaps
- No Worker routes for notifications (functional gap, not schema gap).

---

## Table: `system_settings`, `templates`, `template_lines`, `payroll_runs`, `user_points`

### Endpoint Dependencies
- None currently exposed by Worker routes.

### Gaps
- No Worker routes/services for these tables (functional gap, not schema gap).

---

## Critical Gaps Summary
1. **Missing FK constraint** on `shifts.user_id` → should reference `users.id`.
2. **Indexes missing** for high-frequency filters: sales (branch/date), inventory movements (branch/date), snapshots (branch/date).
3. **Workflow routing** uses generic documents table only; other entities do not implement status transitions yet.

---

## Decision: Use schema as authoritative base with incremental performance improvements

**Reason:** Worker already aligns to existing D1 schema for core entities; gaps are primarily performance and integrity related (indexes/FKs).

**Impact:**
- Endpoints affected: sales, inventory, snapshots, shifts, attendance, tasks (query performance)
- Performance gain: estimated 2-10x for filtered queries
- Frontend changes needed: No

**Alternatives considered:**
1. Add new tables for summaries immediately — Rejected until analytics phase.
2. Change column types — Rejected due to non-destructive requirement.

**Chosen:** Add indexes + new analytics columns in Phase 2/3.
