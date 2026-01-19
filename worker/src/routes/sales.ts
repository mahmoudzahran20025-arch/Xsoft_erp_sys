/**
 * Sales Routes
 * 
 * HTTP endpoints for sales operations
 */

import { Router } from '../router';
import { Env } from '../types/env';
import { successResponse, createdResponse, ErrorResponses } from '../utils/response';
import { AuthenticatedRequest, requirePermission, auditLog } from '../middleware';
import * as salesService from '../services/sales';

/**
 * Validate sale item data
 */
function validateSaleItem(item: any): { valid: boolean; errors?: Record<string, string> } {
  const errors: Record<string, string> = {};
  
  if (!item.product_id || typeof item.product_id !== 'string') {
    errors.product_id = 'Product ID is required';
  }
  
  if (item.quantity === undefined || typeof item.quantity !== 'number') {
    errors.quantity = 'Quantity is required and must be a number';
  } else if (item.quantity <= 0) {
    errors.quantity = 'Quantity must be greater than zero';
  }
  
  if (item.unit_price === undefined || typeof item.unit_price !== 'number') {
    errors.unit_price = 'Unit price is required and must be a number';
  } else if (item.unit_price < 0) {
    errors.unit_price = 'Unit price cannot be negative';
  }
  
  if (Object.keys(errors).length > 0) {
    return { valid: false, errors };
  }
  
  return { valid: true };
}

/**
 * Validate create sale data
 */
function validateCreateSale(data: any): { valid: boolean; errors?: Record<string, string> } {
  const errors: Record<string, string> = {};
  
  // Validate branch_id
  if (!data.branch_id || typeof data.branch_id !== 'string') {
    errors.branch_id = 'Branch ID is required';
  }
  
  // Validate cashier_id
  if (!data.cashier_id || typeof data.cashier_id !== 'string') {
    errors.cashier_id = 'Cashier ID is required';
  }
  
  // Validate shift_id
  if (!data.shift_id || typeof data.shift_id !== 'string') {
    errors.shift_id = 'Shift ID is required';
  }
  
  // Validate payment_method
  if (!data.payment_method || !['cash', 'card', 'mixed'].includes(data.payment_method)) {
    errors.payment_method = 'Payment method must be cash, card, or mixed';
  }
  
  // Validate cash_amount
  if (data.cash_amount === undefined || typeof data.cash_amount !== 'number') {
    errors.cash_amount = 'Cash amount is required and must be a number';
  } else if (data.cash_amount < 0) {
    errors.cash_amount = 'Cash amount cannot be negative';
  }
  
  // Validate card_amount
  if (data.card_amount === undefined || typeof data.card_amount !== 'number') {
    errors.card_amount = 'Card amount is required and must be a number';
  } else if (data.card_amount < 0) {
    errors.card_amount = 'Card amount cannot be negative';
  }
  
  // Validate items
  if (!data.items || !Array.isArray(data.items)) {
    errors.items = 'Items must be an array';
  } else if (data.items.length === 0) {
    errors.items = 'Sale must have at least one item';
  } else {
    // Validate each item
    for (let i = 0; i < data.items.length; i++) {
      const itemValidation = validateSaleItem(data.items[i]);
      if (!itemValidation.valid) {
        errors[`items[${i}]`] = JSON.stringify(itemValidation.errors);
      }
    }
  }
  
  // Validate customer_name (optional)
  if (data.customer_name !== undefined && typeof data.customer_name !== 'string') {
    errors.customer_name = 'Customer name must be a string';
  }
  
  // Validate notes (optional)
  if (data.notes !== undefined && typeof data.notes !== 'string') {
    errors.notes = 'Notes must be a string';
  }
  
  if (Object.keys(errors).length > 0) {
    return { valid: false, errors };
  }
  
  return { valid: true };
}

/**
 * Register sales routes
 */
export function registerSalesRoutes(router: Router): void {
  router.get('/api/sales', requirePermission('sales:read')(async (request: AuthenticatedRequest, env: Env) => {
    try {
      const url = new URL(request.url);
      const options: any = {
        branch_id: url.searchParams.get('branch_id') || undefined,
        shift_id: url.searchParams.get('shift_id') || undefined,
        limit: parseInt(url.searchParams.get('limit') || '50', 10),
        offset: parseInt(url.searchParams.get('offset') || '0', 10),
      };
      // ... validation and date parsing ...
      const sales = await salesService.list(env, options);
      return successResponse(sales, { limit: options.limit, total: sales.length });
    } catch (error) {
      console.error('Error listing sales:', error);
      return ErrorResponses.databaseError('Failed to list sales');
    }
  }));

  router.get('/api/sales/:id', requirePermission('sales:read')(async (_request: AuthenticatedRequest, env: Env, params?: Record<string, string>) => {
    try {
      const sale = await salesService.get(env, params!.id);
      if (!sale) {
        return ErrorResponses.notFound('Sale');
      }
      return successResponse(sale);
    } catch (error) {
      console.error('Error getting sale:', error);
      return ErrorResponses.databaseError('Failed to get sale');
    }
  }));

  router.post(
    '/api/sales',
    requirePermission('sales:write')(
      auditLog('sale', 'create')(async (request: AuthenticatedRequest, env: Env) => {
        try {
          const body: any = await request.json();
          const validation = validateCreateSale(body);
          if (!validation.valid) {
            return ErrorResponses.badRequest('Invalid sale data', validation.errors);
          }
          const saleInput: salesService.CreateSaleInput = {
            branch_id: body.branch_id,
            cashier_id: body.cashier_id,
            shift_id: body.shift_id,
            customer_name: body.customer_name,
            payment_method: body.payment_method,
            cash_amount: Number(body.cash_amount),
            card_amount: Number(body.card_amount),
            items: body.items.map((item: any) => ({
              product_id: item.product_id,
              quantity: Number(item.quantity),
              unit_price: Number(item.unit_price),
            })),
            notes: body.notes,
          };
          const sale = await salesService.create(env, saleInput);
          return createdResponse(sale);
        } catch (error) {
          console.error('Error creating sale:', error);
          if (error instanceof Error) {
            if (error.message.includes('not found')) return ErrorResponses.notFound(error.message);
            if (error.message.includes('not open') || error.message.includes('at least one item') || error.message.includes('match total')) {
              return ErrorResponses.badRequest(error.message);
            }
          }
          return ErrorResponses.databaseError('Failed to create sale');
        }
      })
    )
  );
}
