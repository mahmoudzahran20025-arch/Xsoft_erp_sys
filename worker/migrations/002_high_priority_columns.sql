-- ============================================
-- MIGRATION 002: High-Priority Indexes
-- Date: 2026-01-20
-- Priority: 🟡 HIGH
-- Estimated Time: < 1 minute
-- Risk: LOW (indexes only)
-- Affects: attendance, tasks, categories, products, audit_logs
-- ============================================

-- Attendance reporting
CREATE INDEX IF NOT EXISTS idx_attendance_user_date ON attendance(user_id, attendance_date);
CREATE INDEX IF NOT EXISTS idx_attendance_branch_date ON attendance(branch_id, attendance_date);

-- Task filtering
CREATE INDEX IF NOT EXISTS idx_tasks_branch_status ON tasks(branch_id, status);
CREATE INDEX IF NOT EXISTS idx_tasks_assigned_status ON tasks(assigned_to, status);

-- Category + product filtering
CREATE INDEX IF NOT EXISTS idx_categories_parent_id ON categories(parent_id);
CREATE INDEX IF NOT EXISTS idx_categories_active ON categories(active);
CREATE INDEX IF NOT EXISTS idx_products_category_id ON products(category_id);
CREATE INDEX IF NOT EXISTS idx_products_active ON products(active);

-- Audit log retrieval
CREATE INDEX IF NOT EXISTS idx_audit_logs_entity ON audit_logs(entity_type, entity_id);
CREATE INDEX IF NOT EXISTS idx_audit_logs_user ON audit_logs(user_id);

-- ============================================
-- ROLLBACK (if needed):
-- DROP INDEX IF EXISTS idx_audit_logs_user;
-- DROP INDEX IF EXISTS idx_audit_logs_entity;
-- DROP INDEX IF EXISTS idx_products_active;
-- DROP INDEX IF EXISTS idx_products_category_id;
-- DROP INDEX IF EXISTS idx_categories_active;
-- DROP INDEX IF EXISTS idx_categories_parent_id;
-- DROP INDEX IF EXISTS idx_tasks_assigned_status;
-- DROP INDEX IF EXISTS idx_tasks_branch_status;
-- DROP INDEX IF EXISTS idx_attendance_branch_date;
-- DROP INDEX IF EXISTS idx_attendance_user_date;
-- ============================================
