/**
 * Audit Middleware
 * 
 * Automatically logs CUD (Create, Update, Delete) operations
 * Requirements: 20.1, 20.2
 */

import { Env } from '../types/env';
import { AuthenticatedRequest } from './auth';
import * as auditService from '../services/audit';

/**
 * Middleware to log audit trails for CUD operations
 */
export function auditLog(
  entity_type: string,
  action: 'create' | 'update' | 'delete'
) {
  return function (
    handler: (request: AuthenticatedRequest, env: Env, params?: Record<string, string>) => Promise<Response>
  ) {
    return async (request: AuthenticatedRequest, env: Env, params?: Record<string, string>): Promise<Response> => {
      const response = await handler(request, env, params);

      // Only log successful operations
      if (response.ok && request.userId) {
        try {
          const changes: Record<string, any> = {};
          let entity_id = params?.id || '';

          if (action === 'create' || action === 'update') {
            const responseData = await response.clone().json() as { data: { id?: string } };
            changes.after = responseData.data;
            if (action === 'create') {
              if (responseData.data.id) {
                entity_id = responseData.data.id;
              }
            }
          }

          await auditService.createLog(env, {
            user_id: request.dbUserId ?? request.userId!,
            action,
            entity_type,
            entity_id,
            changes,
            ip_address: request.headers.get('CF-Connecting-IP') || 'unknown',
          });
        } catch (error) {
          console.error('Failed to create audit log:', error);
        }
      }

      return response;
    };
  };
}
