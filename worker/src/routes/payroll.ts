/**
 * Payroll Routes
 * 
 * HTTP endpoints for payroll and points system operations.
 * Requirements: 19.1, 19.2, 19.4, 19.5
 */

import { Router } from '../router';
import { Env } from '../types/env';
import { successResponse, ErrorResponses } from '../utils/response';
import { AuthenticatedRequest, requirePermission } from '../middleware';
import * as payrollService from '../services/payroll';

export function registerPayrollRoutes(router: Router): void {
  // Requirement 19.3: Implement GET /api/payroll/calculate
  router.get('/api/payroll/calculate', requirePermission('payroll:read')(async (request: AuthenticatedRequest, env: Env) => {
    try {
      const url = new URL(request.url);
      const userId = url.searchParams.get('user_id');
      const startDate = url.searchParams.get('start_date');
      const endDate = url.searchParams.get('end_date');
      if (!userId || !startDate || !endDate) {
        return ErrorResponses.badRequest('Missing required query parameters: user_id, start_date, end_date');
      }

      const input: payrollService.PayrollCalculationInput = {
        user_id: userId,
        start_date: new Date(startDate),
        end_date: new Date(endDate),
      };

      const payrollData = await payrollService.calculatePayroll(env, input);
      return successResponse(payrollData);
    } catch (error) {
      console.error('Error calculating payroll:', error);
      return ErrorResponses.internalError('Failed to calculate payroll');
    }
  }));

  // GET /api/payroll - List payroll records (basic implementation)
  router.get('/api/payroll', requirePermission('payroll:read')(async (request: AuthenticatedRequest, env: Env) => {
    try {
      const url = new URL(request.url);
      const userId = url.searchParams.get('user_id');
      const startDate = url.searchParams.get('start_date');
      const endDate = url.searchParams.get('end_date');
      
      if (userId && startDate && endDate) {
        // Calculate payroll for specific employee
        const input: payrollService.PayrollCalculationInput = {
          user_id: userId,
          start_date: new Date(startDate),
          end_date: new Date(endDate),
        };

        const payrollData = await payrollService.calculatePayroll(env, input);
        return successResponse([payrollData]);
      } else {
        // Return empty array for now - would be enhanced with summary functionality
        return successResponse([]);
      }
    } catch (error) {
      console.error('Error fetching payroll data:', error);
      return ErrorResponses.databaseError('Failed to fetch payroll data');
    }
  }));

  // POST /api/payroll/calculate - Calculate payroll for employee
  router.post('/api/payroll/calculate', requirePermission('payroll:write')(async (request: AuthenticatedRequest, env: Env) => {
    try {
      const body = await request.json() as {
        user_id: string;
        start_date: string;
        end_date: string;
      };
      
      const result = await payrollService.calculatePayroll(env, {
        user_id: body.user_id,
        start_date: new Date(body.start_date),
        end_date: new Date(body.end_date)
      });
      
      return successResponse(result);
    } catch (error) {
      console.error('Error calculating payroll:', error);
      return ErrorResponses.databaseError('Failed to calculate payroll');
    }
  }));
}
