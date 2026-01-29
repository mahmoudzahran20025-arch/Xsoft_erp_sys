/**
 * Inventory Snapshots Routes
 *
 * HTTP endpoints for daily inventory snapshots.
 */

import { Router } from '../router';
import { Env } from '../types/env';
import { successResponse, createdResponse, ErrorResponses } from '../utils/response';
import { AuthenticatedRequest, requirePermission, auditLog } from '../middleware';
import * as snapshotService from '../services/snapshots';

function parseSnapshotFilters(body: any): snapshotService.SnapshotFilters {
  const filters = body?.filters ?? {};
  return {
    branch_id: typeof filters.branch_id === 'string' ? filters.branch_id : undefined,
    product_id: typeof filters.product_id === 'string' ? filters.product_id : undefined,
    date_from: filters.date_from ? new Date(filters.date_from) : undefined,
    date_to: filters.date_to ? new Date(filters.date_to) : undefined,
    has_variance: typeof filters.has_variance === 'boolean' ? filters.has_variance : undefined,
    page: typeof filters.page === 'number' ? filters.page : undefined,
    limit: typeof filters.limit === 'number' ? filters.limit : undefined,
  };
}

export function registerSnapshotRoutes(router: Router): void {
  router.post('/api/snapshots', requirePermission('inventory.read')(async (request: AuthenticatedRequest, env: Env) => {
    try {
      const body: any = await request.json(); // Wait, GET request usage of body is non-standard? 
      // The router definition at line 27 says `router.post('/api/snapshots', ...)` 
      // But `listSnapshots` is typically a POST with filters body in this architecture?
      // Yes, line 27 is `router.post('/api/snapshots')`.
      const filters = parseSnapshotFilters(body);
      console.log('[DEBUG] List Snapshots Filters:', filters);
      const snapshots = await snapshotService.listSnapshots(env, filters);
      return successResponse(snapshots);
    } catch (error) {
      console.error('Error listing snapshots:', error);
      return ErrorResponses.databaseError('Failed to list snapshots');
    }
  }));

  router.get('/api/snapshots/:id', requirePermission('inventory.read')(async (_request: AuthenticatedRequest, env: Env, params?: Record<string, string>) => {
    try {
      const snapshot = await snapshotService.getSnapshotById(env, params!.id);
      if (!snapshot) {
        return ErrorResponses.notFound('Snapshot');
      }
      return successResponse(snapshot);
    } catch (error) {
      console.error('Error getting snapshot:', error);
      return ErrorResponses.databaseError('Failed to get snapshot');
    }
  }));

  router.post(
    '/api/snapshots/morning',
    requirePermission('inventory.write')(
      auditLog('inventory_snapshot', 'create')(async (request: AuthenticatedRequest, env: Env) => {
        try {
          const body: any = await request.json();
          if (!body?.branch_id || !body?.product_id || typeof body?.morning_count !== 'number') {
            return ErrorResponses.badRequest('Invalid snapshot data');
          }
          const created = await snapshotService.createMorningSnapshot(env, {
            branch_id: body.branch_id,
            product_id: body.product_id,
            morning_count: Number(body.morning_count),
            notes: body.notes,
            created_by: request.dbUserId ?? request.userId!,
          });
          return createdResponse(created);
        } catch (error) {
          console.error('Error creating morning snapshot:', error);
          return ErrorResponses.databaseError('Failed to create snapshot');
        }
      })
    )
  );

  router.post(
    '/api/snapshots/:id/evening',
    requirePermission('inventory.write')(
      auditLog('inventory_snapshot', 'update')(async (request: AuthenticatedRequest, env: Env, params?: Record<string, string>) => {
        try {
          const body: any = await request.json();
          // allow evening_count to be null/undefined for "Estimate/Soft Close"

          const updated = await snapshotService.closeEveningSnapshot(
            env,
            params!.id,
            typeof body.evening_count === 'number' ? body.evening_count : null,
            body.notes
          );
          return successResponse(updated);
        } catch (error) {
          console.error('Error closing evening snapshot:', error);
          if (error instanceof Error && error.message.includes('not found')) {
            return ErrorResponses.notFound('Snapshot');
          }
          return ErrorResponses.databaseError('Failed to close snapshot');
        }
      })
    )
  );

  router.put(
    '/api/snapshots/:id',
    requirePermission('inventory.write')(
      auditLog('inventory_snapshot', 'update')(async (request: AuthenticatedRequest, env: Env, params?: Record<string, string>) => {
        try {
          const body: any = await request.json();

          // Validation: At least one field must be present
          if (
            body.evening_count === undefined &&
            body.shift_handover === undefined &&
            body.morning_count === undefined &&
            body.notes === undefined
          ) {
            return ErrorResponses.badRequest('At least one field (evening_count, shift_handover, morning_count, notes) is required');
          }

          const updated = await snapshotService.updateSnapshot(env, params!.id, {
            evening_count: typeof body.evening_count === 'number' ? body.evening_count : undefined,
            shift_handover: typeof body.shift_handover === 'number' ? body.shift_handover : undefined,
            morning_count: typeof body.morning_count === 'number' ? body.morning_count : undefined,
            notes: body.notes,
          });
          return successResponse(updated);
        } catch (error) {
          console.error('Error updating snapshot:', error);
          if (error instanceof Error && error.message.includes('not found')) {
            return ErrorResponses.notFound('Snapshot');
          }
          return ErrorResponses.databaseError('Failed to update snapshot');
        }
      })
    )
  );

  router.post(
    '/api/snapshots/:id/approve',
    requirePermission('inventory.write')(
      auditLog('inventory_snapshot', 'update')(async (request: AuthenticatedRequest, env: Env, params?: Record<string, string>) => {
        try {
          const approved = await snapshotService.approveSnapshot(env, params!.id, request.userId!);
          return successResponse(approved);
        } catch (error) {
          console.error('Error approving snapshot:', error);
          if (error instanceof Error && error.message.includes('not found')) {
            return ErrorResponses.notFound('Snapshot');
          }
          return ErrorResponses.databaseError('Failed to approve snapshot');
        }
      })
    )
  );

  router.post(
    '/api/snapshots/bulk',
    requirePermission('inventory.write')(
      auditLog('inventory_snapshot', 'create')(async (request: AuthenticatedRequest, env: Env) => {
        try {
          const body: any = await request.json();
          console.log('[DEBUG] Bulk Snapshots Request:', {
            clerkId: request.userId,
            dbUserId: request.dbUserId,
            firstProduct: body.snapshots?.[0]?.product_id,
            firstBranch: body.snapshots?.[0]?.branch_id
          });

          const snapshots = Array.isArray(body?.snapshots) ? body.snapshots : [];
          if (!snapshots.length) {
            return ErrorResponses.badRequest('Snapshots are required');
          }
          const created = await snapshotService.createBulkSnapshots(
            env,
            snapshots.map((snapshot: any) => ({
              branch_id: snapshot.branch_id,
              product_id: snapshot.product_id,
              morning_count: Number(snapshot.morning_count),
              notes: snapshot.notes,
              created_by: request.dbUserId ?? request.userId!,
            }))
          );
          return createdResponse(created);
        } catch (error) {
          console.error('Error creating bulk snapshots:', error);
          return ErrorResponses.databaseError(
            `Failed to create bulk snapshots: ${error instanceof Error ? error.message : String(error)}`
          );
        }
      })
    )
  );
}
