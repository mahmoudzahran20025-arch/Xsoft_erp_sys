/**
 * Employee Analytics API Routes
 * 
 * تقارير أداء الموظفين:
 * GET /api/employees/:id/report - التقرير الشهري الكامل
 * GET /api/employees/:id/profile - الملف الشخصي
 * GET /api/employees/leaderboard - ترتيب الموظفين
 */

import { Hono } from 'hono';
import { initSQLExecutor } from '../db/sql/executor';
import { getEmployeeAnalyticsRepository } from '../repositories/employee-analytics.repository';
import type { Env } from '../types/env';

const router = new Hono<{ Bindings: Env }>();

// Initialize SQL executor middleware
router.use('*', async (c, next) => {
    initSQLExecutor(c.env.DB);
    await next();
});

// ============================================================================
// EMPLOYEE PROFILE & REPORTS
// ============================================================================

/**
 * GET /api/employees/:id/profile
 * الملف الشخصي للموظف مع إحصائيات سريعة
 */
router.get('/:id/profile', async (c) => {
    try {
        const repo = getEmployeeAnalyticsRepository();
        const employeeId = c.req.param('id');

        const profile = await repo.getEmployeeProfile(employeeId);

        if (!profile) {
            return c.json({
                success: false,
                error: { code: 'NOT_FOUND', message: 'Employee not found' }
            }, 404);
        }

        return c.json({ success: true, data: profile });
    } catch (error) {
        console.error('Error fetching employee profile:', error);
        return c.json({
            success: false,
            error: { code: 'INTERNAL_ERROR', message: 'Failed to fetch profile' }
        }, 500);
    }
});

/**
 * GET /api/employees/:id/report
 * التقرير الشهري الكامل للموظف
 * 
 * Query params:
 * - start_date: YYYY-MM-DD (optional, defaults to current month start)
 * - end_date: YYYY-MM-DD (optional, defaults to current month end)
 */
router.get('/:id/report', async (c) => {
    try {
        const repo = getEmployeeAnalyticsRepository();
        const employeeId = c.req.param('id');
        const url = new URL(c.req.url);

        const startDate = url.searchParams.get('start_date') || undefined;
        const endDate = url.searchParams.get('end_date') || undefined;

        const report = await repo.getFullMonthlyReport(employeeId, startDate, endDate);

        if (!report) {
            return c.json({
                success: false,
                error: { code: 'NOT_FOUND', message: 'Employee not found' }
            }, 404);
        }

        return c.json({
            success: true,
            data: report,
            meta: {
                period: {
                    start_date: startDate || 'current_month_start',
                    end_date: endDate || 'current_month_end'
                }
            }
        });
    } catch (error) {
        console.error('Error fetching employee report:', error);
        return c.json({
            success: false,
            error: { code: 'INTERNAL_ERROR', message: 'Failed to fetch report' }
        }, 500);
    }
});

/**
 * GET /api/employees/:id/top-tasks
 * أعلى 10 مهام منجزة للموظف
 */
router.get('/:id/top-tasks', async (c) => {
    try {
        const repo = getEmployeeAnalyticsRepository();
        const employeeId = c.req.param('id');
        const url = new URL(c.req.url);

        const startDate = url.searchParams.get('start_date') || undefined;
        const endDate = url.searchParams.get('end_date') || undefined;

        const topTasks = await repo.getTopCompletedTasks(employeeId, startDate, endDate);

        return c.json({
            success: true,
            data: topTasks,
            meta: { count: topTasks.length }
        });
    } catch (error) {
        console.error('Error fetching top tasks:', error);
        return c.json({
            success: false,
            error: { code: 'INTERNAL_ERROR', message: 'Failed to fetch top tasks' }
        }, 500);
    }
});

/**
 * GET /api/employees/:id/attendance-summary
 * ملخص الحضور للموظف
 */
router.get('/:id/attendance-summary', async (c) => {
    try {
        const repo = getEmployeeAnalyticsRepository();
        const employeeId = c.req.param('id');
        const url = new URL(c.req.url);

        const startDate = url.searchParams.get('start_date') || undefined;
        const endDate = url.searchParams.get('end_date') || undefined;

        const summary = await repo.getAttendanceSummary(employeeId, startDate, endDate);

        if (!summary) {
            return c.json({
                success: true,
                data: null,
                message: 'No attendance records found for this period'
            });
        }

        return c.json({ success: true, data: summary });
    } catch (error) {
        console.error('Error fetching attendance summary:', error);
        return c.json({
            success: false,
            error: { code: 'INTERNAL_ERROR', message: 'Failed to fetch attendance' }
        }, 500);
    }
});

// ============================================================================
// LEADERBOARD
// ============================================================================

/**
 * GET /api/employees/leaderboard
 * ترتيب الموظفين حسب النقاط
 * 
 * Query params:
 * - start_date: YYYY-MM-DD
 * - end_date: YYYY-MM-DD
 */
router.get('/leaderboard', async (c) => {
    try {
        const repo = getEmployeeAnalyticsRepository();
        const url = new URL(c.req.url);

        const startDate = url.searchParams.get('start_date') || undefined;
        const endDate = url.searchParams.get('end_date') || undefined;

        const leaderboard = await repo.getLeaderboard(startDate, endDate);

        // Add badges
        const withBadges = leaderboard.map((emp, index) => ({
            ...emp,
            badge: index === 0 ? '🥇 Top Performer' :
                index === 1 ? '🥈 Runner-up' :
                    index === 2 ? '🥉 Third Place' : null,
        }));

        return c.json({
            success: true,
            data: withBadges,
            meta: { total_employees: leaderboard.length }
        });
    } catch (error) {
        console.error('Error fetching leaderboard:', error);
        return c.json({
            success: false,
            error: { code: 'INTERNAL_ERROR', message: 'Failed to fetch leaderboard' }
        }, 500);
    }
});

export default router;
