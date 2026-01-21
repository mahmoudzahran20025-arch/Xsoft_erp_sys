/**
 * Expense Routes
 * 
 * HTTP endpoints for expense management operations.
 * Requirements: 17.2
 */

import { Router } from '../router';
import { Env } from '../types/env';
import { successResponse, createdResponse, noContentResponse, ErrorResponses } from '../utils/response';
import { AuthenticatedRequest, requirePermission, auditLog } from '../middleware';
import * as expenseService from '../services/expenses';

export function registerExpenseRoutes(router: Router): void {
  // Requirement 17.2: Implement GET /api/expenses
  router.get('/api/expenses', requirePermission('expenses.read')(async (request: AuthenticatedRequest, env: Env) => {
    try {
      const url = new URL(request.url);
      const shiftId = url.searchParams.get('shift_id');
      if (!shiftId) {
        return ErrorResponses.badRequest('Shift ID is required.');
      }
      const expenses = await expenseService.list(env, shiftId);
      return successResponse(expenses);
    } catch (error) {
      console.error('Error listing expenses:', error);
      return ErrorResponses.internalError('Failed to list expenses');
    }
  }));

  // Requirement 17.2: Implement POST /api/expenses
  router.post(
    '/api/expenses',
    requirePermission('expenses.write')(
      auditLog('expense', 'create')(async (request: AuthenticatedRequest, env: Env) => {
        try {
          const body: any = await request.json();
          const input: expenseService.ExpenseInput = {
            shift_id: body.shift_id,
            amount: body.amount,
            category: body.category,
            notes: body.notes,
          };
          const expense = await expenseService.create(env, input);
          return createdResponse(expense);
        } catch (error) {
          console.error('Error creating expense:', error);
          return ErrorResponses.internalError('Failed to create expense');
        }
      })
    )
  );

  // Requirement 17.2: Implement PUT /api/expenses/:id
  router.put(
    '/api/expenses/:id',
    requirePermission('expenses.write')(
      auditLog('expense', 'update')(async (request: AuthenticatedRequest, env: Env, params?: Record<string, string>) => {
        try {
          const body: any = await request.json();
          const expense = await expenseService.update(env, params!.id, body);
          return successResponse(expense);
        } catch (error) {
          console.error('Error updating expense:', error);
          if (error instanceof Error) {
            return ErrorResponses.notFound(error.message);
          }
          return ErrorResponses.internalError('Failed to update expense');
        }
      })
    )
  );

  // Requirement 17.2: Implement DELETE /api/expenses/:id
  router.delete(
    '/api/expenses/:id',
    requirePermission('expenses.write')(
      auditLog('expense', 'delete')(async (_request: AuthenticatedRequest, env: Env, params?: Record<string, string>) => {
        try {
          await expenseService.deleteExpense(env, params!.id);
          return noContentResponse();
        } catch (error) {
          console.error('Error deleting expense:', error);
          if (error instanceof Error) {
            return ErrorResponses.notFound(error.message);
          }
          return ErrorResponses.internalError('Failed to delete expense');
        }
      })
    )
  );
}
