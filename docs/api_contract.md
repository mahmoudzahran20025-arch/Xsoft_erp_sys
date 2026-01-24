# Worker API Contract
Version: 1.0
Last Updated: 2026-01-20

## Authentication
All protected endpoints require Clerk JWT in `Authorization: Bearer <token>`.

---

## Branches

### GET /api/branches
**Purpose:** List all branches

**Response:**
```json
{
  "success": true,
  "data": [
    { "id": "...", "code": "BR-01", "name": "Main", "status": "active", "created_at": "...", "updated_at": "..." }
  ]
}
```

### GET /api/branches/:id
**Purpose:** Get branch by ID

### POST /api/branches
**Purpose:** Create branch

### PUT /api/branches/:id
**Purpose:** Update branch

### DELETE /api/branches/:id
**Purpose:** Delete branch

---

## Products

### GET /api/products
**Purpose:** List products with pagination

**Query Parameters:**
| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| page | integer | No | Default 1 |
| limit | integer | No | Default 50 (max 100) |
| category_id | string | No | Filter by category |

**Response:**
```json
{
  "success": true,
  "data": [ { "id": "...", "code": "P-01", "name": "...", "unit": "..." } ],
  "meta": { "page": 1, "limit": 50, "total": 120, "totalPages": 3 }
}
```

### GET /api/products/:id
### POST /api/products
### PUT /api/products/:id
### DELETE /api/products/:id

---

## Categories

### GET /api/categories
**Query Parameters:**
| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| hierarchical | boolean | No | Return tree structure |

### GET /api/categories/:id
**Query Parameters:**
| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| include_children | boolean | No | Include child categories |

### POST /api/categories
### PUT /api/categories/:id
### DELETE /api/categories/:id

---

## Inventory

### GET /api/inventory
**Query Parameters:**
| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| branch_id | string | Yes | Branch scope |

### GET /api/inventory/:id
**Query Parameters:**
| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| branch_id | string | Yes | Branch scope |

### POST /api/inventory/adjust
**Body:**
```json
{ "product_id": "...", "branch_id": "...", "quantity": 5, "created_by": "...", "notes": "..." }
```

### GET /api/inventory/movements
**Query Parameters:**
| Parameter | Type | Required |
|-----------|------|----------|
| product_id | string | Yes |
| branch_id | string | No |
| limit | integer | No |

### POST /api/inventory/movements
**Body (filters):**
```json
{ "filters": { "product_id": "...", "branch_id": "...", "movement_type": "sale", "page": 1, "limit": 50 } }
```

**Body (create):**
```json
{ "product_id": "...", "branch_id": "...", "movement_type": "adjustment", "quantity": 2, "reference_type": "manual" }
```

### GET /api/inventory/current
**Query Parameters:**
| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| branch_id | string | Yes | Branch scope |
| category_id | string | No | Filter by category |
| low_stock | boolean | No | Filter low stock |
| page | integer | No | Page number |
| limit | integer | No | Items per page |

**Response:**
```json
{
  "success": true,
  "data": [
    {
      "product_id": "...",
      "product_name": "...",
      "product_code": "...",
      "category_id": "...",
      "category_name": "...",
      "branch_id": "...",
      "branch_name": "...",
      "current_quantity": 50,
      "min_quantity": 10,
      "max_quantity": 20,
      "status": "optimal",
      "last_movement_date": "..."
    }
  ],
  "meta": { "page": 1, "limit": 50, "total": 150, "pages": 3 },
  "aggregations": { "total_products": 150, "total_stock_value": 125000.5, "low_stock_items": 12, "out_of_stock_items": 3, "overstocked_items": 5 }
}
```

### GET /api/inventory/stats
**Query Parameters:**
| Parameter | Type | Required |
|-----------|------|----------|
| branch_id | string | No |

### GET /api/inventory/branch-balances
**Query Parameters:**
| Parameter | Type | Required |
|-----------|------|----------|
| branch_id | string | Yes |

---

## Sales

### GET /api/sales
**Query Parameters:**
| Parameter | Type | Required |
|-----------|------|----------|
| branch_id | string | No |
| shift_id | string | No |
| limit | integer | No |
| offset | integer | No |

### GET /api/sales/:id
**Purpose:** Get sale details with joined names

**Response:**
```json
{
  "success": true,
  "data": {
    "id": "...",
    "sale_number": "...",
    "sale_date": "...",
    "branch_id": "...",
    "branch_name": "Main Branch",     // Added
    "cashier_id": "...",
    "cashier_name": "John Doe",       // Added
    "customer_name": "...",
    "payment_method": "cash",
    "total_amount": 100.00,
    "items": [
      {
        "product_id": "...",
        "product_name": "Latte",      // Added
        "quantity": 2,
        "unit_price": 50.00,
        "total_price": 100.00
      }
    ]
  }
}
```

### POST /api/sales

---

## Shifts

### POST /api/shifts
**Body:**
```json
{ "filters": { "branch_id": "...", "status": "open", "date_from": "2026-01-01", "date_to": "2026-01-31", "page": 1, "limit": 50 } }
```

**Response:**
```json
{
  "success": true,
  "data": [
    {
      "id": "...",
      "branch_id": "...",
      "branch_name": "...",
      "user_id": "...",
      "opened_by_name": "...",
      "open_time": "...",
      "close_time": "...",
      "status": "open",
      "opening_balance": 1000,
      "closing_balance": 950,
      "total_sales": 12500,
      "total_expenses": 500
    }
  ],
  "meta": { "page": 1, "limit": 50, "total": 45, "pages": 1 },
  "aggregations": { "total_shifts": 45, "active_shifts": 3, "total_variance": -250, "high_variance_shifts": 5 }
}
```

### GET /api/shifts/:id
### GET /api/shifts/active/:branchId
### POST /api/shifts/open
### POST /api/shifts/:id/close
### GET /api/shifts/:id/summary
### POST /api/shifts/:id/lock
### POST /api/shifts/:id/expenses
### DELETE /api/shifts/expenses/:expenseId

---

## Expenses

### GET /api/expenses
**Query Parameters:**
| Parameter | Type | Required |
|-----------|------|----------|
| shift_id | string | Yes |

### POST /api/expenses
### PUT /api/expenses/:id
### DELETE /api/expenses/:id

---

## Snapshots

### POST /api/snapshots
**Body:**
```json
{ "filters": { "branch_id": "...", "product_id": "...", "date_from": "...", "date_to": "...", "has_variance": true, "page": 1, "limit": 50 } }
```

### GET /api/snapshots/:id
### POST /api/snapshots/morning
### POST /api/snapshots/:id/evening
### PUT /api/snapshots/:id
### POST /api/snapshots/:id/approve
### POST /api/snapshots/bulk

---

## Reports

### GET /api/reports/sales
### POST /api/reports/sales
### GET /api/reports/inventory
### POST /api/reports/inventory
### POST /api/reports/variance
### GET /api/reports/dashboard

---

## Attendance

### POST /api/attendance/check-in
### POST /api/attendance/check-out

### GET /api/attendance
**Purpose:** List attendance with pagination, joins, and aggregations

**Query Parameters:**
| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| page | integer | No (default: 1) | Page number |
| limit | integer | No (default: 50, max: 100) | Items per page |
| branch_id | string | No | Filter by branch |
| user_id | string | No | Filter by user |
| start_date | string | No | ISO date start |
| end_date | string | No | ISO date end |

**Response:**
```json
{
  "success": true,
  "data": [
    {
      "id": "...",
      "user_id": "...",
      "user_name": "...",
      "branch_id": "...",
      "branch_name": "...",
      "attendance_date": "...",
      "check_in_time": "...",
      "check_out_time": "...",
      "work_hours": 8,
      "status": "present"
    }
  ],
  "meta": { "page": 1, "limit": 50, "total": 180, "pages": 4, "filters": { "branch_id": "..." } },
  "aggregations": {
    "total_attendance_records": 180,
    "total_hours_worked": 1440,
    "average_hours_per_day": 8,
    "present_days": 160,
    "absent_days": 12,
    "late_days": 8
  }
}
```

### GET /api/attendance/reports
### PUT /api/attendance/:id/adjust

---

## Tasks

### GET /api/tasks
**Purpose:** List tasks with filtering, pagination, and aggregations

**Query Parameters:**
| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| page | integer | No (default: 1) | Page number |
| limit | integer | No (default: 50, max: 100) | Items per page |
| branch_id | string | No | Filter by branch |
| status | string | No | Filter by status |
| assigned_to | string | No | Filter by assigned user |
| priority | string | No | Filter by priority |

**Response:**
```json
{
  "success": true,
  "data": [
    {
      "id": "...",
      "title": "...",
      "description": "...",
      "branch_id": "...",
      "branch_name": "...",
      "assigned_to": "...",
      "assigned_to_name": "...",
      "created_by": "...",
      "created_by_name": "...",
      "status": "pending",
      "priority": "medium",
      "due_date": "...",
      "created_at": "...",
      "updated_at": "..."
    }
  ],
  "meta": { "page": 1, "limit": 50, "total": 247, "pages": 5, "filters": { "branch_id": "..." } },
  "aggregations": { "total_tasks": 247, "pending": 120, "in_progress": 80, "completed": 47, "overdue": 15 }
}
```

### GET /api/tasks/:id
### POST /api/tasks
### PUT /api/tasks/:id
### DELETE /api/tasks/:id

---

## Employee Task Entries

### GET /api/employee-task-entries
### POST /api/employee-task-entries

---

## Payroll

### GET /api/payroll/calculate
### GET /api/payroll
### POST /api/payroll/calculate

---

## Audit Logs

### GET /api/audit/logs

---

## Users

### GET /api/users/me
### GET /api/users

---

## Approval Workflow

### POST /api/:entity/:id/submit
### POST /api/:entity/:id/approve
### POST /api/:entity/:id/reject

---

## Response Envelope
All endpoints return:
```json
{
  "success": true,
  "data": {},
  "meta": {},
  "aggregations": {},
  "error": ""
}
```
- `meta` is present where pagination applies.
- `aggregations` are present for list endpoints with metrics.
- `error` is provided for failure responses with `success: false`.

## Response Format Guarantees

### Success Response
```json
{
  "success": true,
  "data": [],
  "meta": { "page": 1, "limit": 50, "total": 1247, "pages": 25, "filters": {} },
  "aggregations": {}
}
```

### Error Response
```json
{
  "success": false,
  "error": {
    "code": "ERROR_CODE",
    "message": "Human-readable message",
    "details": {}
  }
}
```

## Frontend Integration Guide

### Authentication
```javascript
headers: { Authorization: `Bearer ${token}` }
```

### Pagination Pattern
```javascript
const response = await fetch(`/api/tasks?page=2&limit=50`)
const { data, meta } = await response.json()
```

### Error Handling
```javascript
if (!response.success) {
  showError(response.error.message)
}
```
