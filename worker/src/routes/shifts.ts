/**
 * Shift Routes
 * 
 * HTTP endpoints for shift management operations.
 * Requirements: 16.2
 */

import { Router } from '../router';
import { Env } from '../types/env';
import { successResponse, createdResponse, ErrorResponses } from '../utils/response';
import { AuthenticatedRequest, requirePermission, auditLog } from '../middleware';
import * as shiftService from '../services/shifts';

export function registerShiftRoutes(router: Router): void {
  // Requirement 16.2: Implement POST /api/shifts/open
  router.post(
    '/api/shifts/open',
    requirePermission('shifts:write')(
      auditLog('shift', 'create')(async (request: AuthenticatedRequest, env: Env) => {
        try {
          const body: any = await request.json();
          const input: shiftService.OpenShiftInput = {
            branch_id: body.branch_id,
            user_id: request.userId!,
            opening_balance: body.opening_balance,
          };
          const shift = await shiftService.openShift(env, input);
          return createdResponse(shift);
        } catch (error) {
          console.error('Error opening shift:', error);
          if (error instanceof Error) {
            return ErrorResponses.badRequest(error.message);
          }
          return ErrorResponses.internalError('Failed to open shift');
        }
      })
    )
  );

  // Requirement 16.2: Implement POST /api/shifts/:id/close
  router.post(
    '/api/shifts/:id/close',
    requirePermission('shifts:write')(
      auditLog('shift', 'update')(async (request: AuthenticatedRequest, env: Env, params?: Record<string, string>) => {
        try {
          const body: any = await request.json();
          const input: shiftService.CloseShiftInput = {
            shift_id: params!.id,
            closing_balance: body.closing_balance,
            notes: body.notes,
          };
          const shift = await shiftService.closeShift(env, input);
          return successResponse(shift);
        } catch (error) {
          console.error('Error closing shift:', error);
          if (error instanceof Error) {
            return ErrorResponses.badRequest(error.message);
          }
          return ErrorResponses.internalError('Failed to close shift');
        }
      })
    )
  );

  // Requirement 16.2: Implement GET /api/shifts/:id/summary
  router.get('/api/shifts/:id/summary', requirePermission('shifts:read')(async (_request: AuthenticatedRequest, env: Env, params?: Record<string, string>) => {
    try {
      const summary = await shiftService.getShiftSummary(env, params!.id);
      return successResponse(summary);
    } catch (error) {
      console.error('Error getting shift summary:', error);
      if (error instanceof Error) {
        return ErrorResponses.notFound(error.message);
      }
      return ErrorResponses.internalError('Failed to get shift summary');
    }
  }));

  // Requirement 16.2: Implement POST /api/shifts/:id/lock
  router.post(
    '/api/shifts/:id/lock',
    requirePermission('shifts:approve')(
      auditLog('shift', 'update')(async (_request: AuthenticatedRequest, env: Env, params?: Record<string, string>) => {
        try {
          const shift = await shiftService.lockShift(env, params!.id);
          return successResponse(shift);
        } catch (error) {
          console.error('Error locking shift:', error);
          if (error instanceof Error) {
            return ErrorResponses.badRequest(error.message);
          }
          return ErrorResponses.internalError('Failed to lock shift');
        }
      })
    )
  );
}
