-- ============================================
-- MIGRATION 0006: Inventory Core Foundation
-- Date: 2026-01-26
-- Priority: 🔴 HIGH
-- Affects: inventory_balances, event_groups, inventory_movements
-- ============================================

-- 1. Create event_groups table for atomic sessions
CREATE TABLE IF NOT EXISTS `event_groups` (
	`id` text PRIMARY KEY NOT NULL,
	`type` text NOT NULL,
	`status` text DEFAULT 'pending' NOT NULL,
	`metadata` text,
	`created_by` text NOT NULL,
	`created_at` text NOT NULL,
	FOREIGN KEY (`created_by`) REFERENCES `users`(`id`)
);

-- 2. Create inventory_balances table for O(1) balance lookups
CREATE TABLE IF NOT EXISTS `inventory_balances` (
	`branch_id` text NOT NULL,
	`product_id` text NOT NULL,
	`quantity` real DEFAULT 0 NOT NULL,
	`last_transaction_id` text,
	`last_updated_at` text NOT NULL,
	`version` integer DEFAULT 1 NOT NULL,
	PRIMARY KEY(`branch_id`, `product_id`),
	FOREIGN KEY (`branch_id`) REFERENCES `branches`(`id`),
	FOREIGN KEY (`product_id`) REFERENCES `products`(`id`)
);

CREATE INDEX IF NOT EXISTS `idx_inventory_balances_branch` ON `inventory_balances` (`branch_id`);
CREATE INDEX IF NOT EXISTS `idx_inventory_balances_product` ON `inventory_balances` (`product_id`);

-- 3. Ensure indexes on movements (Found in logs but ensuring safety)
CREATE INDEX IF NOT EXISTS `idx_inventory_movements_product_id` ON `inventory_movements` (`product_id`);
CREATE INDEX IF NOT EXISTS `idx_inventory_movements_branch_id` ON `inventory_movements` (`branch_id`);

-- 4. BACKFILL: Initial Hydration of inventory_balances
-- This calculates the current state from the entire transaction log
INSERT INTO inventory_balances (branch_id, product_id, quantity, last_updated_at, version)
SELECT 
    branch_id, 
    product_id, 
    SUM(quantity) as quantity, 
    CURRENT_TIMESTAMP as last_updated_at,
    1 as version
FROM inventory_movements
GROUP BY branch_id, product_id
ON CONFLICT(branch_id, product_id) DO UPDATE SET
    quantity = excluded.quantity,
    last_updated_at = excluded.last_updated_at;

-- ============================================
-- VERIFICATION:
-- SELECT COUNT(*) FROM inventory_balances;
-- SELECT * FROM inventory_balances LIMIT 5;
-- ============================================
