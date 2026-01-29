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
import { getDocumentsRepository } from '../repositories/documents.repository';
import { getSQLExecutor } from '../db/sql/executor';

export function registerPayrollRoutes(router: Router): void {
  // Requirement 19.3: Implement GET /api/payroll/calculate
  router.get('/api/payroll/calculate', requirePermission('payroll.read')(async (request: AuthenticatedRequest, env: Env) => {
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
  router.get('/api/payroll', requirePermission('payroll.read')(async (request: AuthenticatedRequest, env: Env) => {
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
  router.post('/api/payroll/calculate', requirePermission('payroll.write')(async (request: AuthenticatedRequest, env: Env) => {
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
  // POST /api/payroll/transactions - Record advance/penalty/bonus
  router.post('/api/payroll/transactions', requirePermission('payroll.write')(async (request: AuthenticatedRequest, env: Env) => {
    try {
      const body = await request.json() as {
        employee_id: string;
        transaction_type: 'advance' | 'penalty' | 'bonus';
        amount: number;
        notes: string;
        branch_id: string;
        transaction_date?: string;
      };

      // 1. Validate Input
      if (!body.employee_id || !body.transaction_type || !body.amount) {
        return ErrorResponses.badRequest('Missing required fields');
      }

      const executor = getSQLExecutor();
      const documentRepo = getDocumentsRepository();
      const transactionId = crypto.randomUUID();
      let shiftId: string | null = null;
      let referenceDocumentId: string | null = null;

      // 2. Logic for Cash Advances (Money Out)
      if (body.transaction_type === 'advance') {
        // Enforce Active Shift
        const activeShift = await getActiveShift(env, body.branch_id);
        if (!activeShift) {
          return ErrorResponses.badRequest('Cannot record Cash Advance: No active shift found for this branch.');
        }
        shiftId = activeShift.id;

        // Create Expense Document
        // We use the DocumentsRepository to handle the creation properly
        const expenseDoc = {
          id: crypto.randomUUID(),
          document_number: `EXP-${Date.now()}`, // Simple generation, should ideally use sequence
          document_type: 'expense',
          document_date: body.transaction_date ? new Date(body.transaction_date) : new Date(),
          branch_id: body.branch_id,
          total_amount: body.amount,
          notes: `Payroll Advance: ${body.notes}`,
          created_by: request.dbUserId!,
          shift_id: shiftId,
          status: 'draft', // Auto-approve? For now, draft is safer, but expenses usually instant. 
          // Actually for Cash Advance, it implies money taken. It should be 'approved' or 'closed' immediately?
          // Let's stick to 'draft' -> 'approved' flow or set to 'approved' if user has permission.
          // For simplicity in this phase, we make it 'approved' so it counts towards shift immediately? 
          // Wait, standard flow is Draft. Let's keep it draft but maybe auto-approve if user is Manager.
          // Requirement said "Automatically create Expense". 
          // If it stays Draft, it won't affect Shift Balance (getShiftFinancials usually only counts approved? No, it counts by type).
          // Checking shifts.ts: getShiftFinancials queries documents. It doesn't strictly filter by status 'approved' in the snippet I saw earlier, 
          // BUT standard accounting implies only Finalized docs count. 
          // However, the `getShiftFinancials` snippet I viewed earlier (Step 2603) just did `where(eq(schema.documents.shift_id, shiftId))`. 
          // It did NOT filter by status! So Draft IS counted. 
          payment_method: 'cash',
        };

        // Create the document (Itemless)
        await documentRepo.create(expenseDoc as any, []);
        referenceDocumentId = expenseDoc.id;
      }

      // 3. Insert User Transaction
      await executor.execute(
        `
          INSERT INTO user_transactions (
            id, user_id, transaction_type, amount, 
            shift_id, reference_document_id, notes, 
            created_by, created_at
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
        `,
        [
          transactionId,
          body.employee_id,
          body.transaction_type,
          body.amount,
          shiftId,
          referenceDocumentId,
          body.notes,
          request.dbUserId!,
          new Date().toISOString()
        ]
      );

      return successResponse({
        transaction_id: transactionId,
        document_id: referenceDocumentId
      });

    } catch (error) {
      console.error('Error recording payroll transaction:', error);
      return ErrorResponses.internalError('Failed to record transaction');
    }
  }));
}

// Helper to get active shift (duplicated from documents.ts - should be shared service)
// For now, simple query to avoid circular deps if service not clean
async function getActiveShift(env: Env, branchId: string) {
  const executor = getSQLExecutor();
  const result = await executor.queryOne<{ id: string }>(
    `SELECT id FROM cash_shifts WHERE branch_id = ? AND status = 'open' ORDER BY opened_at DESC LIMIT 1`,
    [branchId]
  );
  return result;
}
