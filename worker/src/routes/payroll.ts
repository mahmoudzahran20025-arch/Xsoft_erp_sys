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
      const hourlyRate = url.searchParams.get('hourly_rate');

      if (!userId || !startDate || !endDate || !hourlyRate) {
        return ErrorResponses.badRequest('Missing required query parameters: user_id, start_date, end_date, hourly_rate');
      }

      const input: payrollService.PayrollCalculationInput = {
        user_id: userId,
        start_date: new Date(startDate),
        end_date: new Date(endDate),
        hourly_rate: Number(hourlyRate),
      };

      const payrollData = await payrollService.calculatePayroll(env, input);
      return successResponse(payrollData);
    } catch (error) {
      console.error('Error calculating payroll:', error);
      return ErrorResponses.internalError('Failed to calculate payroll');
    }
  }));
}
