/**
 * Users Routes V2 - SQL-First Architecture
 *
 * HTTP endpoints for user data.
 * Uses UsersRepository for data access (no Drizzle).
 */

import { Router } from '../router';
import { Env } from '../types/env';
import { successResponse, createdResponse, ErrorResponses } from '../utils/response';
import { AuthenticatedRequest, requireAuth, requirePermission } from '../middleware';
import { initSQLExecutor } from '../db/sql/executor';
import { getUsersRepository } from '../repositories';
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

export function registerUserRoutesV2(router: Router): void {

    /**
     * Get current user info with permissions
     */
    router.get('/api/users/me', requireAuth(async (request: AuthenticatedRequest, env: Env) => {
        try {
            initSQLExecutor(env.DB);
            const userRepo = getUsersRepository();
            const clerkId = request.userId;

            if (!clerkId) {
                return ErrorResponses.unauthorized('Unauthorized');
            }

            const user = await userRepo.findByClerkId(clerkId);

            if (!user) {
                return ErrorResponses.notFound('User');
            }

            // Validate role and get permissions
            const role = isValidRole(user.role) ? user.role : 'Staff';
            const permissions = [...getRolePermissions(role as UserRole)];
            const branchAccess = getBranchAccess(role as UserRole, user.branch_id);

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
     * List users with optional filters
     */
    router.get('/api/users', requireAuth(async (request: AuthenticatedRequest, env: Env) => {
        try {
            initSQLExecutor(env.DB);
            const userRepo = getUsersRepository();
            const url = new URL(request.url);
            const branch_id = url.searchParams.get('branch_id') || undefined;
            const role = url.searchParams.get('role') || undefined;
            const activeParam = url.searchParams.get('active');
            const active = activeParam === 'true' ? true : activeParam === 'false' ? false : undefined;
            const page = parseInt(url.searchParams.get('page') || '1');
            const limit = parseInt(url.searchParams.get('limit') || '50');

            const result = await userRepo.findAll({ branch_id, role, active, page, limit });

            return successResponse(result.data);
        } catch (error) {
            console.error('Error listing users:', error);
            return ErrorResponses.databaseError('Failed to list users');
        }
    }));

    /**
     * Create new user
     */
    router.post('/api/users', requirePermission('users.create')(async (request: AuthenticatedRequest, env: Env) => {
        try {
            initSQLExecutor(env.DB);
            const userRepo = getUsersRepository();
            const body: any = await request.json();

            // Validation
            const { CreateUserSchema } = await import('../../../shared/schemas/users');
            const validation = CreateUserSchema.safeParse(body);

            if (!validation.success) {
                return ErrorResponses.badRequest(validation.error.issues[0].message);
            }

            const data = validation.data;

            const result = await userRepo.create({
                clerk_id: data.clerk_id || `pending_${crypto.randomUUID()}`,
                email: data.email,
                full_name: data.full_name,
                role: data.role,
                branch_id: data.branch_id ?? undefined,
                hourly_rate: data.hourly_rate,
            });

            // Fetch the created user to return full data
            const newUser = await userRepo.findById(result.id);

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
    router.put('/api/users/:id', requirePermission('users.update')(async (request: AuthenticatedRequest, env: Env, params?: Record<string, string>) => {
        try {
            initSQLExecutor(env.DB);
            const userRepo = getUsersRepository();
            const body: any = await request.json();
            const userId = params!.id;

            // Check if user exists
            const existing = await userRepo.findById(userId);
            if (!existing) {
                return ErrorResponses.notFound('User');
            }

            // Validation
            const { UpdateUserSchema } = await import('../../../shared/schemas/users');
            const validation = UpdateUserSchema.safeParse(body);

            if (!validation.success) {
                return ErrorResponses.badRequest(validation.error.issues[0].message);
            }

            const data = validation.data;

            await userRepo.update(userId, {
                full_name: data.full_name,
                role: data.role,
                branch_id: data.branch_id,
                hourly_rate: data.hourly_rate,
                active: data.active,
            });

            // Fetch updated user
            const updatedUser = await userRepo.findById(userId);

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
    router.delete('/api/users/:id', requirePermission('users.delete')(async (_request: AuthenticatedRequest, env: Env, params?: Record<string, string>) => {
        try {
            initSQLExecutor(env.DB);
            const userRepo = getUsersRepository();
            const userId = params!.id;

            // Check if user exists
            const existing = await userRepo.findById(userId);
            if (!existing) {
                return ErrorResponses.notFound('User');
            }

            // Soft delete: set active = false
            await userRepo.update(userId, { active: false });

            return successResponse({ message: 'User deactivated successfully' });
        } catch (error) {
            console.error('Error deleting user:', error);
            return ErrorResponses.databaseError('Failed to delete user');
        }
    }));
}
