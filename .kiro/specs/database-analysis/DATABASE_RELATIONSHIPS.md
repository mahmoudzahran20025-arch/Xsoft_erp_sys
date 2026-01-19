# Database Relationships Diagram

## Current System (Legacy) - Problems

```mermaid
erDiagram
    items {
        int id PK
        text name
        text unit
        numeric order_quantity
        text category "❌ Should be FK"
        text branch "❌ Should be FK"
        text notes
        numeric stock_current "❌ Violates Single Source of Truth"
        numeric minimum_stock
    }
    
    daily_inventory {
        int id PK
        int item_id FK
        text branch "❌ Should be FK"
        date date
        numeric initial_stock
        numeric morning_stock
        numeric final_stock
        numeric sold_reported
        numeric difference
    }
    
    shifts {
        int id PK
        text branch "❌ Should be FK"
        date date
        text shift_type
        numeric total_shift_amount
        numeric cash_amount
    }
    
    shift_items {
        int id PK
        int shift_id FK
        int item_id FK
        numeric quantity_used
    }
    
    shift_staff_balance {
        int id PK
        int shift_id FK
        text employee_code "❌ Should be FK"
        text employee_name "❌ Duplicate data"
        numeric over_amount
    }
    
    items ||--o{ daily_inventory : "has"
    items ||--o{ shift_items : "used in"
    shifts ||--o{ shift_items : "contains"
    shifts ||--o{ shift_staff_balance : "has"
```

## Proposed System (New) - Solutions

```mermaid
erDiagram
    branches {
        text id PK
        text code UK
        text name
        text status
        int created_at
        int updated_at
    }
    
    users {
        text id PK
        text clerk_id UK
        text email UK
        text full_name
        text role
        text branch_id FK
        int active
        int created_at
        int updated_at
    }
    
    categories {
        text id PK
        text name
        text parent_id FK
        int active
        int created_at
        int updated_at
    }
    
    products {
        text id PK
        text code UK
        text name
        text category_id FK
        text product_type
        text unit
        real cost_price
        real selling_price
        real reorder_point
        text tracking_method
        int active
        int created_at
        int updated_at
    }
    
    inventory_movements {
        text id PK
        text product_id FK
        text branch_id FK
        text movement_type
        real quantity
        text reference_type
        text reference_id
        text created_by FK
        text notes
        int created_at
    }
    
    current_inventory_balances {
        text product_id
        text branch_id
        real current_balance "✅ Calculated from movements"
        int last_movement_at
    }
    
    inventory_daily_snapshots {
        text id PK
        int snapshot_date
        text product_id FK
        text branch_id FK
        real morning_count
        real shift_handover
        real evening_count
        real sales_reported
        real expected_closing
        real variance
        real variance_percentage
        text notes
        text status
        text created_by FK
        text approved_by FK
        int approved_at
        int created_at
        int updated_at
    }
    
    cash_shifts {
        text id PK
        int shift_date
        text branch_id FK
        text cashier_id FK
        real opening_balance
        real closing_balance
        real expected_closing
        real variance
        real total_sales
        real total_expenses
        text status
        text notes
        int opened_at
        int closed_at
    }
    
    sales {
        text id PK
        text sale_number UK
        int sale_date
        text branch_id FK
        text cashier_id FK
        text shift_id FK
        text customer_name
        text payment_method
        real cash_amount
        real card_amount
        real total_amount
        text notes
        int created_at
    }
    
    sale_items {
        text id PK
        text sale_id FK
        text product_id FK
        real quantity
        real unit_price
        real total_price
        int created_at
    }
    
    shift_denominations {
        text id PK
        text shift_id FK
        real denomination
        int count
        real total_value
        int created_at
    }
    
    shift_staff_balance {
        text id PK
        text shift_id FK
        text user_id FK
        real over_amount
        real short_amount
        text notes
        int created_at
    }
    
    shift_returns {
        text id PK
        text shift_id FK
        text sale_id FK
        real return_amount
        text reason
        text customer_phone
        text processed_by FK
        int returned_at
        int created_at
    }
    
    shift_expenses {
        text id PK
        text shift_id FK
        real amount
        text category
        text notes
        int created_at
    }
    
    documents {
        text id PK
        text document_type
        text document_number UK
        int document_date
        text branch_id FK
        text destination_branch_id FK
        text status
        real total_amount
        text notes
        text created_by FK
        text approved_by FK
        int approved_at
        int posted_at
        int created_at
        int updated_at
    }
    
    document_items {
        text id PK
        text document_id FK
        text product_id FK
        real quantity
        real unit_price
        real total_price
        text notes
        int created_at
    }
    
    audit_logs {
        text id PK
        text user_id FK
        text action
        text entity_type
        text entity_id
        text changes
        text ip_address
        int created_at
    }
    
    %% Relationships
    branches ||--o{ users : "has employees"
    branches ||--o{ products : "stocks"
    branches ||--o{ inventory_movements : "has movements"
    branches ||--o{ inventory_daily_snapshots : "has snapshots"
    branches ||--o{ cash_shifts : "has shifts"
    branches ||--o{ sales : "has sales"
    branches ||--o{ documents : "originates from"
    branches ||--o{ documents : "sends to"
    
    categories ||--o{ categories : "parent of"
    categories ||--o{ products : "contains"
    
    products ||--o{ inventory_movements : "moved"
    products ||--o{ inventory_daily_snapshots : "counted"
    products ||--o{ sale_items : "sold"
    products ||--o{ document_items : "included in"
    
    users ||--o{ inventory_movements : "created"
    users ||--o{ inventory_daily_snapshots : "created"
    users ||--o{ inventory_daily_snapshots : "approved"
    users ||--o{ cash_shifts : "operates"
    users ||--o{ sales : "processes"
    users ||--o{ shift_staff_balance : "has balance"
    users ||--o{ shift_returns : "processes"
    users ||--o{ documents : "creates"
    users ||--o{ documents : "approves"
    users ||--o{ audit_logs : "performs actions"
    
    cash_shifts ||--o{ sales : "contains"
    cash_shifts ||--o{ shift_denominations : "has denominations"
    cash_shifts ||--o{ shift_staff_balance : "has balances"
    cash_shifts ||--o{ shift_returns : "has returns"
    cash_shifts ||--o{ shift_expenses : "has expenses"
    
    sales ||--o{ sale_items : "contains"
    sales ||--o{ shift_returns : "returned"
    sales ||--o{ inventory_movements : "creates movement"
    
    documents ||--o{ document_items : "contains"
    documents ||--o{ inventory_movements : "creates movement"
```

## Key Improvements

### 1. Referential Integrity
- ✅ All foreign keys properly defined
- ✅ No free text for branches, categories, users
- ✅ Cascading deletes/updates where appropriate

### 2. Single Source of Truth
- ✅ `inventory_movements` is the only source for stock levels
- ✅ `current_inventory_balances` is a VIEW (calculated)
- ✅ No `stock_current` field in products

### 3. Audit Trail
- ✅ `created_by`, `updated_by` in all transactional tables
- ✅ `created_at`, `updated_at` timestamps
- ✅ Dedicated `audit_logs` table

### 4. Status Management
- ✅ `status` field in snapshots, shifts, documents
- ✅ Workflow: draft → approved → posted
- ✅ `approved_by` and `approved_at` tracking

### 5. Normalization
- ✅ No duplicate data
- ✅ Proper 3NF structure
- ✅ Lookup tables for all reference data

## Migration Path

```
Legacy System          →    New System
─────────────────────       ─────────────────────
items                  →    products
                       →    categories (extracted)
                       →    branches (extracted)
                       
daily_inventory        →    inventory_daily_snapshots
                       →    inventory_movements (created)
                       
shifts                 →    cash_shifts
shift_items            →    sales + sale_items
                       
shift_denominations    →    shift_denominations (kept)
shift_staff_balance    →    shift_staff_balance (improved)
shift_returns          →    shift_returns (improved)
                       
                       →    users (new)
                       →    documents (new)
                       →    audit_logs (new)
```
