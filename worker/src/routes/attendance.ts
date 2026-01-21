/**
 * Attendance Routes
 * 
 * HTTP endpoints for attendance management operations.
 * Requirements: 18.1
 */

import { Router } from '../router';
import { Env } from '../types/env';
import { successResponse, createdResponse, ErrorResponses } from '../utils/response';
import { AuthenticatedRequest, requirePermission } from '../middleware';
import * as attendanceService from '../services/attendance';

export function registerAttendanceRoutes(router: Router): void {
  // Requirement 18.1: Implement checkIn() endpoint
  router.post(
    '/api/attendance/check-in',
    requirePermission('attendance:write')(async (request: AuthenticatedRequest, env: Env) => {
      try {
        const body: any = await request.json();
        const input: attendanceService.CheckInInput = {
          branch_id: body.branch_id,
          user_id: request.userId!,
          notes: body.notes,
        };
        const attendance = await attendanceService.checkIn(env, input);
        return createdResponse(attendance);
      } catch (error) {
        console.error('Error checking in:', error);
        if (error instanceof Error) {
          return ErrorResponses.badRequest(error.message);
        }
        return ErrorResponses.internalError('Failed to check in');
      }
    })
  );

  // Requirement 18.1: Implement checkOut() endpoint
  router.post(
    '/api/attendance/check-out',
    requirePermission('attendance:write')(async (request: AuthenticatedRequest, env: Env) => {
      try {
        const body: any = await request.json();
        const input: attendanceService.CheckOutInput = {
          attendance_id: body.attendance_id,
          notes: body.notes,
        };
        const attendance = await attendanceService.checkOut(env, input);
        return successResponse(attendance);
      } catch (error) {
        console.error('Error checking out:', error);
        if (error instanceof Error) {
          return ErrorResponses.badRequest(error.message);
        }
        return ErrorResponses.internalError('Failed to check out');
      }
    })
  );

  // Requirement 18.2: Implement GET /api/attendance
  router.get('/api/attendance', requirePermission('attendance:read')(async (request: AuthenticatedRequest, env: Env) => {
    try {
      const url = new URL(request.url);
      const input: attendanceService.ListAttendanceInput = {
        branch_id: url.searchParams.get('branch_id') || undefined,
        user_id: url.searchParams.get('user_id') || undefined,
        start_date: url.searchParams.get('start_date')
          ? new Date(url.searchParams.get('start_date')!)
          : undefined,
        end_date: url.searchParams.get('end_date')
          ? new Date(url.searchParams.get('end_date')!)
          : undefined,
        page: url.searchParams.get('page') ? Number(url.searchParams.get('page')) : undefined,
        limit: url.searchParams.get('limit') ? Number(url.searchParams.get('limit')) : undefined,
      };
      const result = await attendanceService.list(env, input);
      return successResponse(result.data, result.meta, result.aggregations);
    } catch (error) {
      console.error('Error listing attendance:', error);
      return ErrorResponses.internalError('Failed to list attendance');
    }
  }));

  // Requirement 18.2: Implement GET /api/attendance/reports
  router.get('/api/attendance/reports', requirePermission('reports:read')(async (request: AuthenticatedRequest, env: Env) => {
    try {
      const url = new URL(request.url);
      const input: attendanceService.ListAttendanceInput = {
        branch_id: url.searchParams.get('branch_id') || undefined,
        user_id: url.searchParams.get('user_id') || undefined,
        start_date: url.searchParams.get('start_date')
          ? new Date(url.searchParams.get('start_date')!)
          : undefined,
        end_date: url.searchParams.get('end_date')
          ? new Date(url.searchParams.get('end_date')!)
          : undefined,
        page: url.searchParams.get('page') ? Number(url.searchParams.get('page')) : undefined,
        limit: url.searchParams.get('limit') ? Number(url.searchParams.get('limit')) : undefined,
      };
      const reports = await attendanceService.getReports(env, input);
      return successResponse(reports);
    } catch (error) {
      console.error('Error generating attendance reports:', error);
      return ErrorResponses.internalError('Failed to generate reports');
    }
  }));

  // Adjust attendance record (manager only)
  router.put('/api/attendance/:id/adjust', requirePermission('attendance:write')(async (request: AuthenticatedRequest, env: Env, params?: Record<string, string>) => {
    try {
      const body: any = await request.json();
      const input: attendanceService.AdjustAttendanceInput = {
        attendance_id: params!.id,
        check_in_time: new Date(body.check_in_time),
        check_out_time: body.check_out_time ? new Date(body.check_out_time) : undefined,
        status: body.status,
        notes: body.notes,
      };
      const attendance = await attendanceService.adjust(env, input);
      return successResponse(attendance);
    } catch (error) {
      console.error('Error adjusting attendance:', error);
      if (error instanceof Error) {
        return ErrorResponses.badRequest(error.message);
      }
      return ErrorResponses.internalError('Failed to adjust attendance');
    }
  }));
}
