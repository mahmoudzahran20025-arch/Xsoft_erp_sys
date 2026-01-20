/**
 * User Routes
 *
 * HTTP endpoints for user data needed by frontend.
 */

import { Router } from '../router';
import { Env } from '../types/env';
import { successResponse, ErrorResponses } from '../utils/response';
import { AuthenticatedRequest, requireAuth } from '../middleware';
import { getDatabase, schema } from '../db';
import { eq } from 'drizzle-orm';

export function registerUserRoutes(router: Router): void {
  // Get current user info (used by frontend auth helpers)
  router.get('/api/users/me', requireAuth(async (request: AuthenticatedRequest, _env: Env) => {
    try {
      const db = getDatabase();
      const userId = request.userId;

      if (!userId) {
        return ErrorResponses.unauthorized('Unauthorized');
      }

      const [user] = await db
        .select()
        .from(schema.users)
        .where(eq(schema.users.clerk_id, userId))
        .limit(1);

      if (!user) {
        return ErrorResponses.notFound('User');
      }

      return successResponse(user);
    } catch (error) {
      console.error('Error fetching current user:', error);
      return ErrorResponses.databaseError('Failed to fetch user');
    }
  }));

  // List active users (for task assignment)
  router.get('/api/users', requireAuth(async (_request: AuthenticatedRequest, _env: Env) => {
    try {
      const db = getDatabase();
      const users = await db
        .select()
        .from(schema.users)
        .where(eq(schema.users.active, true));

      return successResponse(users);
    } catch (error) {
      console.error('Error listing users:', error);
      return ErrorResponses.databaseError('Failed to list users');
    }
  }));
}
