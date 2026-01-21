/**
 * Branch Access Middleware
 * 
 * Validates that users can access the requested branch.
 * Uses X-Branch-Id header for multi-branch roles.
 */

import { Env } from '../types/env';
import { ErrorResponses } from '../utils/response';
import { AuthenticatedRequest } from './auth';
import { type UserRole } from '../auth-constants';
import { getDatabase, schema } from '../db';
import { eq } from 'drizzle-orm';

// Multi-branch roles that can access all branches
const MULTI_BRANCH_ROLES: UserRole[] = ['Admin', 'Manager', 'OperationsManager', 'FinanceManager'];

export interface BranchAwareRequest extends AuthenticatedRequest {
    branchId?: string;
    userBranchId?: string;
}

/**
 * Extract branch ID from request
 * Priority: X-Branch-Id header > query param > user's assigned branch
 */
function extractBranchId(request: Request, userBranchId: string | null): string | null {
    // Check header first (for multi-branch users)
    const headerBranchId = request.headers.get('X-Branch-Id');
    if (headerBranchId) {
        return headerBranchId;
    }

    // Check query param
    const url = new URL(request.url);
    const queryBranchId = url.searchParams.get('branch_id');
    if (queryBranchId) {
        return queryBranchId;
    }

    // Default to user's assigned branch
    return userBranchId;
}

/**
 * Check if user can access a specific branch
 */
function canAccessBranch(role: UserRole, userBranchId: string | null, requestedBranchId: string | null): boolean {
    // Multi-branch roles can access any branch
    if (MULTI_BRANCH_ROLES.includes(role)) {
        return true;
    }

    // Single-branch roles can only access their assigned branch
    if (!requestedBranchId) {
        return true; // No branch specified = allowed
    }

    return userBranchId === requestedBranchId;
}

/**
 * Middleware that adds branch context to request
 * For multi-branch roles: uses X-Branch-Id header
 * For single-branch roles: uses user's assigned branch
 */
export function withBranchContext(
    handler: (request: BranchAwareRequest, env: Env, params?: Record<string, string>) => Promise<Response>
) {
    return async (request: AuthenticatedRequest, env: Env, params?: Record<string, string>): Promise<Response> => {
        const db = getDatabase();
        const userId = request.userId;

        if (!userId) {
            return ErrorResponses.unauthorized('No user ID');
        }

        // Get user to find their branch and role
        const [user] = await db
            .select()
            .from(schema.users)
            .where(eq(schema.users.clerk_id, userId))
            .limit(1);

        if (!user) {
            return ErrorResponses.notFound('User');
        }

        const role = (request.role || user.role) as UserRole;
        const userBranchId = user.branch_id;

        // Determine which branch to use for this request
        const requestedBranchId = extractBranchId(request, userBranchId);

        // Check if user can access this branch
        if (!canAccessBranch(role, userBranchId, requestedBranchId)) {
            return ErrorResponses.forbidden();
        }

        // Add branch info to request
        const branchAwareRequest = request as BranchAwareRequest;
        branchAwareRequest.branchId = requestedBranchId || undefined;
        branchAwareRequest.userBranchId = userBranchId || undefined;

        return handler(branchAwareRequest, env, params);
    };
}

/**
 * Require a specific branch to be present in the request
 */
export function requireBranch(
    handler: (request: BranchAwareRequest, env: Env, params?: Record<string, string>) => Promise<Response>
) {
    return withBranchContext(async (request: BranchAwareRequest, env: Env, params?: Record<string, string>) => {
        if (!request.branchId) {
            return ErrorResponses.badRequest('Branch ID is required');
        }
        return handler(request, env, params);
    });
}
