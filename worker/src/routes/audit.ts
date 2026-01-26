/**
 * Audit Routes
 * 
 * API endpoints for viewing audit logs
 * Requirements: 20.3, 20.4, 20.5
 */

import { Router } from '../router';
import { Env } from '../types/env';
import { successResponse, ErrorResponses } from '../utils/response';
import { AuthenticatedRequest, requirePermission } from '../middleware';
import * as auditService from '../services/audit';

export function registerAuditRoutes(router: Router): void {
  /**
   * POST /api/audit - Create audit log
   */
  router.post(
    '/api/audit',
    requirePermission('audit.read')(async (request: AuthenticatedRequest, env: Env) => {
      try {
        const body: any = await request.json();

        if (!body.action || !body.entity_type || !body.entity_id) {
          return ErrorResponses.badRequest('Missing required audit fields');
        }

        await auditService.createLog(env, {
          user_id: request.userId || 'system',
          action: body.action,
          entity_type: body.entity_type,
          entity_id: body.entity_id,
          changes: body.changes,
          ip_address: request.headers.get('CF-Connecting-IP') || 'unknown'
        });

        return successResponse({ success: true });
      } catch (error) {
        console.error('Error creating audit log:', error);
        return ErrorResponses.databaseError('Failed to create audit log');
      }
    })
  );

  /**
   * GET /api/audit/logs - List audit logs (admin only)
   */
  router.get(
    '/api/audit/logs',
    requirePermission('audit:read')(async (request: AuthenticatedRequest, env: Env) => {
      try {
        const url = new URL(request.url);
        const options = {
          page: parseInt(url.searchParams.get('page') || '1', 10),
          limit: parseInt(url.searchParams.get('limit') || '50', 10),
          user_id: url.searchParams.get('user_id') || undefined,
          entity_type: url.searchParams.get('entity_type') || undefined,
          entity_id: url.searchParams.get('entity_id') || undefined,
        };

        const result = await auditService.list(env, options);
        return successResponse(result.data, result.meta);
      } catch (error) {
        console.error('Error listing audit logs:', error);
        return ErrorResponses.databaseError('Failed to list audit logs');
      }
    })
  );
}
