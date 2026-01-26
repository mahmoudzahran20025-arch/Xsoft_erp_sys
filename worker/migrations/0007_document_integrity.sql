-- ============================================
-- MIGRATION 0007: Document Integrity & Linkage
-- Date: 2026-01-26
-- Priority: 🔴 HIGH
-- Affects: documents, inventory_movements
-- ============================================

-- 1. Add posted_at to documents for physical execution tracking
-- SQLite does not support IF NOT EXISTS for ADD COLUMN, so we must be careful or handle errors in application code if re-run.
-- However, standard practice for these migrations is to assume they run once on a state that doesn't have them.
-- [ALREADY APPLIED IN PREVIOUS STATE] ALTER TABLE `documents` ADD COLUMN `posted_at` text;

-- 2. Add event_group_id to inventory_movements for compound operation tracking
ALTER TABLE `inventory_movements` ADD COLUMN `event_group_id` text REFERENCES `event_groups`(`id`);

-- 3. Create index for event_group_id
CREATE INDEX IF NOT EXISTS `idx_inventory_movements_event_group` ON `inventory_movements` (`event_group_id`);

-- ============================================
-- VERIFICATION:
-- PRAGMA table_info(documents); -- Should show posted_at
-- PRAGMA table_info(inventory_movements); -- Should show event_group_id
-- ============================================
