# Database Schema Authority
This database is DOCUMENT-DRIVEN.
Numbers do not live in tables — they are derived from documents and movements.
Any table that looks like a “summary” is NOT a source of truth.

الجملة دي لوحدها هتوفر عليك شهور وجع دماغ.

**Version**: 1.0.0
**Source of Truth**: `worker/src/db/schema.ts`
**Enforcement**:
- **IDs**: UUID v4 (Text)
- **Dates**: ISO 8601 (Text)
- **Engine**: SQLite (Cloudflare D1)

---

## 🏗️ Core Tables

### `branches`
Stores restaurant branch info.
| Column | Type | Required | Description |
|:---|:---|:---|:---|
| `id` | TEXT | Yes | UUID v4 |
| `code` | TEXT | Yes | Unique branch code (e.g., 'BR-001') |
| `name` | TEXT | Yes | Display name |
| `status` | TEXT | Yes | 'active' \| 'inactive' |
| `created_at` | TEXT | Yes | ISO 8601 |
| `updated_at` | TEXT | Yes | ISO 8601 |

### `users`
System users (Staff, Admins, Managers).
| Column | Type | Required | Description |
|:---|:---|:---|:---|
| `id` | TEXT | Yes | UUID v4 |
| `clerk_id` | TEXT | Yes | External Auth ID |
| `email` | TEXT | Yes | Unique Email |
| `role` | TEXT | Yes | 'Admin'...'Staff' |
| `branch_id` | TEXT | No | FK -> `branches.id` |
| `active` | INTEGER | Yes | Boolean (0/1) |
| `created_at` | TEXT | Yes | ISO 8601 |

### `products`
Catalog items.
| Column | Type | Required | Description |
|:---|:---|:---|:---|
| `id` | TEXT | Yes | UUID v4 |
| `code` | TEXT | Yes | Unique SKU/Code |
| `name` | TEXT | Yes | Product Name |
| `category_id`| TEXT | No | FK -> `categories.id` |
| `cost_price` | REAL | Yes | Default: 0 |
| `selling_price`| REAL | Yes | Default: 0 |
| `active` | INTEGER | Yes | Boolean (0/1) |

---

## ⚙️ Operational Tables

### `inventory_movements`
The immutable ledger of all stock changes.
| Column | Type | Required | Description |
|:---|:---|:---|:---|
| `id` | TEXT | Yes | UUID v4 |
| `product_id` | TEXT | Yes | FK -> `products.id` |
| `branch_id` | TEXT | Yes | FK -> `branches.id` |
| `movement_type`| TEXT | Yes | 'sale', 'purchase', 'waste'... |
| `quantity` | REAL | Yes | +/- value |
| `reference_id` | TEXT | No | ID of Sale/Doc triggering this |
| `created_at` | TEXT | Yes | ISO 8601 |

### `sales`
POS transactions.
| Column | Type | Required | Description |
|:---|:---|:---|:---|
| `id` | TEXT | Yes | UUID v4 |
| `sale_number` | TEXT | Yes | Unique Receipt # |
| `sale_date` | TEXT | Yes | ISO 8601 |
| `total_amount` | REAL | Yes | Final price |
| `payment_method`| TEXT | Yes | 'cash', 'card', 'mixed' |
| `shift_id` | TEXT | Yes | FK -> `shifts.id` |

### `documents`
Inventory transfer/purchase/waste documents.
| Column | Type | Required | Description |
|:---|:---|:---|:---|
| `id` | TEXT | Yes | UUID v4 |
| `document_number`| TEXT | Yes | Unique Doc # |
| `document_date` | TEXT | Yes | ISO 8601 |
| `status` | TEXT | Yes | 'draft', 'posted'... |
| `posted_at` | TEXT | No | ISO 8601 when finalized |

---

## 📊 ER Diagram

```mermaid
erDiagram
    branches ||--o{ users : "has staff"
    branches ||--o{ inventory_movements : "tracks stock"
    branches ||--o{ sales : "processes"
    users ||--o{ sales : "cashier"
    products ||--o{ inventory_movements : "history"
    products ||--o{ sale_items : "sold as"
    sales ||--|{ sale_items : "contains"
    shifts ||--o{ sales : "groups"
    documents ||--|{ document_items : "contains"
```

---

## 💾 SQL Reference Snapshot (SQLite)

```sql
CREATE TABLE branches (
    id TEXT PRIMARY KEY,
    code TEXT NOT NULL UNIQUE,
    name TEXT NOT NULL,
    status TEXT DEFAULT 'active',
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
);

CREATE TABLE users (
    id TEXT PRIMARY KEY,
    clerk_id TEXT NOT NULL UNIQUE,
    email TEXT NOT NULL UNIQUE,
    role TEXT NOT NULL,
    branch_id TEXT REFERENCES branches(id),
    active INTEGER DEFAULT 1,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
);

CREATE TABLE tasks (
    id TEXT PRIMARY KEY,
    title TEXT NOT NULL,
    status TEXT DEFAULT 'pending',
    due_date TEXT NOT NULL,
    created_at TEXT NOT NULL
);
```
*Note: This SQL is for reference. Real schema is managed via Drizzle migration.*
