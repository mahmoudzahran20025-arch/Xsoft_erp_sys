-- ============================================
-- MIGRATION 001: Critical Integrity + Query Indexes
-- Date: 2026-01-20
-- Priority: 🔴 CRITICAL
-- Estimated Time: < 1 minute
-- Risk: LOW (indexes only)
-- Affects: sales, inventory_movements, inventory_daily_snapshots, shifts
-- ============================================

-- NOTE:
-- SQLite does NOT support adding FK constraints to existing columns
-- without table rebuild. For shifts.user_id FK, see Phase 2/3
-- table rebuild plan (optional) if strict FK enforcement is required.

-- Sales: accelerate branch/date filters
CREATE INDEX IF NOT EXISTS idx_sales_branch_date ON sales(branch_id, sale_date);
CREATE INDEX IF NOT EXISTS idx_sales_sale_date ON sales(sale_date);
CREATE INDEX IF NOT EXISTS idx_sales_shift_id ON sales(shift_id);

-- Inventory movements: accelerate branch/product/date filters
CREATE INDEX IF NOT EXISTS idx_inventory_movements_branch_date ON inventory_movements(branch_id, created_at);
CREATE INDEX IF NOT EXISTS idx_inventory_movements_reference ON inventory_movements(reference_type, reference_id);

-- Inventory snapshots: accelerate variance reporting
CREATE INDEX IF NOT EXISTS idx_snapshots_branch_date ON inventory_daily_snapshots(branch_id, snapshot_date);
CREATE INDEX IF NOT EXISTS idx_snapshots_product_date ON inventory_daily_snapshots(product_id, snapshot_date);

-- Shifts: accelerate active shift lookups
CREATE INDEX IF NOT EXISTS idx_shifts_branch_status ON shifts(branch_id, status);
CREATE INDEX IF NOT EXISTS idx_shifts_open_time ON shifts(open_time);

-- ============================================
-- ROLLBACK (if needed):
-- DROP INDEX IF EXISTS idx_shifts_open_time;
-- DROP INDEX IF EXISTS idx_shifts_branch_status;
-- DROP INDEX IF EXISTS idx_snapshots_product_date;
-- DROP INDEX IF EXISTS idx_snapshots_branch_date;
-- DROP INDEX IF EXISTS idx_inventory_movements_reference;
-- DROP INDEX IF EXISTS idx_inventory_movements_branch_date;
-- DROP INDEX IF EXISTS idx_sales_shift_id;
-- DROP INDEX IF EXISTS idx_sales_sale_date;
-- DROP INDEX IF EXISTS idx_sales_branch_date;
-- ============================================
