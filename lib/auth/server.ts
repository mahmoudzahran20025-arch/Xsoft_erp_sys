/**
 * Server Auth Helper
 * 
 * Unified helper for server-side authentication in Server Actions.
 * Handles dev bypass and permission checking.
 */

import { auth } from '@clerk/nextjs/server'
import { redirect } from 'next/navigation'
import { api } from '@/lib/api-client'
import type { AuthUser } from '@/shared/auth'
import { getRolePermissions, type UserRole } from '@/shared/auth'
import { shouldSkipAuth, DEV_MOCK_USER } from '@/lib/config'

/**
 * Get the current authenticated user for Server Actions
 * Handles dev mode bypass automatically
 */
export async function getServerUser(): Promise<AuthUser | null> {
    // Dev mode bypass
    if (shouldSkipAuth()) {
        return DEV_MOCK_USER as AuthUser
    }

    const { userId } = await auth()
    if (!userId) {
        return null
    }

    try {
        const response = await api.get('/api/users/me')
        return (response as any).data || (response as any).user || null
    } catch (error) {
        console.error('Error fetching server user:', error)
        return null
    }
}

/**
 * Require authentication for Server Action
 * Returns user or redirects to sign-in
 */
export async function requireServerAuth(): Promise<AuthUser> {
    const user = await getServerUser()
    if (!user) {
        redirect('/sign-in')
    }
    return user
}

/**
 * Check if current user has a specific permission
 */
export async function serverHasPermission(permission: string): Promise<boolean> {
    const user = await getServerUser()
    if (!user) return false

    const permissions = getRolePermissions(user.role as UserRole)
    return permissions.includes(permission)
}

/**
 * Require a specific permission for Server Action
 * Throws error if user doesn't have permission
 */
export async function requireServerPermission(permission: string): Promise<AuthUser> {
    const user = await requireServerAuth()

    const permissions = getRolePermissions(user.role as UserRole)
    if (!permissions.includes(permission)) {
        throw new Error(`Permission denied: ${permission}`)
    }

    return user
}

/**
 * Require any of the specified permissions
 */
export async function requireAnyServerPermission(requiredPermissions: string[]): Promise<AuthUser> {
    const user = await requireServerAuth()

    const permissions = getRolePermissions(user.role as UserRole)
    const hasAny = requiredPermissions.some(p => permissions.includes(p))

    if (!hasAny) {
        throw new Error(`Permission denied: requires one of ${requiredPermissions.join(', ')}`)
    }

    return user
}

/**
 * Create a protected server action wrapper
 * Usage:
 * const action = withServerAuth('inventory.write', async (user) => { ... })
 */
export function withServerAuth<T>(
    permission: string,
    handler: (user: AuthUser) => Promise<T>
): () => Promise<T> {
    return async () => {
        const user = await requireServerPermission(permission)
        return handler(user)
    }
}

/**
 * Create a protected server action that takes arguments
 * Usage:
 * const action = withServerAuthArgs('inventory.write', async (user, args) => { ... })
 */
export function withServerAuthArgs<TArgs, TResult>(
    permission: string,
    handler: (user: AuthUser, args: TArgs) => Promise<TResult>
): (args: TArgs) => Promise<TResult> {
    return async (args: TArgs) => {
        const user = await requireServerPermission(permission)
        return handler(user, args)
    }
}
