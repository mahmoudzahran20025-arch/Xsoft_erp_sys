-- ============================================
-- MIGRATION 003: Performance Indexes (Operational)
-- Date: 2026-01-20
-- Priority: 🟢 MEDIUM
-- Estimated Time: < 1 minute
-- Risk: LOW (indexes only)
-- Affects: shift_expenses, sale_items, employee_task_entries, documents
-- ============================================

-- Shift expenses
CREATE INDEX IF NOT EXISTS idx_shift_expenses_shift_id ON shift_expenses(shift_id);

-- Sale items
CREATE INDEX IF NOT EXISTS idx_sale_items_sale_id ON sale_items(sale_id);
CREATE INDEX IF NOT EXISTS idx_sale_items_product_id ON sale_items(product_id);

-- Employee task entries
CREATE INDEX IF NOT EXISTS idx_employee_task_entries_employee_time ON employee_task_entries(employee_id, timestamp);
CREATE INDEX IF NOT EXISTS idx_employee_task_entries_branch_time ON employee_task_entries(branch_id, timestamp);

-- Documents workflow
CREATE INDEX IF NOT EXISTS idx_documents_status_branch ON documents(status, branch_id);
CREATE INDEX IF NOT EXISTS idx_documents_date ON documents(document_date);

-- ============================================
-- ROLLBACK (if needed):
-- DROP INDEX IF EXISTS idx_documents_date;
-- DROP INDEX IF EXISTS idx_documents_status_branch;
-- DROP INDEX IF EXISTS idx_employee_task_entries_branch_time;
-- DROP INDEX IF EXISTS idx_employee_task_entries_employee_time;
-- DROP INDEX IF EXISTS idx_sale_items_product_id;
-- DROP INDEX IF EXISTS idx_sale_items_sale_id;
-- DROP INDEX IF EXISTS idx_shift_expenses_shift_id;
-- ============================================
