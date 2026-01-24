
import { Router } from '../router';
import { Env } from '../types/env';
import { successResponse, ErrorResponses } from '../utils/response';
import { requireAuth, AuthenticatedRequest } from '../middleware';
import { initSQLExecutor } from '../db/sql/executor';
import { EmployeeScheduleRepository } from '../repositories/employee-schedule.repository';
import * as attendanceService from '../services/attendance';

export function registerAttendanceRoutesV2(router: Router): void {
    const scheduleRepo = new EmployeeScheduleRepository();

    // 1. Get Weekly Schedule (Combined: Template + Actual)
    router.get('/api/attendance/schedule', requireAuth(async (request: AuthenticatedRequest, env: Env) => {
        initSQLExecutor(env.DB);

        const url = new URL(request.url);
        const userId = url.searchParams.get('user_id') || request.userId;
        const weekStartStr = url.searchParams.get('week_start'); // YYYY-MM-DD

        if (!userId) {
            return ErrorResponses.badRequest('User ID is required');
        }

        try {
            // Get Schedule Template
            const templates = await scheduleRepo.findByUserId(userId);

            // Get Actual Attendance for the week if weekStart is provided
            let actualAttendance: any[] = [];
            if (weekStartStr) {
                const start = new Date(weekStartStr);
                const end = new Date(start);
                end.setDate(end.getDate() + 6);

                const result = await attendanceService.list(env, {
                    user_id: userId,
                    start_date: start,
                    end_date: end,
                    limit: 7
                });
                actualAttendance = result.data;
            }

            return successResponse({
                template: templates,
                actual: actualAttendance
            });
        } catch (error: any) {
            console.error('Get schedule error:', error);
            return ErrorResponses.internalError(error.message);
        }
    }));

    // 2. Update Weekly Schedule Template (Manager Only)
    router.post('/api/attendance/schedule/template', requireAuth(async (request: AuthenticatedRequest, env: Env) => {
        const allowedRoles = ['Admin', 'Manager', 'OperationsManager', 'HRManager'];
        if (!allowedRoles.includes(request.role as string)) {
            return ErrorResponses.forbidden('Insufficient permissions');
        }

        try {
            initSQLExecutor(env.DB);
            const body = await request.json() as { user_id: string, schedules: any[] };
            const { user_id, schedules } = body;

            if (!user_id || !Array.isArray(schedules)) {
                return ErrorResponses.badRequest('Invalid input');
            }

            for (const sched of schedules) {
                await scheduleRepo.upsert({
                    user_id: user_id,
                    branch_id: (request as any).branchId || 'branch_main_001', // Fallback or strictly require branch
                    day_of_week: sched.day_of_week,
                    shift_type: sched.shift_type,
                    start_time: sched.start_time,
                    end_time: sched.end_time,
                    is_off: sched.is_off
                });
            }

            return successResponse({ message: 'Schedule updated successfully' });
        } catch (error: any) {
            console.error('Update schedule error:', error);
            return ErrorResponses.internalError(error.message);
        }
    }));

    // 3. Adjust Attendance Record (Governance: Manager Only)
    router.put('/api/attendance/:id', requireAuth(async (request: AuthenticatedRequest, env: Env) => {
        const allowedRoles = ['Admin', 'Manager', 'OperationsManager', 'HRManager'];
        if (!allowedRoles.includes(request.role as string)) {
            return ErrorResponses.forbidden('Insufficient permissions');
        }

        const attendanceId = (request as any).params?.id;
        if (!attendanceId) {
            return ErrorResponses.badRequest('Attendance ID is required');
        }

        try {
            initSQLExecutor(env.DB);
            const body = await request.json() as any;

            // Validate minimal input
            if (!body.status && !body.check_in_time) {
                return ErrorResponses.badRequest('Nothing to update');
            }

            const updated = await attendanceService.adjust(env, {
                attendance_id: attendanceId,
                check_in_time: body.check_in_time ? new Date(body.check_in_time) : new Date(), // Fallback or strict? passing what is provided
                check_out_time: body.check_out_time ? new Date(body.check_out_time) : undefined,
                status: body.status,
                notes: body.notes,
                manager_notes: body.manager_notes,
                penalty_status: body.penalty_status,
                penalty_amount: body.penalty_amount,
                reviewed_by: request.userId
            });

            return successResponse(updated);
        } catch (error: any) {
            console.error('Adjust attendance error:', error);
            return ErrorResponses.internalError(error.message);
        }
    }));

    // 4. Check In (Employee)
    router.post('/api/attendance/check-in', requireAuth(async (request: AuthenticatedRequest, env: Env) => {
        try {
            initSQLExecutor(env.DB);
            const { notes, branch_id } = await request.json() as any;

            if (!branch_id) {
                // Fallback to user's assigned branch or request context if available
                // For now, strict requirement or use default
            }

            const result = await attendanceService.checkIn(env, {
                user_id: request.userId, // Clerk ID from token
                branch_id: branch_id || (request as any).branchId || 'branch_main_001',
                notes
            });

            return successResponse(result);
        } catch (error: any) {
            console.error('Check-in error:', error);
            return ErrorResponses.badRequest(error.message);
        }
    }));

    // 5. Check Out (Employee)
    router.post('/api/attendance/check-out', requireAuth(async (request: AuthenticatedRequest, env: Env) => {
        try {
            initSQLExecutor(env.DB);
            const { attendance_id, notes } = await request.json() as any;

            if (!attendance_id) {
                return ErrorResponses.badRequest('Attendance ID is required');
            }

            const result = await attendanceService.checkOut(env, {
                attendance_id,
                notes
            });

            return successResponse(result);
        } catch (error: any) {
            console.error('Check-out error:', error);
            return ErrorResponses.badRequest(error.message);
        }
    }));

    // 6. List Attendance (Reports/History)
    router.get('/api/attendance', requireAuth(async (request: AuthenticatedRequest, env: Env) => {
        try {
            initSQLExecutor(env.DB);
            const url = new URL(request.url);
            const query = url.searchParams;

            const result = await attendanceService.list(env, {
                page: Number(query.get('page')) || 1,
                limit: Number(query.get('limit')) || 50,
                branch_id: query.get('branch_id') || undefined,
                user_id: query.get('user_id') || undefined,
                start_date: query.get('start_date') ? new Date(query.get('start_date')!) : undefined,
                end_date: query.get('end_date') ? new Date(query.get('end_date')!) : undefined,
            });

            return successResponse(result);
        } catch (error: any) {
            console.error('List attendance error:', error);
            return ErrorResponses.internalError(error.message);
        }
    }));

    // 7. Get Reports (Aggregated)
    router.get('/api/attendance/reports', requireAuth(async (request: AuthenticatedRequest, env: Env) => {
        try {
            initSQLExecutor(env.DB);
            const url = new URL(request.url);
            const query = url.searchParams;

            const result = await attendanceService.getReports(env, {
                branch_id: query.get('branch_id') || undefined,
                user_id: query.get('user_id') || undefined,
                start_date: query.get('start_date') ? new Date(query.get('start_date')!) : undefined,
                end_date: query.get('end_date') ? new Date(query.get('end_date')!) : undefined,
            });

            return successResponse(result);
        } catch (error: any) {
            console.error('Get reports error:', error);
            return ErrorResponses.internalError(error.message);
        }
    }));
}
