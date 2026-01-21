/**
 * Shared Auth Module - Types
 * Shared type definitions for authentication and authorization
 */

import type { UserRole } from './roles'

/**
 * Branch access types
 */
export type BranchAccess =
    | 'all'           // Admin/Manager - can access all branches
    | string[]        // Specific branch IDs
    | null            // No branch assigned

/**
 * Authenticated user data returned from /api/users/me
 */
export interface AuthUser {
    id: string
    clerk_id: string
    email: string
    full_name: string
    role: UserRole
    branch_id: string | null
    active: boolean
    created_at: Date | string
    updated_at: Date | string
}

/**
 * Auth context data (includes computed fields)
 */
export interface AuthContextData {
    user: AuthUser | null
    permissions: string[]
    branchAccess: BranchAccess
    defaultBranch: string | null
    isLoading: boolean
    isError: boolean
    error: string | null
}

/**
 * Response from /api/users/me endpoint
 */
export interface AuthMeResponse {
    success: boolean
    data: {
        user: AuthUser
        permissions: string[]
        branchAccess: BranchAccess
        defaultBranch: string | null
    }
}

/**
 * Roles that can access multiple branches
 */
export const MULTI_BRANCH_ROLES: UserRole[] = ['Admin', 'Manager', 'OperationsManager', 'FinanceManager']

/**
 * Check if a role can access multiple branches
 */
export function isMultiBranchRole(role: UserRole): boolean {
    return MULTI_BRANCH_ROLES.includes(role)
}

/**
 * Roles that have read-only branch access (their own branch only)
 */
export const SINGLE_BRANCH_ROLES: UserRole[] = ['Cashier', 'Staff', 'HRManager']

/**
 * Check if a role is limited to single branch
 */
export function isSingleBranchRole(role: UserRole): boolean {
    return SINGLE_BRANCH_ROLES.includes(role)
}
