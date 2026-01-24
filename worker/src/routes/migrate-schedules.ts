import { Router } from '../router';
import { Env } from '../types/env';
import { successResponse, ErrorResponses } from '../utils/response';
import { requireAuth, AuthenticatedRequest } from '../middleware';
import { initSQLExecutor, getSQLExecutor } from '../db/sql/executor';

export function registerMigrationRoutes(router: Router): void {
    router.post('/api/migrate-schedules', requireAuth(async (request: AuthenticatedRequest, env: Env) => {
        if (request.role !== 'Admin') {
            return ErrorResponses.forbidden('Admins only');
        }

        try {
            initSQLExecutor(env.DB);
            const sql = getSQLExecutor();

            // 1. Create employee_schedules table
            await sql.execute(`
                CREATE TABLE IF NOT EXISTS employee_schedules (
                    id TEXT PRIMARY KEY,
                    user_id TEXT NOT NULL REFERENCES users(id),
                    branch_id TEXT NOT NULL REFERENCES branches(id),
                    day_of_week INTEGER NOT NULL,
                    shift_type TEXT NOT NULL,
                    start_time TEXT,
                    end_time TEXT,
                    is_off INTEGER NOT NULL DEFAULT 0,
                    created_at TEXT NOT NULL DEFAULT (datetime('now')),
                    updated_at TEXT NOT NULL DEFAULT (datetime('now'))
                );
            `);

            await sql.execute(`
                CREATE INDEX IF NOT EXISTS idx_employee_schedules_user_day 
                ON employee_schedules(user_id, day_of_week);
            `);

            // 2. Add columns to attendance table (One by one for SQLite)
            const addColumn = async (query: string) => {
                try {
                    await sql.execute(query);
                } catch (e: any) {
                    if (!e.message?.includes('duplicate column name')) {
                        console.warn('Migration warning:', e.message);
                    }
                }
            };

            await addColumn("ALTER TABLE attendance ADD COLUMN manager_notes TEXT");
            await addColumn("ALTER TABLE attendance ADD COLUMN penalty_status TEXT DEFAULT 'none'");
            await addColumn("ALTER TABLE attendance ADD COLUMN penalty_amount REAL");
            await addColumn("ALTER TABLE attendance ADD COLUMN reviewed_by TEXT REFERENCES users(id)");

            return successResponse({ message: 'Migration applied successfully' });
        } catch (error) {
            console.error('Migration error:', error);
            return ErrorResponses.internalError('Failed to apply migration');
        }
    }));
}
