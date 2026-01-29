/**
 * Shift Routes
 * 
 * HTTP endpoints for shift management operations.
 * Requirements: 16.2
 */

import { Router } from '../router';
import { Env } from '../types/env';
import { successResponse, createdResponse, noContentResponse, ErrorResponses } from '../utils/response';
import { AuthenticatedRequest, requirePermission, auditLog } from '../middleware';
import * as shiftService from '../services/shifts';
import * as expenseService from '../services/expenses';
import { initSQLExecutor } from '../db/sql/executor';
import { getUsersRepository } from '../repositories/users.repository';

export function registerShiftRoutes(router: Router): void {
  // List shifts
  router.post('/api/shifts', requirePermission('shifts.read')(async (request: AuthenticatedRequest, env: Env) => {
    try {
      initSQLExecutor(env.DB);
      const body: any = await request.json();
      const filters = body?.filters ?? {};

      // Enforce branch access logic using SQL-first repository
      const usersRepo = getUsersRepository();
      const user = await usersRepo.findByClerkId(request.userId!);

      if (!user) {
        return ErrorResponses.unauthorized('User not found');
      }

      let branchId = typeof filters.branch_id === 'string' ? filters.branch_id : undefined;

      // If NOT Admin, enforce their own branch
      if (user.role !== 'Admin') {
        branchId = user.branch_id ?? undefined;
      }

      const result = await shiftService.listShifts(env, {
        branch_id: branchId,
        status: typeof filters.status === 'string' ? filters.status : undefined,
        date_from: filters.date_from ? new Date(filters.date_from) : undefined,
        date_to: filters.date_to ? new Date(filters.date_to) : undefined,
        page: typeof filters.page === 'number' ? filters.page : undefined,
        limit: typeof filters.limit === 'number' ? filters.limit : undefined,
      });
      return successResponse(result.data, result.meta, result.aggregations);
    } catch (error) {
      console.error('Error listing shifts:', error);
      return ErrorResponses.databaseError('Failed to list shifts');
    }
  }));

  // Get shift by ID
  router.get('/api/shifts/:id', requirePermission('shifts.read')(async (_request: AuthenticatedRequest, env: Env, params?: Record<string, string>) => {
    try {
      const shift = await shiftService.getShiftById(env, params!.id);
      if (!shift) {
        return ErrorResponses.notFound('Shift');
      }
      return successResponse(shift);
    } catch (error) {
      console.error('Error getting shift:', error);
      return ErrorResponses.databaseError('Failed to get shift');
    }
  }));

  // Get active shift for branch
  router.get('/api/shifts/active/:branchId', requirePermission('shifts.read')(async (_request: AuthenticatedRequest, env: Env, params?: Record<string, string>) => {
    try {
      const shift = await shiftService.getActiveShift(env, params!.branchId);
      if (!shift) {
        return ErrorResponses.notFound('Shift');
      }
      return successResponse(shift);
    } catch (error) {
      console.error('Error getting active shift:', error);
      return ErrorResponses.databaseError('Failed to get active shift');
    }
  }));

  // Requirement 16.2: Implement POST /api/shifts/open
  router.post(
    '/api/shifts/open',
    requirePermission('shifts.write')(
      auditLog('shift', 'create')(async (request: AuthenticatedRequest, env: Env) => {
        try {
          // Look up valid internal User ID
          const usersRepo = getUsersRepository();
          const user = await usersRepo.findByClerkId(request.userId!);

          if (!user) {
            return ErrorResponses.unauthorized('User not found in database');
          }

          const body: any = await request.json();
          const input: shiftService.OpenShiftInput = {
            branch_id: body.branch_id,
            cashier_id: user.id, // Use Internal DB ID, NOT Clerk ID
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
    requirePermission('shifts.write')(
      auditLog('shift', 'update')(async (request: AuthenticatedRequest, env: Env, params?: Record<string, string>) => {
        try {
          const body: any = await request.json();
          const input: shiftService.CloseShiftInput = {
            shift_id: params!.id,
            closing_balance: body.closing_balance,
            notes: body.notes,
            visa_amount: body.visa_amount || 0,
            credit_amount: body.credit_amount || 0,
            waffarha_amount: body.waffarha_amount || 0,
            discrepancy_reason: body.discrepancy_reason,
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

  // New V2: Get detailed shift financials (Pre-close check)
  router.get('/api/shifts/:id/financials', requirePermission('shifts.read')(async (_request: AuthenticatedRequest, env: Env, params?: Record<string, string>) => {
    try {
      const financials = await shiftService.getShiftFinancials(env, params!.id);
      return successResponse(financials);
    } catch (error) {
      console.error('Error getting shift financials:', error);
      if (error instanceof Error) {
        return ErrorResponses.notFound(error.message);
      }
      return ErrorResponses.internalError('Failed to get shift financials');
    }
  }));

  // Requirement 16.2: Implement GET /api/shifts/:id/summary
  router.get('/api/shifts/:id/summary', requirePermission('shifts.read')(async (_request: AuthenticatedRequest, env: Env, params?: Record<string, string>) => {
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
    requirePermission('shifts.approve')(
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

  // Add expense to shift (V2: uses Documents)
  router.post(
    '/api/shifts/:id/expenses',
    requirePermission('expenses.write')(
      auditLog('expense', 'create')(async (request: AuthenticatedRequest, env: Env, params?: Record<string, string>) => {
        try {
          const body: any = await request.json();
          if (typeof body?.amount !== 'number' || !body?.category) {
            return ErrorResponses.badRequest('Invalid expense data');
          }
          const expense = await expenseService.create(env, {
            shift_id: params!.id,
            amount: Number(body.amount),
            category: body.category,
            notes: body.notes ?? '',
            created_by: request.userId!,
          });
          return createdResponse(expense);
        } catch (error) {
          console.error('Error creating shift expense:', error);
          return ErrorResponses.databaseError('Failed to create expense');
        }
      })
    )
  );

  // Delete shift expense
  router.delete(
    '/api/shifts/expenses/:expenseId',
    requirePermission('expenses.write')(
      auditLog('expense', 'delete')(async (_request: AuthenticatedRequest, env: Env, params?: Record<string, string>) => {
        try {
          await expenseService.deleteExpense(env, params!.expenseId);
          return noContentResponse();
        } catch (error) {
          console.error('Error deleting shift expense:', error);
          if (error instanceof Error) {
            return ErrorResponses.notFound(error.message);
          }
          return ErrorResponses.databaseError('Failed to delete expense');
        }
      })
    )
  );
}
