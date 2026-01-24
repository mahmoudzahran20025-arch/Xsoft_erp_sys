-- ============================================================================
-- TASKS GAMIFICATION MIGRATION
-- ============================================================================
-- Adds gamification columns to tasks table
-- Run: wrangler d1 execute soft-cream-d1 --file=migrations/001_tasks_gamification.sql
-- ============================================================================

-- Add gamification columns (SQLite ALTER TABLE supports one column at a time)
-- ALTER TABLE tasks ADD COLUMN task_type TEXT DEFAULT 'one_time';
-- ALTER TABLE tasks ADD COLUMN task_value INTEGER DEFAULT 70;
-- ALTER TABLE tasks ADD COLUMN actual_points_earned INTEGER;
-- ALTER TABLE tasks ADD COLUMN completion_rate INTEGER;
ALTER TABLE tasks ADD COLUMN completion_time_minutes INTEGER;
ALTER TABLE tasks ADD COLUMN recurrence_pattern TEXT;
ALTER TABLE tasks ADD COLUMN scheduled_date TEXT;
ALTER TABLE tasks ADD COLUMN assigned_at TEXT;
ALTER TABLE tasks ADD COLUMN started_at TEXT;
-- ALTER TABLE tasks ADD COLUMN manager_notes TEXT;
-- ALTER TABLE tasks ADD COLUMN employee_notes TEXT;

-- Performance indexes
CREATE INDEX IF NOT EXISTS idx_tasks_assigned_to ON tasks(assigned_to);
CREATE INDEX IF NOT EXISTS idx_tasks_status ON tasks(status);
CREATE INDEX IF NOT EXISTS idx_tasks_created_by ON tasks(created_by);
CREATE INDEX IF NOT EXISTS idx_tasks_branch_id ON tasks(branch_id);
CREATE INDEX IF NOT EXISTS idx_tasks_due_date ON tasks(due_date);
CREATE INDEX IF NOT EXISTS idx_tasks_scheduled_date ON tasks(scheduled_date);
CREATE INDEX IF NOT EXISTS idx_tasks_task_type ON tasks(task_type);

-- ============================================================================
-- ATTENDANCE SCHEDULING MIGRATION  
-- ============================================================================
-- Adds scheduling and variance columns to attendance table
-- ============================================================================

-- ALTER TABLE attendance ADD COLUMN scheduled_shift TEXT;
-- ALTER TABLE attendance ADD COLUMN scheduled_check_in TEXT;
-- ALTER TABLE attendance ADD COLUMN scheduled_check_out TEXT;
-- ALTER TABLE attendance ADD COLUMN actual_shift TEXT;
-- ALTER TABLE attendance ADD COLUMN delay_minutes INTEGER DEFAULT 0;
-- ALTER TABLE attendance ADD COLUMN early_leave_minutes INTEGER DEFAULT 0;
-- ALTER TABLE attendance ADD COLUMN total_hours_worked REAL;
-- ALTER TABLE attendance ADD COLUMN modification_reason TEXT;
-- ALTER TABLE attendance ADD COLUMN modified_by TEXT;
-- ALTER TABLE attendance ADD COLUMN approved_by TEXT;
-- ALTER TABLE attendance ADD COLUMN approved_at TEXT;

-- Attendance indexes
CREATE INDEX IF NOT EXISTS idx_attendance_employee_id ON attendance(user_id);
CREATE INDEX IF NOT EXISTS idx_attendance_branch_id ON attendance(branch_id);
CREATE INDEX IF NOT EXISTS idx_attendance_date ON attendance(attendance_date);
CREATE INDEX IF NOT EXISTS idx_attendance_status ON attendance(status);
CREATE INDEX IF NOT EXISTS idx_attendance_scheduled_shift ON attendance(scheduled_shift);

-- Composite index for common query pattern
CREATE INDEX IF NOT EXISTS idx_attendance_employee_date ON attendance(user_id, attendance_date);
CREATE INDEX IF NOT EXISTS idx_attendance_branch_date ON attendance(branch_id, attendance_date);

-- ============================================================================
-- SALES & INVENTORY PERFORMANCE INDEXES
-- ============================================================================

CREATE INDEX IF NOT EXISTS idx_sales_branch_id ON sales(branch_id);
CREATE INDEX IF NOT EXISTS idx_sales_created_at ON sales(created_at);
CREATE INDEX IF NOT EXISTS idx_sales_shift_id ON sales(shift_id);

CREATE INDEX IF NOT EXISTS idx_inventory_movements_product_id ON inventory_movements(product_id);
CREATE INDEX IF NOT EXISTS idx_inventory_movements_branch_id ON inventory_movements(branch_id);
CREATE INDEX IF NOT EXISTS idx_inventory_movements_created_at ON inventory_movements(created_at);

-- ============================================================================
-- USERS PERFORMANCE INDEXES
-- ============================================================================

CREATE INDEX IF NOT EXISTS idx_users_branch_id ON users(branch_id);
CREATE INDEX IF NOT EXISTS idx_users_role ON users(role);
CREATE INDEX IF NOT EXISTS idx_users_active ON users(active);
