/**
 * Approval Middleware
 * 
 * Middleware functions for the workflow and approval system.
 * Requirement: 15.2
 */

import { Env } from '../types/env';
import { AuthenticatedRequest } from './auth';
import { ErrorResponses } from '../utils/response';
import { getDatabase, schema } from '../db';
import { eq } from 'drizzle-orm';
import { WorkflowStatus } from '../types/workflow';

/**
 * Middleware to prevent modification of approved records.
 * Requirement 15.2: Prevent modification of approved records
 */
export function preventApprovedModification(_entityType: string) {
  return function(
    handler: (request: AuthenticatedRequest, env: Env, params?: Record<string, string>) => Promise<Response>
  ) {
    return async (request: AuthenticatedRequest, env: Env, params?: Record<string, string>): Promise<Response> => {
      const entityId = params?.id;
      if (!entityId) {
        return handler(request, env, params);
      }

      const db = getDatabase(env);
      // This is a simplified example. A real implementation would need a way
      // to dynamically select the correct table based on entityType.
      const table = schema.documents; // Assuming 'documents' for now

      // @ts-ignore
      const [entity] = await db.select().from(table).where(eq(table.id, entityId));

      if (entity && entity.status === WorkflowStatus.APPROVED) {
        return ErrorResponses.forbidden('Cannot modify an approved record.');
      }

      return handler(request, env, params);
    };
  };
}
