/**
 * Enhanced Seed Route
 * 
 * Comprehensive seed data for testing all system features.
 * Includes: Users, Tasks, Attendance, Sales, Shifts, Schedules, Documents
 * 
 * PROTECTED: Only Admin can execute.
 */

import { Router } from '../router';
import { Env } from '../types/env';
import { successResponse, ErrorResponses } from '../utils/response';
import { requireAuth, AuthenticatedRequest } from '../middleware';
import { initSQLExecutor, getSQLExecutor } from '../db/sql/executor';
import { InventorySeeder } from '../services/inventory-seeder';

export function registerSeedRoutes(router: Router): void {
    router.post('/api/seed', requireAuth(async (request: AuthenticatedRequest, env: Env) => {
        if (request.role !== 'Admin') {
            return ErrorResponses.forbidden('Only Admins can seed database');
        }

        try {
            initSQLExecutor(env.DB);
            const sql = getSQLExecutor();
            const adminUserId = request.dbUserId || request.userId || '';
            const now = new Date().toISOString();

            // ========================================================================
            // 1. BRANCHES (3 branches for multi-branch testing)
            // ========================================================================
            await sql.execute(`
                INSERT INTO branches (id, code, name, status, created_at, updated_at) VALUES 
                ('branch_main_001', 'MAIN', 'الفرع الرئيسي - Main Branch', 'active', '${now}', '${now}'),
                ('branch_downtown_001', 'DT01', 'فرع وسط المدينة - Downtown', 'active', '${now}', '${now}'),
                ('branch_mall_001', 'MALL', 'فرع المول - Mall Branch', 'active', '${now}', '${now}')
                ON CONFLICT(id) DO NOTHING;
            `);

            // ========================================================================
            // 2. USERS (10 users across different roles)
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
                ON CONFLICT(id) DO NOTHING;
            `);

            // ========================================================================
            // 3. CATEGORIES & PRODUCTS (Extended catalog)
            // ========================================================================
            await sql.execute(`
                INSERT INTO categories (id, name, active, created_at, updated_at) VALUES 
                ('cat_raw_001', 'المواد الخام - Raw Materials', 1, '${now}', '${now}'),
                ('cat_finished_001', 'المنتجات النهائية - Finished Products', 1, '${now}', '${now}'),
                ('cat_packaging_001', 'التغليف - Packaging', 1, '${now}', '${now}')
                ON CONFLICT(id) DO NOTHING;
            `);

            await sql.execute(`
                INSERT INTO products (id, code, name, category_id, product_type, unit, cost_price, selling_price, reorder_point, tracking_method, active, created_at, updated_at) VALUES 
                ('prod_milk_001', 'RM-001', 'حليب طازج - Fresh Milk', 'cat_raw_001', 'physical', 'L', 20.0, 0, 50, 'perpetual', 1, '${now}', '${now}'),
                ('prod_sugar_001', 'RM-002', 'سكر - Sugar', 'cat_raw_001', 'physical', 'Kg', 15.0, 0, 30, 'perpetual', 1, '${now}', '${now}'),
                ('prod_cream_001', 'RM-003', 'قشطة - Cream', 'cat_raw_001', 'physical', 'L', 35.0, 0, 20, 'perpetual', 1, '${now}', '${now}'),
                ('prod_vanilla_ext', 'RM-004', 'خلاصة الفانيليا - Vanilla Extract', 'cat_raw_001', 'physical', 'L', 120.0, 0, 5, 'perpetual', 1, '${now}', '${now}'),
                ('prod_choco_syrup', 'RM-005', 'شراب الشوكولاتة - Chocolate Syrup', 'cat_raw_001', 'physical', 'L', 45.0, 0, 10, 'perpetual', 1, '${now}', '${now}'),
                ('prod_vanilla_001', 'FP-001', 'سوفت كريم فانيليا - Vanilla Soft Cream', 'cat_finished_001', 'physical', 'Cone', 15.0, 50.0, 0, 'perpetual', 1, '${now}', '${now}'),
                ('prod_choco_001', 'FP-002', 'سوفت كريم شوكولاتة - Chocolate Soft Cream', 'cat_finished_001', 'physical', 'Cone', 18.0, 55.0, 0, 'perpetual', 1, '${now}', '${now}'),
                ('prod_mix_001', 'FP-003', 'سوفت كريم مكس - Mix Soft Cream', 'cat_finished_001', 'physical', 'Cone', 20.0, 60.0, 0, 'perpetual', 1, '${now}', '${now}'),
                ('prod_sundae_001', 'FP-004', 'صنداي الفراولة - Strawberry Sundae', 'cat_finished_001', 'physical', 'Cup', 25.0, 75.0, 0, 'perpetual', 1, '${now}', '${now}'),
                ('prod_waffle_001', 'FP-005', 'وافل بالآيسكريم - Waffle with Ice Cream', 'cat_finished_001', 'physical', 'Plate', 30.0, 95.0, 0, 'perpetual', 1, '${now}', '${now}'),
                ('prod_cone_small', 'PK-001', 'كون صغير - Small Cone', 'cat_packaging_001', 'physical', 'Pcs', 0.5, 0, 500, 'perpetual', 1, '${now}', '${now}'),
                ('prod_cone_large', 'PK-002', 'كون كبير - Large Cone', 'cat_packaging_001', 'physical', 'Pcs', 0.8, 0, 300, 'perpetual', 1, '${now}', '${now}'),
                ('prod_cup_001', 'PK-003', 'كوب تقديم - Serving Cup', 'cat_packaging_001', 'physical', 'Pcs', 1.0, 0, 200, 'perpetual', 1, '${now}', '${now}')
                ON CONFLICT(id) DO NOTHING;
            `);

            // ========================================================================
            // 4. EMPLOYEE SCHEDULES (Weekly templates)
            // ========================================================================
            const scheduleUsers = ['user_staff_001', 'user_staff_002', 'user_staff_003', 'user_staff_004', 'user_cashier_001', 'user_cashier_002'];
            const shiftTypes = ['morning', 'evening', 'morning', 'evening', 'morning', 'evening'];

            for (let i = 0; i < scheduleUsers.length; i++) {
                const userId = scheduleUsers[i];
                const shiftType = shiftTypes[i];
                const branchId = i < 4 ? (i % 2 === 0 ? 'branch_main_001' : 'branch_downtown_001') : (i === 4 ? 'branch_main_001' : 'branch_downtown_001');

                for (let day = 0; day <= 5; day++) { // Sunday to Friday (work days)
                    const schedId = `sched_${userId.split('_')[1]}_${day}`;
                    const startTime = shiftType === 'morning' ? '09:00' : '14:00';
                    const endTime = shiftType === 'morning' ? '17:00' : '22:00';

                    await sql.execute(`
                        INSERT INTO employee_schedules (id, user_id, branch_id, day_of_week, shift_type, start_time, end_time, is_off, created_at, updated_at)
                        VALUES ('${schedId}', '${userId}', '${branchId}', ${day}, '${shiftType}', '${startTime}', '${endTime}', 0, '${now}', '${now}')
                        ON CONFLICT(id) DO NOTHING;
                    `);
                }
                // Saturday off
                await sql.execute(`
                    INSERT INTO employee_schedules (id, user_id, branch_id, day_of_week, shift_type, start_time, end_time, is_off, created_at, updated_at)
                    VALUES ('sched_${userId.split('_')[1]}_6', '${userId}', '${branchId}', 6, 'off', NULL, NULL, 1, '${now}', '${now}')
                    ON CONFLICT(id) DO NOTHING;
                `);
            }

            // ========================================================================
            // 5. TASKS (20 tasks for gamification testing)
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
                    VALUES ('${taskId}', '${taskTitles[i]}', 'وصف المهمة ${i + 1}', '${assignedTo}', '${branchId}', '${status}', '${priority}', '${dueDateStr}', '${adminUserId}', '${now}', '${now}')
                    ON CONFLICT(id) DO NOTHING;
                `);
            }

            // ========================================================================
            // 6. ATTENDANCE (Last 7 days for multiple employees)
            // ========================================================================
            for (let dayOffset = 0; dayOffset < 7; dayOffset++) {
                const attendanceDate = new Date();
                attendanceDate.setDate(attendanceDate.getDate() - dayOffset);
                const dateStr = attendanceDate.toISOString().split('T')[0];

                for (let i = 0; i < scheduleUsers.length; i++) {
                    const userId = scheduleUsers[i];
                    const branchId = i % 2 === 0 ? 'branch_main_001' : 'branch_downtown_001';
                    const attId = `att_${dateStr.replace(/-/g, '')}_${userId.split('_')[1]}`;

                    // Simulate some variance (late arrivals, etc.)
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
                        ON CONFLICT(id) DO NOTHING;
                    `);
                }
            }

            // ========================================================================
            // 7. SHIFTS & SALES (Realistic POS data)
            // ========================================================================
            for (let dayOffset = 0; dayOffset < 5; dayOffset++) {
                const shiftDate = new Date();
                shiftDate.setDate(shiftDate.getDate() - dayOffset);
                const dateStr = shiftDate.toISOString().split('T')[0];

                // Morning shift
                const morningShiftId = `shift_${dateStr.replace(/-/g, '')}_morning`;
                await sql.execute(`
                    INSERT INTO shifts (id, branch_id, user_id, open_time, close_time, status, opening_balance, closing_balance, notes, created_at, updated_at)
                    VALUES ('${morningShiftId}', 'branch_main_001', 'user_cashier_001', '${dateStr}T09:00:00.000Z', '${dateStr}T17:00:00.000Z', 'closed', 500.0, 2500.0, 'Morning shift', '${now}', '${now}')
                    ON CONFLICT(id) DO NOTHING;
                `);

                // Generate 5-10 sales per shift
                const numSales = 5 + Math.floor(Math.random() * 6);
                for (let s = 0; s < numSales; s++) {
                    const saleId = `sale_${dateStr.replace(/-/g, '')}_${String(s + 1).padStart(3, '0')}`;
                    const saleNumber = `SAL-${dateStr.replace(/-/g, '')}-${String(s + 1).padStart(4, '0')}`;
                    const totalAmount = 50 + Math.floor(Math.random() * 200);
                    const paymentMethod = Math.random() > 0.5 ? 'cash' : 'card';
                    const cashAmount = paymentMethod === 'cash' ? totalAmount : 0;
                    const cardAmount = paymentMethod === 'card' ? totalAmount : 0;

                    await sql.execute(`
                        INSERT INTO sales (id, sale_number, sale_date, branch_id, cashier_id, shift_id, payment_method, cash_amount, card_amount, total_amount, created_at)
                        VALUES ('${saleId}', '${saleNumber}', '${dateStr}', 'branch_main_001', 'user_cashier_001', '${morningShiftId}', '${paymentMethod}', ${cashAmount}, ${cardAmount}, ${totalAmount}, '${now}')
                        ON CONFLICT(id) DO NOTHING;
                    `);

                    // Sale items
                    const products = ['prod_vanilla_001', 'prod_choco_001', 'prod_mix_001', 'prod_sundae_001'];
                    const prices = [50, 55, 60, 75];
                    const qty = 1 + Math.floor(Math.random() * 3);
                    const prodIdx = s % products.length;
                    const itemId = `sale_item_${saleId}_001`;

                    await sql.execute(`
                        INSERT INTO sale_items (id, sale_id, product_id, quantity, unit_price, total_price, created_at)
                        VALUES ('${itemId}', '${saleId}', '${products[prodIdx]}', ${qty}, ${prices[prodIdx]}, ${qty * prices[prodIdx]}, '${now}')
                        ON CONFLICT(id) DO NOTHING;
                    `);
                }
            }

            // ========================================================================
            // 8. INVENTORY MOVEMENTS (Opening balances)
            // ========================================================================
            const inventoryItems = [
                { product: 'prod_milk_001', qty: 100, branch: 'branch_main_001' },
                { product: 'prod_sugar_001', qty: 50, branch: 'branch_main_001' },
                { product: 'prod_cream_001', qty: 30, branch: 'branch_main_001' },
                { product: 'prod_vanilla_ext', qty: 10, branch: 'branch_main_001' },
                { product: 'prod_choco_syrup', qty: 15, branch: 'branch_main_001' },
                { product: 'prod_cone_small', qty: 1000, branch: 'branch_main_001' },
                { product: 'prod_cone_large', qty: 500, branch: 'branch_main_001' },
                { product: 'prod_cup_001', qty: 300, branch: 'branch_main_001' },
                { product: 'prod_milk_001', qty: 50, branch: 'branch_downtown_001' },
                { product: 'prod_sugar_001', qty: 25, branch: 'branch_downtown_001' },
                { product: 'prod_cream_001', qty: 15, branch: 'branch_downtown_001' },
                { product: 'prod_cone_small', qty: 500, branch: 'branch_downtown_001' },
            ];

            for (let i = 0; i < inventoryItems.length; i++) {
                const item = inventoryItems[i];
                const movId = `inv_seed_${String(i + 1).padStart(3, '0')}`;

                await sql.execute(`
                    INSERT INTO inventory_movements (id, product_id, branch_id, movement_type, quantity, reference_type, reference_id, notes, created_by, created_at)
                    VALUES ('${movId}', '${item.product}', '${item.branch}', 'opening_balance', ${item.qty}, 'seed', 'SEED-001', 'Initial seed data', '${adminUserId}', '${now}')
                    ON CONFLICT(id) DO NOTHING;
                `);
            }

            // ========================================================================
            // 9. NOTIFICATIONS (Sample alerts)
            // ========================================================================
            await sql.execute(`
                INSERT INTO notifications (id, user_id, notification_type, title, message, is_read, created_at) VALUES
                ('notif_001', 'user_manager_001', 'task_assigned', 'مهمة جديدة', 'تم تعيين مهمة جديدة لك', 0, '${now}'),
                ('notif_002', 'user_manager_001', 'low_stock', 'تنبيه مخزون', 'المخزون منخفض: حليب طازج', 0, '${now}'),
                ('notif_003', 'user_hr_001', 'variance_alert', 'تنبيه تأخير', 'تم رصد تأخير في حضور موظف', 0, '${now}')
                ON CONFLICT(id) DO NOTHING;
            `);

            return successResponse({
                message: 'Enhanced seed data executed successfully',
                summary: {
                    branches: 3,
                    users: 10,
                    categories: 3,
                    products: 13,
                    schedules: 42,
                    tasks: 20,
                    attendance_records: 42,
                    shifts: 5,
                    sales: '25-50',
                    inventory_movements: 12,
                    notifications: 3
                }
            });
        } catch (error) {
            console.error('Seed error:', error);
            return ErrorResponses.internalError(`Failed to seed database: ${error instanceof Error ? error.message : 'Unknown error'}`);
        }
    }));

    router.post('/api/seed/inventory', async (request: any, _env: Env) => {
        // TEMP: Auth disabled for manual seeding
        /*
        if (request.role !== 'Admin') {
            return ErrorResponses.forbidden('Only Admins can seed database');
        }
        */

        try {
            const branchId = request.branchId || 'branch_main_001';
            // Use a valid existing user ID from the main seed
            const adminUserId = request.dbUserId || request.userId || 'user_manager_001';

            const result = await InventorySeeder.seedRealData(branchId, adminUserId);

            return successResponse({
                message: 'Real inventory data seeded successfully',
                summary: result
            });
        } catch (error) {
            console.error('Inventory Seed error:', error);
            return ErrorResponses.internalError(`Failed to seed inventory: ${error instanceof Error ? error.message : 'Unknown error'}`);
        }
    });
}
