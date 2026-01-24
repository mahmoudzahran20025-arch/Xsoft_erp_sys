/**
 * Database Diagnostics Route
 * 
 * Shows the state of all tables in the database.
 * Helps debug reset/seed issues.
 */

import { Router } from '../router';
import { Env } from '../types/env';
import { successResponse, ErrorResponses } from '../utils/response';
import { requireAuth, AuthenticatedRequest } from '../middleware';
import { initSQLExecutor, getSQLExecutor } from '../db/sql/executor';

export function registerDiagnosticsRoutes(router: Router): void {
    router.get('/api/diagnostics/tables', requireAuth(async (request: AuthenticatedRequest, env: Env) => {
        if (request.role !== 'Admin') {
            return ErrorResponses.forbidden('Only Admins can view diagnostics');
        }

        try {
            initSQLExecutor(env.DB);
            const sql = getSQLExecutor();

            const tables = [
                'branches',
                'users',
                'categories',
                'products',
                'inventory_movements',
                'tasks',
                'attendance',
                'employee_schedules',
                'shifts',
                'sales',
                'sale_items',
                'notifications',
                'audit_logs',
                'documents',
                'document_items',
            ];

            const results: Record<string, any> = {};

            for (const table of tables) {
                try {
                    const countResult = await sql.query<{ count: number }>(`SELECT COUNT(*) as count FROM ${table}`);
                    const count = countResult.rows[0]?.count || 0;

                    // Get sample data (first 3 rows)
                    let sample: any[] = [];
                    if (count > 0) {
                        const sampleResult = await sql.query<any>(`SELECT * FROM ${table} LIMIT 3`);
                        sample = sampleResult.rows;
                    }

                    results[table] = {
                        exists: true,
                        count,
                        sample
                    };
                } catch (e: any) {
                    results[table] = {
                        exists: false,
                        error: e.message || 'Unknown error'
                    };
                }
            }

            // Also check schema for columns
            const schemaResults: Record<string, any> = {};
            for (const table of ['attendance', 'tasks', 'users']) {
                try {
                    const schemaResult = await sql.query<any>(`PRAGMA table_info(${table})`);
                    schemaResults[table] = schemaResult.rows.map((r: any) => r.name);
                } catch (e: any) {
                    schemaResults[table] = { error: e.message };
                }
            }

            return successResponse({
                tables: results,
                schemas: schemaResults,
                timestamp: new Date().toISOString()
            });
        } catch (error) {
            console.error('Diagnostics error:', error);
            return ErrorResponses.internalError(`Diagnostics failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
        }
    }));
}
