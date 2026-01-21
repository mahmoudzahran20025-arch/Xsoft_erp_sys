-- ============================================
-- MIGRATION 004: Analytics-First Columns
-- Date: 2026-01-20
-- Priority: 🟢 MEDIUM
-- Estimated Time: < 2 minutes
-- Risk: LOW (additive columns only)
-- Affects: sales, inventory_movements, inventory_daily_snapshots, shifts
-- ============================================

-- Sales analytics (denormalized for reporting)
ALTER TABLE sales ADD COLUMN subtotal REAL DEFAULT 0;
ALTER TABLE sales ADD COLUMN discount_amount REAL DEFAULT 0;
ALTER TABLE sales ADD COLUMN profit REAL DEFAULT 0;
ALTER TABLE sales ADD COLUMN date_bucket_day TEXT;
ALTER TABLE sales ADD COLUMN date_bucket_week TEXT;
ALTER TABLE sales ADD COLUMN date_bucket_month TEXT;

-- Inventory movements analytics
ALTER TABLE inventory_movements ADD COLUMN running_balance REAL;
ALTER TABLE inventory_movements ADD COLUMN cost_impact REAL;
ALTER TABLE inventory_movements ADD COLUMN date_bucket_day TEXT;
ALTER TABLE inventory_movements ADD COLUMN date_bucket_month TEXT;

-- Inventory snapshots analytics
ALTER TABLE inventory_daily_snapshots ADD COLUMN actual_closing REAL;
ALTER TABLE inventory_daily_snapshots ADD COLUMN date_bucket_day TEXT;
ALTER TABLE inventory_daily_snapshots ADD COLUMN date_bucket_month TEXT;

-- Shifts analytics
ALTER TABLE shifts ADD COLUMN total_sales REAL DEFAULT 0;
ALTER TABLE shifts ADD COLUMN total_expenses REAL DEFAULT 0;
ALTER TABLE shifts ADD COLUMN net_cash REAL DEFAULT 0;
ALTER TABLE shifts ADD COLUMN date_bucket_day TEXT;
ALTER TABLE shifts ADD COLUMN date_bucket_month TEXT;

-- ============================================
-- ROLLBACK (if needed):
-- NOTE: SQLite cannot safely drop columns.
-- ============================================
