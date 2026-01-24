/**
 * Database Reset Route
 * 
 * DANGER: This endpoint completely resets the database.
 * It preserves ONLY the current Admin user, deletes all other data,
 * recreates missing tables, and seeds fresh data.
 * 
 * PROTECTED: Only Admin can execute.
 */

import { Router } from '../router';
import { Env } from '../types/env';
import { successResponse, ErrorResponses } from '../utils/response';
import { requireAuth, AuthenticatedRequest } from '../middleware';
import { initSQLExecutor, getSQLExecutor } from '../db/sql/executor';

export function registerResetDatabaseRoutes(router: Router): void {
    router.post('/api/reset-database', requireAuth(async (request: AuthenticatedRequest, env: Env) => {
        if (request.role !== 'Admin') {
            return ErrorResponses.forbidden('Only Admins can reset database');
        }

        try {
            initSQLExecutor(env.DB);
            const sql = getSQLExecutor();

            // Get admin clerk_id to preserve
            const adminClerkId = request.userId;
            const now = new Date().toISOString();

            console.log(`Starting database reset. Preserving admin: ${adminClerkId}`);

            // ========================================================================
            // STEP 1: Get Admin user info before deleting anything
            // ========================================================================
            const adminResult = await sql.query<any>(`
                SELECT * FROM users WHERE clerk_id = ? LIMIT 1
            `, [adminClerkId]);

            if (adminResult.rows.length === 0) {
                return ErrorResponses.badRequest('Admin user not found in database. Cannot proceed with reset.');
            }

            const admin = adminResult.rows[0];
            console.log(`Found admin: ${admin.id} - ${admin.full_name}`);

            // ========================================================================
            // STEP 2: Disable foreign key constraints for cleanup
            // ========================================================================
            await sql.execute(`PRAGMA foreign_keys = OFF`);
            console.log('Foreign keys disabled');

            // ========================================================================
            // STEP 3: Delete all data (ORDER MATTERS - but FK disabled for safety)
            // ========================================================================
            const deleteOrder = [
                'sale_items',
                'sales',
                'shifts',
                'notifications',
                'audit_logs',
                'document_items',
                'documents',
                'inventory_snapshots',
                'inventory_movements',
                'employee_task_entries',
                'tasks',
                'attendance',
                'employee_schedules',
                'payroll',
                'expense_items',
                'expenses',
                'products',
                'categories',
                'users',  // Delete all users
                'branches',
            ];

            for (const table of deleteOrder) {
                try {
                    await sql.execute(`DELETE FROM ${table}`);
                    console.log(`Cleared table: ${table}`);
                } catch (e: any) {
                    console.log(`Table ${table} error: ${e.message || 'unknown'}, skipping...`);
                }
            }

            // ========================================================================
            // STEP 3: Ensure tables exist (CREATE IF NOT EXISTS)
            // ========================================================================
            await sql.execute(`
                CREATE TABLE IF NOT EXISTS branches (
                    id TEXT PRIMARY KEY,
                    code TEXT NOT NULL UNIQUE,
                    name TEXT NOT NULL,
                    status TEXT NOT NULL DEFAULT 'active',
                    created_at TEXT NOT NULL,
                    updated_at TEXT NOT NULL
                )
            `);

            await sql.execute(`
                CREATE TABLE IF NOT EXISTS users (
                    id TEXT PRIMARY KEY,
                    clerk_id TEXT NOT NULL UNIQUE,
                    email TEXT NOT NULL UNIQUE,
                    full_name TEXT NOT NULL,
                    role TEXT NOT NULL,
                    branch_id TEXT,
                    hourly_rate REAL NOT NULL DEFAULT 0,
                    active INTEGER NOT NULL DEFAULT 1,
                    created_at TEXT NOT NULL,
                    updated_at TEXT NOT NULL,
                    FOREIGN KEY (branch_id) REFERENCES branches(id)
                )
            `);

            await sql.execute(`
                CREATE TABLE IF NOT EXISTS categories (
                    id TEXT PRIMARY KEY,
                    name TEXT NOT NULL,
                    parent_id TEXT,
                    active INTEGER NOT NULL DEFAULT 1,
                    created_at TEXT NOT NULL,
                    updated_at TEXT NOT NULL
                )
            `);

            await sql.execute(`
                CREATE TABLE IF NOT EXISTS products (
                    id TEXT PRIMARY KEY,
                    code TEXT NOT NULL UNIQUE,
                    name TEXT NOT NULL,
                    category_id TEXT,
                    product_type TEXT NOT NULL DEFAULT 'physical',
                    unit TEXT NOT NULL,
                    cost_price REAL NOT NULL DEFAULT 0,
                    selling_price REAL NOT NULL DEFAULT 0,
                    reorder_point REAL DEFAULT 0,
                    tracking_method TEXT NOT NULL DEFAULT 'perpetual',
                    active INTEGER NOT NULL DEFAULT 1,
                    created_at TEXT NOT NULL,
                    updated_at TEXT NOT NULL,
                    FOREIGN KEY (category_id) REFERENCES categories(id)
                )
            `);

            await sql.execute(`
                CREATE TABLE IF NOT EXISTS employee_schedules (
                    id TEXT PRIMARY KEY,
                    user_id TEXT NOT NULL,
                    branch_id TEXT NOT NULL,
                    day_of_week INTEGER NOT NULL,
                    shift_type TEXT,
                    start_time TEXT,
                    end_time TEXT,
                    is_off INTEGER NOT NULL DEFAULT 0,
                    created_at TEXT NOT NULL,
                    updated_at TEXT NOT NULL,
                    FOREIGN KEY (user_id) REFERENCES users(id),
                    FOREIGN KEY (branch_id) REFERENCES branches(id)
                )
            `);

            await sql.execute(`
                CREATE TABLE IF NOT EXISTS attendance (
                    id TEXT PRIMARY KEY,
                    user_id TEXT NOT NULL,
                    branch_id TEXT NOT NULL,
                    attendance_date TEXT NOT NULL,
                    check_in_time TEXT,
                    check_out_time TEXT,
                    work_hours REAL,
                    status TEXT NOT NULL DEFAULT 'present',
                    notes TEXT,
                    manager_notes TEXT,
                    penalty_status TEXT DEFAULT 'none',
                    penalty_amount REAL,
                    reviewed_by TEXT,
                    created_by TEXT,
                    created_at TEXT NOT NULL,
                    updated_at TEXT NOT NULL,
                    FOREIGN KEY (user_id) REFERENCES users(id),
                    FOREIGN KEY (branch_id) REFERENCES branches(id)
                )
            `);

            await sql.execute(`
                CREATE TABLE IF NOT EXISTS tasks (
                    id TEXT PRIMARY KEY,
                    title TEXT NOT NULL,
                    description TEXT,
                    assigned_to TEXT,
                    branch_id TEXT,
                    status TEXT NOT NULL DEFAULT 'pending',
                    priority TEXT NOT NULL DEFAULT 'medium',
                    due_date TEXT,
                    task_value INTEGER DEFAULT 0,
                    actual_points_earned INTEGER DEFAULT 0,
                    completion_rate INTEGER DEFAULT 0,
                    created_by TEXT NOT NULL,
                    created_at TEXT NOT NULL,
                    updated_at TEXT NOT NULL,
                    FOREIGN KEY (assigned_to) REFERENCES users(id),
                    FOREIGN KEY (branch_id) REFERENCES branches(id)
                )
            `);

            await sql.execute(`
                CREATE TABLE IF NOT EXISTS inventory_movements (
                    id TEXT PRIMARY KEY,
                    product_id TEXT NOT NULL,
                    branch_id TEXT NOT NULL,
                    movement_type TEXT NOT NULL,
                    quantity REAL NOT NULL,
                    reference_type TEXT,
                    reference_id TEXT,
                    notes TEXT,
                    created_by TEXT NOT NULL,
                    created_at TEXT NOT NULL,
                    FOREIGN KEY (product_id) REFERENCES products(id),
                    FOREIGN KEY (branch_id) REFERENCES branches(id)
                )
            `);

            await sql.execute(`
                CREATE TABLE IF NOT EXISTS shifts (
                    id TEXT PRIMARY KEY,
                    branch_id TEXT NOT NULL,
                    user_id TEXT NOT NULL,
                    open_time TEXT NOT NULL,
                    close_time TEXT,
                    status TEXT NOT NULL DEFAULT 'open',
                    opening_balance REAL NOT NULL DEFAULT 0,
                    closing_balance REAL,
                    notes TEXT,
                    created_at TEXT NOT NULL,
                    updated_at TEXT NOT NULL,
                    FOREIGN KEY (branch_id) REFERENCES branches(id),
                    FOREIGN KEY (user_id) REFERENCES users(id)
                )
            `);

            await sql.execute(`
                CREATE TABLE IF NOT EXISTS sales (
                    id TEXT PRIMARY KEY,
                    sale_number TEXT NOT NULL UNIQUE,
                    sale_date TEXT NOT NULL,
                    branch_id TEXT NOT NULL,
                    cashier_id TEXT NOT NULL,
                    shift_id TEXT,
                    payment_method TEXT NOT NULL DEFAULT 'cash',
                    cash_amount REAL NOT NULL DEFAULT 0,
                    card_amount REAL NOT NULL DEFAULT 0,
                    total_amount REAL NOT NULL,
                    created_at TEXT NOT NULL,
                    FOREIGN KEY (branch_id) REFERENCES branches(id),
                    FOREIGN KEY (cashier_id) REFERENCES users(id),
                    FOREIGN KEY (shift_id) REFERENCES shifts(id)
                )
            `);

            await sql.execute(`
                CREATE TABLE IF NOT EXISTS sale_items (
                    id TEXT PRIMARY KEY,
                    sale_id TEXT NOT NULL,
                    product_id TEXT NOT NULL,
                    quantity REAL NOT NULL,
                    unit_price REAL NOT NULL,
                    total_price REAL NOT NULL,
                    created_at TEXT NOT NULL,
                    FOREIGN KEY (sale_id) REFERENCES sales(id),
                    FOREIGN KEY (product_id) REFERENCES products(id)
                )
            `);

            await sql.execute(`
                CREATE TABLE IF NOT EXISTS notifications (
                    id TEXT PRIMARY KEY,
                    user_id TEXT NOT NULL,
                    notification_type TEXT NOT NULL,
                    title TEXT NOT NULL,
                    message TEXT,
                    is_read INTEGER NOT NULL DEFAULT 0,
                    created_at TEXT NOT NULL,
                    FOREIGN KEY (user_id) REFERENCES users(id)
                )
            `);

            // ========================================================================
            // STEP 4: Insert Main Branch FIRST (for foreign key)
            // ========================================================================
            await sql.execute(`
                INSERT INTO branches (id, code, name, status, created_at, updated_at) VALUES 
                ('branch_main_001', 'MAIN', 'الفرع الرئيسي - Main Branch', 'active', '${now}', '${now}'),
                ('branch_downtown_001', 'DT01', 'فرع وسط المدينة - Downtown', 'active', '${now}', '${now}'),
                ('branch_mall_001', 'MALL', 'فرع المول - Mall Branch', 'active', '${now}', '${now}')
            `);

            // ========================================================================
            // STEP 5: Re-insert Admin user with main branch
            // ========================================================================
            await sql.execute(`
                INSERT INTO users (id, clerk_id, email, full_name, role, branch_id, hourly_rate, active, created_at, updated_at) 
                VALUES ('${admin.id}', '${admin.clerk_id}', '${admin.email}', '${admin.full_name}', 'Admin', 'branch_main_001', ${admin.hourly_rate || 0}, 1, '${admin.created_at}', '${now}')
            `);
            console.log(`Re-inserted admin: ${admin.id}`);

            // ========================================================================
            // STEP 6: Seed other users
            // ========================================================================
            await sql.execute(`
                INSERT INTO users (id, clerk_id, email, full_name, role, branch_id, hourly_rate, active, created_at, updated_at) VALUES 
                ('user_manager_001', 'clerk_mgr_001', 'manager1@softcream.com', 'أحمد محمد - Ahmed Manager', 'Manager', 'branch_main_001', 50.0, 1, '${now}', '${now}'),
                ('user_manager_002', 'clerk_mgr_002', 'manager2@softcream.com', 'سارة خالد - Sara Manager', 'Manager', 'branch_downtown_001', 50.0, 1, '${now}', '${now}'),
                ('user_cashier_001', 'clerk_cash_001', 'cashier1@softcream.com', 'محمد علي - Mohamed Cashier', 'Cashier', 'branch_main_001', 30.0, 1, '${now}', '${now}'),
                ('user_cashier_002', 'clerk_cash_002', 'cashier2@softcream.com', 'فاطمة أحمد - Fatima Cashier', 'Cashier', 'branch_downtown_001', 30.0, 1, '${now}', '${now}'),
                ('user_staff_001', 'clerk_staff_001', 'staff1@softcream.com', 'عمر حسن - Omar Staff', 'Staff', 'branch_main_001', 25.0, 1, '${now}', '${now}'),
                ('user_staff_002', 'clerk_staff_002', 'staff2@softcream.com', 'نور محمد - Nour Staff', 'Staff', 'branch_main_001', 25.0, 1, '${now}', '${now}'),
                ('user_staff_003', 'clerk_staff_003', 'staff3@softcream.com', 'ياسر عمر - Yasser Staff', 'Staff', 'branch_downtown_001', 25.0, 1, '${now}', '${now}'),
                ('user_staff_004', 'clerk_staff_004', 'staff4@softcream.com', 'ليلى سعيد - Laila Staff', 'Staff', 'branch_downtown_001', 25.0, 1, '${now}', '${now}'),
                ('user_hr_001', 'clerk_hr_001', 'hr@softcream.com', 'خالد إبراهيم - Khaled HR', 'HRManager', 'branch_main_001', 45.0, 1, '${now}', '${now}'),
                ('user_ops_001', 'clerk_ops_001', 'ops@softcream.com', 'منى خليل - Mona Ops', 'OperationsManager', 'branch_main_001', 45.0, 1, '${now}', '${now}')
            `);

            // ========================================================================
            // STEP 7: Categories & Products
            // ========================================================================
            await sql.execute(`
                INSERT INTO categories (id, name, active, created_at, updated_at) VALUES 
                ('cat_raw_001', 'المواد الخام - Raw Materials', 1, '${now}', '${now}'),
                ('cat_finished_001', 'المنتجات النهائية - Finished Products', 1, '${now}', '${now}'),
                ('cat_packaging_001', 'التغليف - Packaging', 1, '${now}', '${now}')
            `);

            await sql.execute(`
                INSERT INTO products (id, code, name, category_id, product_type, unit, cost_price, selling_price, reorder_point, tracking_method, active, created_at, updated_at) VALUES 
                ('prod_milk_001', 'RM-001', 'حليب طازج - Fresh Milk', 'cat_raw_001', 'physical', 'L', 20.0, 0, 50, 'perpetual', 1, '${now}', '${now}'),
                ('prod_sugar_001', 'RM-002', 'سكر - Sugar', 'cat_raw_001', 'physical', 'Kg', 15.0, 0, 30, 'perpetual', 1, '${now}', '${now}'),
                ('prod_cream_001', 'RM-003', 'قشطة - Cream', 'cat_raw_001', 'physical', 'L', 35.0, 0, 20, 'perpetual', 1, '${now}', '${now}'),
                ('prod_vanilla_001', 'FP-001', 'سوفت كريم فانيليا - Vanilla Soft Cream', 'cat_finished_001', 'physical', 'Cone', 15.0, 50.0, 0, 'perpetual', 1, '${now}', '${now}'),
                ('prod_choco_001', 'FP-002', 'سوفت كريم شوكولاتة - Chocolate Soft Cream', 'cat_finished_001', 'physical', 'Cone', 18.0, 55.0, 0, 'perpetual', 1, '${now}', '${now}'),
                ('prod_mix_001', 'FP-003', 'سوفت كريم مكس - Mix Soft Cream', 'cat_finished_001', 'physical', 'Cone', 20.0, 60.0, 0, 'perpetual', 1, '${now}', '${now}'),
                ('prod_sundae_001', 'FP-004', 'صنداي الفراولة - Strawberry Sundae', 'cat_finished_001', 'physical', 'Cup', 25.0, 75.0, 0, 'perpetual', 1, '${now}', '${now}'),
                ('prod_cone_small', 'PK-001', 'كون صغير - Small Cone', 'cat_packaging_001', 'physical', 'Pcs', 0.5, 0, 500, 'perpetual', 1, '${now}', '${now}'),
                ('prod_cone_large', 'PK-002', 'كون كبير - Large Cone', 'cat_packaging_001', 'physical', 'Pcs', 0.8, 0, 300, 'perpetual', 1, '${now}', '${now}')
            `);

            // ========================================================================
            // STEP 8: Tasks (20 tasks)
            // ========================================================================
            const taskTitles = [
                'تنظيف ماكينة الآيسكريم', 'جرد المخزون الصباحي', 'ترتيب الثلاجات',
                'تحضير المكونات', 'تنظيف المحل', 'استلام البضاعة',
                'تحديث الأسعار', 'فحص الجودة', 'إعداد التقرير اليومي',
                'صيانة المعدات', 'تدريب الموظف الجديد', 'مراجعة المبيعات',
                'تجهيز العروض', 'التواصل مع الموردين', 'تحديث القائمة',
                'فحص النظافة', 'ترتيب المستودع', 'تحضير الشيفت',
                'إغلاق الحسابات', 'تقييم الأداء'
            ];
            const scheduleUsers = ['user_staff_001', 'user_staff_002', 'user_staff_003', 'user_staff_004', 'user_cashier_001', 'user_cashier_002'];
            const priorities = ['low', 'medium', 'high', 'urgent'];
            const statuses = ['pending', 'in_progress', 'completed', 'pending'];

            for (let i = 0; i < taskTitles.length; i++) {
                const taskId = `task_seed_${String(i + 1).padStart(3, '0')}`;
                const assignedTo = scheduleUsers[i % scheduleUsers.length];
                const branchId = i % 2 === 0 ? 'branch_main_001' : 'branch_downtown_001';
                const priority = priorities[i % priorities.length];
                const status = statuses[i % statuses.length];
                const dueDate = new Date();
                dueDate.setDate(dueDate.getDate() + (i % 7));
                const dueDateStr = dueDate.toISOString().split('T')[0];

                await sql.execute(`
                    INSERT INTO tasks (id, title, description, assigned_to, branch_id, status, priority, due_date, created_by, created_at, updated_at)
                    VALUES ('${taskId}', '${taskTitles[i]}', 'وصف المهمة ${i + 1}', '${assignedTo}', '${branchId}', '${status}', '${priority}', '${dueDateStr}', '${admin.id}', '${now}', '${now}')
                `);
            }

            // ========================================================================
            // STEP 9: Attendance (Last 7 days)
            // ========================================================================
            for (let dayOffset = 0; dayOffset < 7; dayOffset++) {
                const attendanceDate = new Date();
                attendanceDate.setDate(attendanceDate.getDate() - dayOffset);
                const dateStr = attendanceDate.toISOString().split('T')[0];

                for (let i = 0; i < scheduleUsers.length; i++) {
                    const userId = scheduleUsers[i];
                    const branchId = i % 2 === 0 ? 'branch_main_001' : 'branch_downtown_001';
                    const attId = `att_${dateStr.replace(/-/g, '')}_${userId.split('_')[2]}`;
                    const isLate = Math.random() > 0.7;
                    const checkInHour = isLate ? 9 + Math.floor(Math.random() * 2) : 9;
                    const checkInMin = isLate ? Math.floor(Math.random() * 30) : 0;
                    const checkInTime = `${dateStr}T${String(checkInHour).padStart(2, '0')}:${String(checkInMin).padStart(2, '0')}:00.000Z`;
                    const checkOutTime = `${dateStr}T17:00:00.000Z`;
                    const status = isLate ? 'late' : 'present';
                    const workHours = 8 - (isLate ? (checkInHour - 9 + checkInMin / 60) : 0);

                    await sql.execute(`
                        INSERT INTO attendance (id, user_id, branch_id, attendance_date, check_in_time, check_out_time, work_hours, status, notes, created_by, created_at, updated_at)
                        VALUES ('${attId}', '${userId}', '${branchId}', '${dateStr}', '${checkInTime}', '${checkOutTime}', ${workHours.toFixed(2)}, '${status}', NULL, '${userId}', '${now}', '${now}')
                    `);
                }
            }

            // ========================================================================
            // STEP 10: Inventory Movements
            // ========================================================================
            const inventoryItems = [
                { product: 'prod_milk_001', qty: 100, branch: 'branch_main_001' },
                { product: 'prod_sugar_001', qty: 50, branch: 'branch_main_001' },
                { product: 'prod_cream_001', qty: 30, branch: 'branch_main_001' },
                { product: 'prod_cone_small', qty: 1000, branch: 'branch_main_001' },
                { product: 'prod_cone_large', qty: 500, branch: 'branch_main_001' },
                { product: 'prod_milk_001', qty: 50, branch: 'branch_downtown_001' },
                { product: 'prod_sugar_001', qty: 25, branch: 'branch_downtown_001' },
            ];

            for (let i = 0; i < inventoryItems.length; i++) {
                const item = inventoryItems[i];
                const movId = `inv_seed_${String(i + 1).padStart(3, '0')}`;
                await sql.execute(`
                    INSERT INTO inventory_movements (id, product_id, branch_id, movement_type, quantity, reference_type, reference_id, notes, created_by, created_at)
                    VALUES ('${movId}', '${item.product}', '${item.branch}', 'opening_balance', ${item.qty}, 'seed', 'SEED-001', 'Initial seed data', '${admin.id}', '${now}')
                `);
            }

            // ========================================================================
            // STEP 11: Notifications
            // ========================================================================
            await sql.execute(`
                INSERT INTO notifications (id, user_id, notification_type, title, message, is_read, created_at) VALUES
                ('notif_001', 'user_manager_001', 'task_assigned', 'مهمة جديدة', 'تم تعيين مهمة جديدة لك', 0, '${now}'),
                ('notif_002', 'user_manager_001', 'low_stock', 'تنبيه مخزون', 'المخزون منخفض: حليب طازج', 0, '${now}')
            `);

            // ========================================================================
            // STEP 12: Re-enable foreign keys
            // ========================================================================
            await sql.execute(`PRAGMA foreign_keys = ON`);
            console.log('Foreign keys re-enabled');


            return successResponse({
                message: '✅ Database reset and seeded successfully!',
                preserved_admin: {
                    id: admin.id,
                    email: admin.email,
                    name: admin.full_name
                },
                summary: {
                    branches: 3,
                    users: '10 + Admin',
                    categories: 3,
                    products: 9,
                    tasks: 20,
                    attendance_records: 42,
                    inventory_movements: 7,
                    notifications: 2
                }
            });
        } catch (error) {
            console.error('Reset error:', error);
            return ErrorResponses.internalError(`Failed to reset database: ${error instanceof Error ? error.message : 'Unknown error'}`);
        }
    }));
}
