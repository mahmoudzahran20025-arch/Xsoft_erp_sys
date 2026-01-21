/**
 * Approval Routes
 * 
 * Generic endpoints for workflow status transitions.
 * Requirements: 15.3, 15.5
 */

import { Router } from '../router';
import { Env } from '../types/env';
import { successResponse, ErrorResponses } from '../utils/response';
import { AuthenticatedRequest, requirePermission } from '../middleware';
import * as workflowService from '../services/workflow';
import { WorkflowStatus } from '../types/workflow';
import { type UserRole } from '../auth-constants';

export function registerApprovalRoutes(router: Router): void {
  const transitionHandler = (newStatus: WorkflowStatus) => {
    return async (request: AuthenticatedRequest, env: Env, params?: Record<string, string>) => {
      try {
        const { entity, id } = params!;
        const user = {
          id: request.userId!,
          role: request.role! as UserRole,
          ip_address: request.headers.get('CF-Connecting-IP') || 'unknown',
        };

        const updatedEntity = await workflowService.transitionStatus(env, entity, id, newStatus, user);
        return successResponse(updatedEntity);
      } catch (error) {
        console.error(`Error transitioning status to ${newStatus}:`, error);
        if (error instanceof Error) {
          return ErrorResponses.badRequest(error.message);
        }
        return ErrorResponses.internalError('Failed to transition status');
      }
    };
  };

  // Requirement 15.3: Implement POST /api/:entity/:id/submit
  router.post('/api/:entity/:id/submit', requirePermission('*:write')(transitionHandler(WorkflowStatus.SUBMITTED)));

  // Requirement 15.3: Implement POST /api/:entity/:id/approve
  router.post('/api/:entity/:id/approve', requirePermission('*:approve')(transitionHandler(WorkflowStatus.APPROVED)));

  // Requirement 15.3: Implement POST /api/:entity/:id/reject
  router.post('/api/:entity/:id/reject', requirePermission('*:approve')(transitionHandler(WorkflowStatus.REJECTED)));
}
