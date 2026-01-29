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
import { InventoryManager } from '../services/inventory-manager';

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
  router.get('/api/inventory', requirePermission('inventory.read')(async (request: AuthenticatedRequest, env: Env) => {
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

  router.get('/api/inventory/stats', requirePermission('inventory.read')(async (request: AuthenticatedRequest, env: Env) => {
    try {
      const url = new URL(request.url);
      const branchId = url.searchParams.get('branch_id') || undefined;
      const stats = await inventoryService.getInventoryStats(env, branchId);
      return successResponse(stats);
    } catch (error) {
      console.error('Error fetching inventory stats:', error);
      return ErrorResponses.databaseError('Failed to fetch inventory stats');
    }
  }));

  router.get('/api/inventory/daily-incoming', requirePermission('inventory.read')(async (request: AuthenticatedRequest, env: Env) => {
    try {
      const url = new URL(request.url);
      const branchId = url.searchParams.get('branch_id');
      const dateStr = url.searchParams.get('date');

      if (!branchId) {
        return ErrorResponses.badRequest('Branch ID is required');
      }

      const date = dateStr ? new Date(dateStr) : new Date();
      const incoming = await inventoryService.getDailyIncoming(env, branchId, date);

      return successResponse(incoming);
    } catch (error) {
      console.error('Error fetching daily incoming:', error);
      return ErrorResponses.databaseError('Failed to fetch daily incoming');
    }
  }));

  router.get('/api/inventory/branch-balances', requirePermission('inventory.read')(async (request: AuthenticatedRequest, env: Env) => {
    try {
      const url = new URL(request.url);
      const branchId = url.searchParams.get('branch_id');

      if (!branchId) {
        return ErrorResponses.badRequest('Branch ID is required');
      }

      const result = await inventoryService.getBranchInventoryBalances(env, branchId);

      if (!result.success) {
        return ErrorResponses.notFound('Failed to fetch branch inventory balances');
      }

      return successResponse(result.data);
    } catch (error) {
      console.error('Error fetching branch inventory balances:', error);
      return ErrorResponses.internalError('Failed to fetch branch inventory balances');
    }
  }));

  router.get('/api/inventory/:id', requirePermission('inventory.read')(async (request: AuthenticatedRequest, env: Env, params?: Record<string, string>) => {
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
        requirePermission('inventory.write')(async (request: AuthenticatedRequest, env: Env) => {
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

  router.get('/api/inventory/movements', requirePermission('inventory.read')(async (request: AuthenticatedRequest, env: Env) => {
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

  router.post('/api/inventory/movements', requirePermission('inventory.read')(async (request: AuthenticatedRequest, env: Env) => {
    try {
      const body: any = await request.json();

      if (body?.filters) {
        const filters: inventoryService.MovementFilters = {
          product_id: typeof body.filters.product_id === 'string' ? body.filters.product_id : undefined,
          branch_id: typeof body.filters.branch_id === 'string' ? body.filters.branch_id : undefined,
          movement_type: typeof body.filters.movement_type === 'string' ? body.filters.movement_type : undefined,
          date_from: body.filters.date_from ? new Date(body.filters.date_from) : undefined,
          date_to: body.filters.date_to ? new Date(body.filters.date_to) : undefined,
          page: typeof body.filters.page === 'number' ? body.filters.page : undefined,
          limit: typeof body.filters.limit === 'number' ? body.filters.limit : undefined,
        };

        const movements = await inventoryService.listMovements(env, filters);
        return successResponse(movements);
      }

      if (!body?.product_id || !body?.branch_id || typeof body?.quantity !== 'number' || !body?.movement_type) {
        return ErrorResponses.badRequest('Invalid inventory movement data');
      }

      let specificMovementType = body.movement_type;

      // Smart mapping: Generic Frontend -> Specific Backend types
      if (body.movement_type === 'in') {
        if (body.reference_type === 'purchase') specificMovementType = 'purchase';
        else if (body.reference_type === 'transfer') specificMovementType = 'transfer_in';
        else if (body.reference_type === 'return') specificMovementType = 'return';
        else specificMovementType = 'adjustment';
      }
      else if (body.movement_type === 'out') {
        if (body.reference_type === 'sale') specificMovementType = 'sale';
        else if (body.reference_type === 'transfer') specificMovementType = 'transfer_out';
        else if (body.reference_type === 'waste') specificMovementType = 'waste';
        else specificMovementType = 'adjustment';
      }

      const created = await inventoryService.createMovement(env, {
        product_id: body.product_id,
        branch_id: body.branch_id,
        movement_type: specificMovementType,
        quantity: Number(body.quantity),
        reference_type: body.reference_type,
        reference_id: body.reference_id,
        created_by: request.userId!,
        notes: body.notes,
      });

      return createdResponse(created);
    } catch (error) {
      console.error('Error handling inventory movements:', error);
      if (error instanceof Error && error.message.includes('not found')) {
        return ErrorResponses.notFound(error.message);
      }
      return ErrorResponses.databaseError('Failed to handle inventory movements');
    }
  }));

  router.post('/api/inventory/current', requirePermission('inventory.read')(async (request: AuthenticatedRequest, env: Env) => {
    try {
      const body: any = await request.json();
      const filters = body?.filters ?? {};

      if (!filters.branch_id) {
        return ErrorResponses.badRequest('Branch ID is required');
      }

      const result = await inventoryService.getCurrentInventory(env, {
        branch_id: filters.branch_id,
        category_id: typeof filters.category_id === 'string' ? filters.category_id : undefined,
        low_stock: typeof filters.low_stock === 'boolean' ? filters.low_stock : undefined,
        page: typeof filters.page === 'number' ? filters.page : undefined,
        limit: typeof filters.limit === 'number' ? filters.limit : undefined,
      });

      return successResponse(result.data, result.meta, result.aggregations);
    } catch (error) {
      console.error('Error fetching current inventory:', error);
      return ErrorResponses.databaseError('Failed to fetch current inventory');
    }
  }));

  router.get('/api/inventory/current', requirePermission('inventory.read')(async (request: AuthenticatedRequest, env: Env) => {
    try {
      const url = new URL(request.url);
      const branchId = url.searchParams.get('branch_id');
      if (!branchId) {
        return ErrorResponses.badRequest('Branch ID is required');
      }

      const result = await inventoryService.getCurrentInventory(env, {
        branch_id: branchId,
        category_id: url.searchParams.get('category_id') || undefined,
        low_stock: url.searchParams.get('low_stock') === 'true' ? true : url.searchParams.get('low_stock') === 'false' ? false : undefined,
        page: url.searchParams.get('page') ? Number(url.searchParams.get('page')) : undefined,
        limit: url.searchParams.get('limit') ? Number(url.searchParams.get('limit')) : undefined,
      });

      return successResponse(result.data, result.meta, result.aggregations);
    } catch (error) {
      console.error('Error fetching current inventory:', error);
      return ErrorResponses.databaseError('Failed to fetch current inventory');
    }
  }));



  /**
   * Batch process inventory movements
   */
  router.post('/api/inventory/batch', auditLog('inventory', 'create')(requirePermission('inventory.write')(async (request: AuthenticatedRequest, env: Env) => {
    try {
      const body: any = await request.json();
      if (!body.movements || !Array.isArray(body.movements)) {
        return ErrorResponses.badRequest('Movements array is required');
      }

      const result = await InventoryManager.processBatch(body.movements, {
        eventType: body.type, // delivery, audit, return
        createdBy: request.userId!,
        metadata: body.metadata,
      });

      return successResponse(result);
    } catch (error) {
      console.error('Batch inventory error:', error);
      return ErrorResponses.internalError('Failed to process inventory batch');
    }
  })));
}
