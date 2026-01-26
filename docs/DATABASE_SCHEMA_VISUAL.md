# Database Schema Visualization & Analysis

> **Generated:** 2026-01-25
> **Purpose:** Visual representation of D1 Database Schema defined in `worker/src/db/schema.ts` for review.

## 1. Entity-Relationship Diagram (ERD)

```mermaid
erDiagram
    %% Core Tables
    BRANCHES ||--o{ USERS : "has employees"
    BRANCHES ||--o{ SHIFTS : "has shifts"
    BRANCHES ||--o{ SALES : "has sales"
    BRANCHES ||--o{ INVENTORY_MOVEMENTS : "has movements"
    BRANCHES ||--o{ DOCUMENTS : "owns documents"
    BRANCHES ||--o{ ATTENDANCE : "has attendance"
    
    USERS ||--o{ SHIFTS : "opens/closes"
    USERS ||--o{ SALES : "processes"
    USERS ||--o{ INVENTORY_MOVEMENTS : "creates"
    USERS ||--o{ DOCUMENTS : "creates/approves"
    USERS ||--o{ ATTENDANCE : "logs"
    USERS ||--o{ TASKS : "assigned to"
    
    CATEGORIES ||--o{ PRODUCTS : "contains"
    CATEGORIES ||--o{ CATEGORIES : "parent of"
    
    PRODUCTS ||--o{ INVENTORY_MOVEMENTS : "moved in"
    PRODUCTS ||--o{ SALE_ITEMS : "sold in"
    PRODUCTS ||--o{ DOCUMENT_ITEMS : "listed in"
    PRODUCTS ||--o{ INVENTORY_SNAPSHOTS : "snapshot of"

    %% Operational Tables
    SHIFTS ||--o{ SALES : "contains sales"
    SHIFTS ||--o{ SHIFT_EXPENSES : "has expenses"
    
    SALES ||--o{ SALE_ITEMS : "has items"
    
    DOCUMENTS ||--o{ DOCUMENT_ITEMS : "has items"
    DOCUMENTS }|--|| BRANCHES : "destination branch (optional)"

    %% Management Tables
    EMPLOYEE_SCHEDULES }o--|| USERS : "belongs to"
    ATTENDANCE_REQUESTS }o--|| USERS : "requested by"
    TASKS }o--|| USERS : "created by"
    
    %% Table Definitions
    BRANCHES {
        string id PK
        string code "unique"
        string status
    }
    USERS {
        string id PK
        string clerk_id "unique"
        string role
        string branch_id FK
    }
    PRODUCTS {
        string id PK
        string code "unique"
        string product_type
        string tracking_method
        real cost_price
        real selling_price
    }
    INVENTORY_MOVEMENTS {
        string id PK
        string type "purchase, sale, etc"
        real quantity
        string product_id FK
        string branch_id FK
    }
    DOCUMENTS {
        string id PK
        string type "transfer, invoice, etc"
        string status "draft, posted, etc"
        string branch_id FK
        string destination_branch_id FK
    }
```

## 2. Schema Analysis & Suggestions

### ✅ Strengths
1.  **UUID Primary Keys:** Excellent for distributed systems and merging data (v.s. incremental IDs).
2.  **Audit Trail:** `created_by`, `created_at`, `updated_at` on almost all tables is a best practice.
3.  **Strict Enums:** Using enums for `status`, `type`, `role` enforces data integrity at the app layer.
4.  **Single Source of Truth (Inventory):** Using `inventory_movements` as a ledger is superior to just storing "current stock".

### ⚠️ Areas for Improvement

#### A. Missing Indexes (Performance)
While some indexes exist, foreign keys should *always* be indexed in SQLite for join performance.
-   **Suggestion:** Ensure `drizzle-orm` indexes are defined for:
    -   `sales(shift_id)`
    -   `sale_items(sale_id)`
    -   `document_items(document_id)`
    -   `attendance(branch_id)`

#### B. Denormalization for Speed (Optimization)
-   **Current State:** To get "Current Stock", the system must sum `inventory_movements`.
-   **Problem:** As data grows to millions of rows, this calculation becomes slow.
-   **Suggestion:** Add a `stock_cache` table or a `current_stock` column on `products` (per branch) that is updated via background worker or triggers.
    -   *Note: This trades write speed for read speed.*

#### C. `users` Table Sync
-   **Risk:** `users` table depends on Clerk sync. If webhook fails, User ID lookup fails (as seen in recent bugs).
-   **Suggestion:**
    -   Make `clerk_id` the Primary Key? (Harder to change now).
    -   OR: Ideally, ensure the `clerk_id` <-> `db_uuid` mapping is cached robustly.

#### D. Hard Deletes
-   **Observation:** Most tables don't seem to have a `deleted_at` column (Soft Delete).
-   **Suggestion:** Add `deleted_at: text` to `products`, `users`, and `branches` to prevent history breakage if a referenced entity is removed. Currently, you rely on `active: boolean` which is good, but `deleted_at` is more standard for "trashed" items.

### 3. Quick Actions
- [ ] **Review:** Does the diagram match your mental model?
- [ ] **Decision:** Do you want to implement "Soft Deletes" (`deleted_at`) now?
- [ ] **Decision:** Do you want to add the missing indexes explicitly?
