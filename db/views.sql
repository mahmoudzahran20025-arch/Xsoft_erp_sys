-- ============================================================================
-- DATABASE VIEWS
-- ============================================================================
-- This file contains SQL views that should be created after migrations
-- Run this file using: wrangler d1 execute <database-name> --file=db/views.sql

-- Drop view if exists (for re-creation)
DROP VIEW IF EXISTS current_inventory_balances;

-- Current Inventory Balances View
-- Calculates real-time inventory balances from inventory_movements table
-- This implements the Single Source of Truth principle
-- Requirements: 4.5, 4.6
CREATE VIEW current_inventory_balances AS
SELECT
  product_id,
  branch_id,
  SUM(quantity) as current_balance,
  MAX(created_at) as last_movement_at
FROM inventory_movements
GROUP BY product_id, branch_id;
