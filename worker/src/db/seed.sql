-- Disable foreign key constraints for cleanup
PRAGMA foreign_keys = OFF;

-- Clean existing data
DELETE FROM tasks;
DELETE FROM attendance;
DELETE FROM employee_schedules;
DELETE FROM inventory_movements;
DELETE FROM notifications;
DELETE FROM sale_items;
DELETE FROM sales;
DELETE FROM shifts;
DELETE FROM products;
DELETE FROM categories;

-- Keep only the real admin user (mahmoud)
DELETE FROM users WHERE id NOT IN ('user_mahmoud_admin');

-- Keep only 3 branches
DELETE FROM branches WHERE id NOT IN ('branch_main_001', 'branch_downtown_001', 'branch_mall_001');

-- Insert branches if missing (using ISO 8601 strings)
INSERT OR IGNORE INTO branches (id, code, name, status, created_at, updated_at) VALUES 
('branch_main_001', 'MAIN', 'Main Branch', 'active', strftime('%Y-%m-%dT%H:%M:%SZ', 'now'), strftime('%Y-%m-%dT%H:%M:%SZ', 'now')),
('branch_downtown_001', 'DT01', 'Downtown Branch', 'active', strftime('%Y-%m-%dT%H:%M:%SZ', 'now'), strftime('%Y-%m-%dT%H:%M:%SZ', 'now')),
('branch_mall_001', 'MALL', 'Mall Branch', 'active', strftime('%Y-%m-%dT%H:%M:%SZ', 'now'), strftime('%Y-%m-%dT%H:%M:%SZ', 'now'));

-- Insert categories
INSERT OR IGNORE INTO categories (id, name, active, created_at, updated_at) VALUES 
('cat_raw_001', 'Raw Materials', 1, strftime('%Y-%m-%dT%H:%M:%SZ', 'now'), strftime('%Y-%m-%dT%H:%M:%SZ', 'now')),
('cat_finished_001', 'Finished Products', 1, strftime('%Y-%m-%dT%H:%M:%SZ', 'now'), strftime('%Y-%m-%dT%H:%M:%SZ', 'now')),
('cat_packaging_001', 'Packaging', 1, strftime('%Y-%m-%dT%H:%M:%SZ', 'now'), strftime('%Y-%m-%dT%H:%M:%SZ', 'now'));

-- Insert products
INSERT OR IGNORE INTO products (id, code, name, category_id, product_type, unit, cost_price, selling_price, reorder_point, tracking_method, active, created_at, updated_at) VALUES 
('prod_milk_001', 'RM-001', 'Fresh Milk', 'cat_raw_001', 'physical', 'L', 20.0, 0, 50, 'perpetual', 1, strftime('%Y-%m-%dT%H:%M:%SZ', 'now'), strftime('%Y-%m-%dT%H:%M:%SZ', 'now')),
('prod_sugar_001', 'RM-002', 'Sugar', 'cat_raw_001', 'physical', 'Kg', 15.0, 0, 30, 'perpetual', 1, strftime('%Y-%m-%dT%H:%M:%SZ', 'now'), strftime('%Y-%m-%dT%H:%M:%SZ', 'now')),
('prod_cream_001', 'RM-003', 'Cream', 'cat_raw_001', 'physical', 'L', 35.0, 0, 20, 'perpetual', 1, strftime('%Y-%m-%dT%H:%M:%SZ', 'now'), strftime('%Y-%m-%dT%H:%M:%SZ', 'now')),
('prod_vanilla_001', 'FP-001', 'Vanilla Soft Cream', 'cat_finished_001', 'physical', 'Cone', 15.0, 50.0, 0, 'perpetual', 1, strftime('%Y-%m-%dT%H:%M:%SZ', 'now'), strftime('%Y-%m-%dT%H:%M:%SZ', 'now')),
('prod_choco_001', 'FP-002', 'Chocolate Soft Cream', 'cat_finished_001', 'physical', 'Cone', 18.0, 55.0, 0, 'perpetual', 1, strftime('%Y-%m-%dT%H:%M:%SZ', 'now'), strftime('%Y-%m-%dT%H:%M:%SZ', 'now')),
('prod_mix_001', 'FP-003', 'Mix Soft Cream', 'cat_finished_001', 'physical', 'Cone', 20.0, 60.0, 0, 'perpetual', 1, strftime('%Y-%m-%dT%H:%M:%SZ', 'now'), strftime('%Y-%m-%dT%H:%M:%SZ', 'now')),
('prod_cone_small', 'PK-001', 'Small Cone', 'cat_packaging_001', 'physical', 'Pcs', 0.5, 0, 500, 'perpetual', 1, strftime('%Y-%m-%dT%H:%M:%SZ', 'now'), strftime('%Y-%m-%dT%H:%M:%SZ', 'now'));

-- Insert seed users (With hourly_rate)
INSERT OR IGNORE INTO users (id, clerk_id, email, full_name, role, branch_id, hourly_rate, active, created_at, updated_at) VALUES 
('user_manager_001', 'clerk_mgr_001', 'manager1@softcream.test', 'Ahmed Manager', 'Manager', 'branch_main_001', 50.0, 1, strftime('%Y-%m-%dT%H:%M:%SZ', 'now'), strftime('%Y-%m-%dT%H:%M:%SZ', 'now')),
('user_cashier_001', 'clerk_cash_001', 'cashier1@softcream.test', 'Mohamed Cashier', 'Cashier', 'branch_main_001', 30.0, 1, strftime('%Y-%m-%dT%H:%M:%SZ', 'now'), strftime('%Y-%m-%dT%H:%M:%SZ', 'now')),
('user_staff_001', 'clerk_staff_001', 'staff1@softcream.test', 'Omar Staff', 'Staff', 'branch_main_001', 25.0, 1, strftime('%Y-%m-%dT%H:%M:%SZ', 'now'), strftime('%Y-%m-%dT%H:%M:%SZ', 'now')),
('user_staff_002', 'clerk_staff_002', 'staff2@softcream.test', 'Nour Staff', 'Staff', 'branch_downtown_001', 25.0, 1, strftime('%Y-%m-%dT%H:%M:%SZ', 'now'), strftime('%Y-%m-%dT%H:%M:%SZ', 'now'));

-- Insert tasks (ISO 8601 strings)
INSERT OR IGNORE INTO tasks (id, title, description, assigned_to, branch_id, status, priority, due_date, task_type, task_value, created_by, created_at, updated_at) VALUES 
('task_001', 'Clean Ice Cream Machine', 'Daily cleaning task', 'user_staff_001', 'branch_main_001', 'pending', 'high', strftime('%Y-%m-%dT%H:%M:%SZ', 'now', '+1 day'), 'one_time', 80, 'user_mahmoud_admin', strftime('%Y-%m-%dT%H:%M:%SZ', 'now'), strftime('%Y-%m-%dT%H:%M:%SZ', 'now')),
('task_002', 'Morning Inventory Count', 'Count all raw materials', 'user_staff_001', 'branch_main_001', 'pending', 'medium', strftime('%Y-%m-%dT%H:%M:%SZ', 'now'), 'one_time', 60, 'user_mahmoud_admin', strftime('%Y-%m-%dT%H:%M:%SZ', 'now'), strftime('%Y-%m-%dT%H:%M:%SZ', 'now')),
('task_003', 'Prepare Ingredients', 'Prepare for afternoon rush', 'user_staff_002', 'branch_downtown_001', 'in_progress', 'high', strftime('%Y-%m-%dT%H:%M:%SZ', 'now'), 'one_time', 70, 'user_mahmoud_admin', strftime('%Y-%m-%dT%H:%M:%SZ', 'now'), strftime('%Y-%m-%dT%H:%M:%SZ', 'now')),
('task_004', 'Clean Store', 'End of day cleaning', 'user_staff_001', 'branch_main_001', 'completed', 'medium', strftime('%Y-%m-%dT%H:%M:%SZ', 'now', '-1 day'), 'one_time', 50, 'user_mahmoud_admin', strftime('%Y-%m-%dT%H:%M:%SZ', 'now'), strftime('%Y-%m-%dT%H:%M:%SZ', 'now')),
('task_005', 'Receive Delivery', 'Receive milk delivery', 'user_cashier_001', 'branch_main_001', 'pending', 'urgent', strftime('%Y-%m-%dT%H:%M:%SZ', 'now'), 'one_time', 90, 'user_mahmoud_admin', strftime('%Y-%m-%dT%H:%M:%SZ', 'now'), strftime('%Y-%m-%dT%H:%M:%SZ', 'now'));

-- Insert attendance (ISO 8601 strings)
INSERT OR IGNORE INTO attendance (id, user_id, branch_id, attendance_date, check_in_time, check_out_time, work_hours, status, created_by, created_at, updated_at) VALUES 
('att_001', 'user_staff_001', 'branch_main_001', strftime('%Y-%m-%d', 'now'), strftime('%Y-%m-%dT%H:%M:%SZ', 'now', '-8 hours'), strftime('%Y-%m-%dT%H:%M:%SZ', 'now'), 8.0, 'present', 'user_staff_001', strftime('%Y-%m-%dT%H:%M:%SZ', 'now'), strftime('%Y-%m-%dT%H:%M:%SZ', 'now')),
('att_002', 'user_staff_002', 'branch_downtown_001', strftime('%Y-%m-%d', 'now'), strftime('%Y-%m-%dT%H:%M:%SZ', 'now', '-7 hours'), strftime('%Y-%m-%dT%H:%M:%SZ', 'now'), 7.0, 'late', 'user_staff_002', strftime('%Y-%m-%dT%H:%M:%SZ', 'now'), strftime('%Y-%m-%dT%H:%M:%SZ', 'now')),
('att_003', 'user_cashier_001', 'branch_main_001', strftime('%Y-%m-%d', 'now'), strftime('%Y-%m-%dT%H:%M:%SZ', 'now', '-8 hours'), strftime('%Y-%m-%dT%H:%M:%SZ', 'now'), 8.0, 'present', 'user_cashier_001', strftime('%Y-%m-%dT%H:%M:%SZ', 'now'), strftime('%Y-%m-%dT%H:%M:%SZ', 'now'));

-- Insert inventory movements
INSERT OR IGNORE INTO inventory_movements (id, product_id, branch_id, movement_type, quantity, reference_type, notes, created_by, created_at) VALUES 
('inv_001', 'prod_milk_001', 'branch_main_001', 'opening_balance', 100, 'seed', 'Initial stock', 'user_mahmoud_admin', strftime('%Y-%m-%dT%H:%M:%SZ', 'now')),
('inv_002', 'prod_sugar_001', 'branch_main_001', 'opening_balance', 50, 'seed', 'Initial stock', 'user_mahmoud_admin', strftime('%Y-%m-%dT%H:%M:%SZ', 'now')),
('inv_003', 'prod_cream_001', 'branch_main_001', 'opening_balance', 30, 'seed', 'Initial stock', 'user_mahmoud_admin', strftime('%Y-%m-%dT%H:%M:%SZ', 'now'));

-- Re-enable foreign key constraints
PRAGMA foreign_keys = ON;
