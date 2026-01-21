/**
 * User Routes
 *
 * HTTP endpoints for user data needed by frontend.
 */

import { Router } from '../router';
import { Env } from '../types/env';
import { successResponse, createdResponse, ErrorResponses } from '../utils/response';
import { eq, desc } from 'drizzle-orm';
import { AuthenticatedRequest, requireAuth, requirePermission } from '../middleware';
import { getDatabase, schema } from '../db';
import {
  getRolePermissions,
  type UserRole,
  isValidRole
} from '../auth-constants';

// Multi-branch roles that can access all branches
const MULTI_BRANCH_ROLES: UserRole[] = ['Admin', 'Manager', 'OperationsManager', 'FinanceManager'];

/**
 * Calculate branch access based on role
 */
function getBranchAccess(role: UserRole, branchId: string | null): 'all' | string | null {
  if (MULTI_BRANCH_ROLES.includes(role)) {
    return 'all';
  }
  return branchId;
}

export function registerUserRoutes(router: Router): void {
  /**
   * Get current user info with permissions
   * Returns: user data, permissions array, and branch access
   */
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

      // Validate role and get permissions
      const role = isValidRole(user.role) ? user.role : 'Staff';
      const permissions = [...getRolePermissions(role as UserRole)];
      const branchAccess = getBranchAccess(role as UserRole, user.branch_id);

      // Return enhanced response
      return successResponse({
        user: {
          id: user.id,
          clerk_id: user.clerk_id,
          email: user.email,
          full_name: user.full_name,
          role: user.role,
          branch_id: user.branch_id,
          hourly_rate: user.hourly_rate,
          active: user.active,
          created_at: user.created_at,
          updated_at: user.updated_at,
        },
        permissions,
        branchAccess,
        defaultBranch: user.branch_id,
      });
    } catch (error) {
      console.error('Error fetching current user:', error);
      return ErrorResponses.databaseError('Failed to fetch user');
    }
  }));

  /**
   * List users with branch details
   */
  router.get('/api/users', requireAuth(async (_request: AuthenticatedRequest, _env: Env) => {
    try {
      const db = getDatabase();
      const { sql } = await import('drizzle-orm');

      const users = await db
        .select({
          id: schema.users.id,
          clerk_id: schema.users.clerk_id,
          full_name: schema.users.full_name,
          email: schema.users.email,
          role: schema.users.role,
          branch_id: schema.users.branch_id,
          active: schema.users.active,
          created_at: schema.users.created_at,

          branch_name: sql<string>`(select name from branches where branches.id = ${schema.users.branch_id})`
        })
        .from(schema.users)
        .orderBy(desc(schema.users.created_at));

      return successResponse(users);
    } catch (error) {
      console.error('Error listing users:', error);
      return ErrorResponses.databaseError('Failed to list users');
    }
  }));

  /**
   * Create new user
   */
  router.post('/api/users', requirePermission('users.create')(async (request: AuthenticatedRequest, _env: Env) => {
    try {
      const db = getDatabase();
      const body: any = await request.json();

      // Zod Validation
      const { CreateUserSchema } = await import('../../../shared/schemas/users');
      const validation = CreateUserSchema.safeParse(body);

      if (!validation.success) {
        return ErrorResponses.badRequest(validation.error.issues[0].message);
      }

      const data = validation.data;

      // Check if user already exists (by email) - implicit via Unique constraint catch, but specific check is better
      // For now relying on DB constraint for atomic check

      const now = new Date().toISOString();
      const [newUser] = await db.insert(schema.users).values({
        clerk_id: data.clerk_id || `pending_${crypto.randomUUID()}`,
        email: data.email,
        full_name: data.full_name,
        role: data.role,
        branch_id: data.branch_id,
        active: data.active,
        hourly_rate: data.hourly_rate,
        created_at: now,
        updated_at: now
      } as any).returning();

      return createdResponse(newUser);
    } catch (error) {
      console.error('Error creating user:', error);
      if ((error as any).message?.includes('UNIQUE')) {
        return ErrorResponses.badRequest('User with this email or ID already exists');
      }
      return ErrorResponses.databaseError('Failed to create user');
    }
  }));

  /**
   * Update user
   */
  router.put('/api/users/:id', requirePermission('users.edit')(async (request: AuthenticatedRequest, _env: Env, params?: Record<string, string>) => {
    try {
      const db = getDatabase();
      const body: any = await request.json();
      const userId = params!.id;

      // Check if user exists
      const [existing] = await db
        .select()
        .from(schema.users)
        .where(eq(schema.users.id, userId))
        .limit(1);

      if (!existing) {
        return ErrorResponses.notFound('User');
      }

      // Zod Validation
      const { UpdateUserSchema } = await import('../../../shared/schemas/users');
      const validation = UpdateUserSchema.safeParse(body);

      if (!validation.success) {
        return ErrorResponses.badRequest(validation.error.issues[0].message);
      }

      const data = validation.data;

      // Build update data (only include provided fields from trusted schema output)
      const updateData: any = {
        updated_at: new Date().toISOString(),
        ...data
      };

      // Cleanup undefineds if safeParse returns them (partial)
      Object.keys(updateData).forEach(key => updateData[key] === undefined && delete updateData[key]);

      const [updatedUser] = await db
        .update(schema.users)
        .set(updateData)
        .where(eq(schema.users.id, userId))
        .returning();

      return successResponse(updatedUser);
    } catch (error) {
      console.error('Error updating user:', error);
      if ((error as any).message?.includes('UNIQUE')) {
        return ErrorResponses.badRequest('Email already in use');
      }
      return ErrorResponses.databaseError('Failed to update user');
    }
  }));

  /**
   * Delete user (soft delete by setting active = false)
   */
  router.delete('/api/users/:id', requirePermission('users.delete')(async (_request: AuthenticatedRequest, _env: Env, params?: Record<string, string>) => {
    try {
      const db = getDatabase();
      const userId = params!.id;

      // Check if user exists
      const [existing] = await db
        .select()
        .from(schema.users)
        .where(eq(schema.users.id, userId))
        .limit(1);

      if (!existing) {
        return ErrorResponses.notFound('User');
      }

      // Soft delete: set active = false instead of hard delete
      // This preserves data integrity and audit trails
      await db
        .update(schema.users)
        .set({
          active: false,
          updated_at: new Date().toISOString(),
        })
        .where(eq(schema.users.id, userId));

      return successResponse({ message: 'User deactivated successfully' });
    } catch (error) {
      console.error('Error deleting user:', error);
      return ErrorResponses.databaseError('Failed to delete user');
    }
  }));
}
