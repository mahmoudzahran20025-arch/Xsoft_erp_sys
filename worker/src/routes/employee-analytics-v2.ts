/**
 * Employee Analytics Routes
 * 
 * تقارير أداء الموظفين:
 * GET /api/employees/:id/report - التقرير الشهري الكامل
 * GET /api/employees/:id/profile - الملف الشخصي
 * GET /api/employees/:id/top-tasks - أعلى المهام
 * GET /api/employees/leaderboard - ترتيب الموظفين
 */

import { Router } from '../router';
import { Env } from '../types/env';
import { successResponse, ErrorResponses } from '../utils/response';
import { AuthenticatedRequest, requirePermission } from '../middleware';
import { initSQLExecutor } from '../db/sql/executor';
import { getEmployeeAnalyticsRepository } from '../repositories/employee-analytics.repository';

export function registerEmployeeAnalyticsRoutes(router: Router): void {

    /**
     * GET /api/employees/leaderboard
     * ترتيب الموظفين حسب النقاط
     */
    router.get(
        '/api/employees/leaderboard',
        requirePermission('reports.read')(async (request: AuthenticatedRequest, env: Env) => {
            try {
                initSQLExecutor(env.DB);
                const repo = getEmployeeAnalyticsRepository();
                const url = new URL(request.url);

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

                return successResponse(withBadges);
            } catch (error) {
                console.error('Error fetching leaderboard:', error);
                return ErrorResponses.internalError('Failed to fetch leaderboard');
            }
        })
    );

    /**
     * GET /api/employees/:id/profile
     * الملف الشخصي للموظف
     */
    router.get(
        '/api/employees/:id/profile',
        requirePermission('users.read')(async (_request: AuthenticatedRequest, env: Env, params?: Record<string, string>) => {
            try {
                initSQLExecutor(env.DB);
                const repo = getEmployeeAnalyticsRepository();
                const employeeId = params!.id;

                const profile = await repo.getEmployeeProfile(employeeId);

                if (!profile) {
                    return ErrorResponses.notFound('Employee');
                }

                return successResponse(profile);
            } catch (error) {
                console.error('Error fetching employee profile:', error);
                return ErrorResponses.internalError('Failed to fetch profile');
            }
        })
    );

    /**
     * GET /api/employees/:id/report
     * التقرير الشهري الكامل للموظف
     */
    router.get(
        '/api/employees/:id/report',
        requirePermission('reports.read')(async (request: AuthenticatedRequest, env: Env, params?: Record<string, string>) => {
            try {
                initSQLExecutor(env.DB);
                const repo = getEmployeeAnalyticsRepository();
                const employeeId = params!.id;
                const url = new URL(request.url);

                const startDate = url.searchParams.get('start_date') || undefined;
                const endDate = url.searchParams.get('end_date') || undefined;

                const report = await repo.getFullMonthlyReport(employeeId, startDate, endDate);

                if (!report) {
                    return ErrorResponses.notFound('Employee');
                }

                return successResponse(report);
            } catch (error) {
                console.error('Error fetching employee report:', error);
                return ErrorResponses.internalError('Failed to fetch report');
            }
        })
    );

    /**
     * GET /api/employees/:id/top-tasks
     * أعلى 10 مهام منجزة
     */
    router.get(
        '/api/employees/:id/top-tasks',
        requirePermission('tasks.read')(async (request: AuthenticatedRequest, env: Env, params?: Record<string, string>) => {
            try {
                initSQLExecutor(env.DB);
                const repo = getEmployeeAnalyticsRepository();
                const employeeId = params!.id;
                const url = new URL(request.url);

                const startDate = url.searchParams.get('start_date') || undefined;
                const endDate = url.searchParams.get('end_date') || undefined;

                const topTasks = await repo.getTopCompletedTasks(employeeId, startDate, endDate);

                return successResponse(topTasks);
            } catch (error) {
                console.error('Error fetching top tasks:', error);
                return ErrorResponses.internalError('Failed to fetch top tasks');
            }
        })
    );

    /**
     * GET /api/employees/:id/attendance-summary
     * ملخص الحضور للموظف
     */
    router.get(
        '/api/employees/:id/attendance-summary',
        requirePermission('attendance.read')(async (request: AuthenticatedRequest, env: Env, params?: Record<string, string>) => {
            try {
                initSQLExecutor(env.DB);
                const repo = getEmployeeAnalyticsRepository();
                const employeeId = params!.id;
                const url = new URL(request.url);

                const startDate = url.searchParams.get('start_date') || undefined;
                const endDate = url.searchParams.get('end_date') || undefined;

                const summary = await repo.getAttendanceSummary(employeeId, startDate, endDate);

                return successResponse(summary || null);
            } catch (error) {
                console.error('Error fetching attendance summary:', error);
                return ErrorResponses.internalError('Failed to fetch attendance');
            }
        })
    );
}
