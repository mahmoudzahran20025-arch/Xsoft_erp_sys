-- ============================================
-- BACKFILL 001: Analytics Columns
-- Run AFTER 004_analytics_columns.sql
-- ============================================

-- Sales subtotal / discount / profit (requires sale_items + product cost)
UPDATE sales
SET subtotal = (
  SELECT COALESCE(SUM(quantity * unit_price), 0)
  FROM sale_items
  WHERE sale_items.sale_id = sales.id
);

UPDATE sales
SET discount_amount = CASE
  WHEN subtotal > total_amount THEN subtotal - total_amount
  ELSE 0
END;

UPDATE sales
SET profit = (
  SELECT COALESCE(SUM((sale_items.unit_price - products.cost_price) * sale_items.quantity), 0)
  FROM sale_items
  JOIN products ON products.id = sale_items.product_id
  WHERE sale_items.sale_id = sales.id
);

UPDATE sales
SET date_bucket_day = DATE(sale_date),
    date_bucket_week = DATE(sale_date, 'weekday 0', '-6 days'),
    date_bucket_month = DATE(sale_date, 'start of month');

-- Inventory movements date buckets (running_balance to be set in service logic)
UPDATE inventory_movements
SET date_bucket_day = DATE(created_at),
    date_bucket_month = DATE(created_at, 'start of month');

-- Inventory snapshots date buckets + actual_closing
UPDATE inventory_daily_snapshots
SET actual_closing = evening_count,
    date_bucket_day = DATE(snapshot_date),
    date_bucket_month = DATE(snapshot_date, 'start of month');

-- Shifts analytics (aggregate from sales + expenses)
UPDATE shifts
SET total_sales = (
  SELECT COALESCE(SUM(total_amount), 0)
  FROM sales
  WHERE sales.shift_id = shifts.id
),
    total_expenses = (
  SELECT COALESCE(SUM(amount), 0)
  FROM shift_expenses
  WHERE shift_expenses.shift_id = shifts.id
),
    net_cash = COALESCE(closing_balance, 0) - COALESCE(opening_balance, 0),
    date_bucket_day = DATE(open_time),
    date_bucket_month = DATE(open_time, 'start of month');

-- Verify
SELECT COUNT(*) AS total_sales_rows, COUNT(date_bucket_day) AS bucketed_sales_rows FROM sales;
SELECT COUNT(*) AS total_movements, COUNT(date_bucket_day) AS bucketed_movements FROM inventory_movements;
SELECT COUNT(*) AS total_snapshots, COUNT(date_bucket_day) AS bucketed_snapshots FROM inventory_daily_snapshots;
SELECT COUNT(*) AS total_shifts, COUNT(date_bucket_day) AS bucketed_shifts FROM shifts;
