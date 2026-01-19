# Database Setup Guide

This directory contains the database schema, migrations, and seed data for the Inventory ERP System.

## Overview

The system uses:
- **Cloudflare D1** (SQLite at the edge) as the database
- **Drizzle ORM** for type-safe database operations
- **Drizzle Kit** for migrations

## Files

- `schema.ts` - Complete database schema with all tables and types
- `views.sql` - SQL views (must be applied after migrations)
- `seed.ts` - Development seed data
- `migrations/` - Generated migration files

## Setup Instructions

### 1. Create D1 Database

First, create a D1 database in your Cloudflare account:

```bash
# Create a new D1 database
wrangler d1 create inventory-erp-db

# This will output database information including:
# - database_name
# - database_id
# - account_id
```

### 2. Configure Environment Variables

Add the following to your `.env.local` file:

```env
CLOUDFLARE_ACCOUNT_ID=your_account_id
CLOUDFLARE_D1_DATABASE_ID=your_database_id
CLOUDFLARE_API_TOKEN=your_api_token
```

Update `wrangler.toml` with your database binding:

```toml
[[d1_databases]]
binding = "DB"
database_name = "inventory-erp-db"
database_id = "your_database_id"
```

### 3. Generate Migrations

Migrations are already generated, but if you modify the schema:

```bash
pnpm db:generate
```

This creates migration files in `db/migrations/`.

### 4. Apply Migrations

#### For Local Development:

```bash
# Apply to local D1 database
wrangler d1 migrations apply inventory-erp-db --local
```

#### For Production:

```bash
# Apply to production D1 database
wrangler d1 migrations apply inventory-erp-db --remote
```

### 5. Create Database Views

After applying migrations, create the views:

```bash
# Local
wrangler d1 execute inventory-erp-db --local --file=db/views.sql

# Production
wrangler d1 execute inventory-erp-db --remote --file=db/views.sql
```

### 6. Seed Development Data (Optional)

For local development, you can seed the database with test data.

**Note:** The seed script is a template. You'll need to integrate it with your application's database connection. Here's how to use it:

```typescript
// In your Next.js API route or script
import { drizzle } from 'drizzle-orm/d1'
import { seed } from '@/db/seed'

// Get your D1 database instance
const db = drizzle(env.DB)

// Run seed
await seed(db)
```

## Database Schema Overview

### Core Tables
- `branches` - Restaurant branch locations
- `users` - User accounts (synced from Clerk)
- `categories` - Product categories (hierarchical)
- `products` - Product catalog
- `inventory_movements` - **Single Source of Truth** for inventory

### Operational Tables
- `inventory_daily_snapshots` - Daily physical inventory counts
- `documents` - Transfer/return/waste documents
- `document_items` - Document line items
- `sales` - Sales transactions
- `sale_items` - Sale line items
- `cash_shifts` - Cashier shift management
- `shift_expenses` - Shift expenses

### Management Tables
- `attendance` - Employee attendance tracking
- `tasks` - Task management
- `notifications` - System notifications
- `audit_logs` - Immutable audit trail
- `system_settings` - Configurable settings

### Views
- `current_inventory_balances` - Real-time inventory balances (computed from movements)

## Key Principles

### Single Source of Truth
All inventory balances are calculated from the `inventory_movements` table. Never store computed balances as editable fields.

```typescript
// ✅ Correct: Calculate from movements
const balance = await db
  .select({ total: sum(inventoryMovements.quantity) })
  .from(inventoryMovements)
  .where(
    and(
      eq(inventoryMovements.product_id, productId),
      eq(inventoryMovements.branch_id, branchId)
    )
  )

// ❌ Wrong: Store computed balance as editable field
```

### Immutable Audit Trail
- All changes recorded in `audit_logs`
- Audit logs cannot be deleted or modified
- Historical snapshots immutable once approved

### Approval Workflows
Documents follow: Draft → Review → Approve → Post → Lock

## Useful Commands

```bash
# Generate new migration after schema changes
pnpm db:generate

# Apply migrations locally
wrangler d1 migrations apply inventory-erp-db --local

# Apply migrations to production
wrangler d1 migrations apply inventory-erp-db --remote

# Open Drizzle Studio (database GUI)
pnpm db:studio

# Execute SQL file
wrangler d1 execute inventory-erp-db --file=db/views.sql

# Query database directly
wrangler d1 execute inventory-erp-db --command="SELECT * FROM branches"
```

## Troubleshooting

### Migration Fails
- Ensure D1 database exists
- Check environment variables are set correctly
- Verify wrangler.toml configuration

### Foreign Key Errors
- Apply migrations in order
- Ensure parent tables exist before child tables
- Check foreign key references in schema

### View Creation Fails
- Ensure migrations are applied first
- Check that referenced tables exist
- Verify SQL syntax in views.sql

## Next Steps

After setting up the database:
1. Configure Clerk authentication (Task 3)
2. Implement authentication middleware
3. Create API routes for CRUD operations
4. Build UI components

## References

- [Cloudflare D1 Documentation](https://developers.cloudflare.com/d1/)
- [Drizzle ORM Documentation](https://orm.drizzle.team/)
- [Drizzle Kit Documentation](https://orm.drizzle.team/kit-docs/overview)
