/**
 * Inventory Routes
 * 
 * HTTP endpoints for inventory operations
 */

import { Router } from '../router';
import { Env } from '../types/env';
import { successResponse, createdResponse, ErrorResponses } from '../utils/response';
import { AuthenticatedRequest, requirePermission, auditLog, preventApprovedModification } from '../middleware';
import * as inventoryService from '../services/inventory';

/**
 * Validate stock adjustment data
 */
function validateStockAdjustment(data: any): { valid: boolean; errors?: Record<string, string> } {
  const errors: Record<string, string> = {};
  
  // Validate product_id
  if (!data.product_id || typeof data.product_id !== 'string') {
    errors.product_id = 'Product ID is required';
  }
  
  // Validate branch_id
  if (!data.branch_id || typeof data.branch_id !== 'string') {
    errors.branch_id = 'Branch ID is required';
  }
  
  // Validate quantity
  if (data.quantity === undefined || typeof data.quantity !== 'number') {
    errors.quantity = 'Quantity is required and must be a number';
  } else if (data.quantity === 0) {
    errors.quantity = 'Quantity cannot be zero';
  }
  
  // Validate created_by
  if (!data.created_by || typeof data.created_by !== 'string') {
    errors.created_by = 'Created by user ID is required';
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
 * Register inventory routes
 */
export function registerInventoryRoutes(router: Router): void {
  router.get('/api/inventory', requirePermission('inventory:read')(async (request: AuthenticatedRequest, env: Env) => {
    try {
      const url = new URL(request.url);
      const branchId = url.searchParams.get('branch_id');
      if (!branchId) {
        return ErrorResponses.badRequest('Branch ID is required');
      }
      const inventory = await inventoryService.list(env, branchId);
      return successResponse(inventory);
    } catch (error) {
      console.error('Error listing inventory:', error);
      return ErrorResponses.databaseError('Failed to list inventory');
    }
  }));

  router.get('/api/inventory/:id', requirePermission('inventory:read')(async (request: AuthenticatedRequest, env: Env, params?: Record<string, string>) => {
    try {
      const url = new URL(request.url);
      const branchId = url.searchParams.get('branch_id');
      if (!branchId) {
        return ErrorResponses.badRequest('Branch ID is required');
      }
      const inventory = await inventoryService.get(env, params!.id, branchId);
      if (!inventory) {
        return ErrorResponses.notFound('Inventory item');
      }
      return successResponse(inventory);
    } catch (error) {
      console.error('Error getting inventory:', error);
      return ErrorResponses.databaseError('Failed to get inventory');
    }
  }));

  router.post(
    '/api/inventory/adjust',
    auditLog('inventory', 'update')(
      preventApprovedModification('inventory')(
        requirePermission('inventory:write')(async (request: AuthenticatedRequest, env: Env) => {
          try {
            const body: any = await request.json();
            const validation = validateStockAdjustment(body);
            if (!validation.valid) {
              return ErrorResponses.badRequest('Invalid stock adjustment data', validation.errors);
            }
            const adjustment: inventoryService.StockAdjustmentInput = {
              product_id: body.product_id,
              branch_id: body.branch_id,
              quantity: Number(body.quantity),
              created_by: body.created_by,
              notes: body.notes,
            };
            const movement = await inventoryService.adjust(env, adjustment);
            return createdResponse(movement);
          } catch (error) {
            console.error('Error adjusting stock:', error);
            if (error instanceof Error) {
              if (error.message.includes('not found')) return ErrorResponses.notFound(error.message);
              if (error.message === 'Quantity cannot be zero') return ErrorResponses.badRequest(error.message);
            }
            return ErrorResponses.databaseError('Failed to adjust stock');
          }
        })
      )
    )
  );

  router.get('/api/inventory/movements', requirePermission('inventory:read')(async (request: AuthenticatedRequest, env: Env) => {
    try {
      const url = new URL(request.url);
      const productId = url.searchParams.get('product_id');
      const branchId = url.searchParams.get('branch_id') || undefined;
      const limit = parseInt(url.searchParams.get('limit') || '50', 10);
      if (!productId) {
        return ErrorResponses.badRequest('Product ID is required');
      }
      if (limit < 1 || limit > 200) {
        return ErrorResponses.badRequest('Limit must be between 1 and 200');
      }
      const movements = await inventoryService.getMovements(env, productId, branchId, limit);
      return successResponse(movements);
    } catch (error) {
      console.error('Error getting movement history:', error);
      return ErrorResponses.databaseError('Failed to get movement history');
    }
  }));
}
