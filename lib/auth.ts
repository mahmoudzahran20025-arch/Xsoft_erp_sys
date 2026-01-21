/**
 * Server-Side Authentication
 * 
 * This file provides backward-compatible server-side auth utilities.
 * For new code, prefer using lib/auth/server.ts directly.
 */

import { auth, currentUser } from '@clerk/nextjs/server'
import { redirect } from 'next/navigation'
import { api } from '@/lib/api-client'
import type { AuthUser } from '@/shared/auth'
import {
  ROLE_PERMISSIONS,
  type UserRole,
  isValidRole,
  getRolePermissions,
  isMultiBranchRole
} from '@/shared/auth'
import { shouldSkipAuth, DEV_MOCK_USER } from '@/lib/config'

// Re-export for backward compatibility
export { ROLE_PERMISSIONS, type UserRole, isValidRole, getRolePermissions }

/**
 * Get the current authenticated user from Clerk
 */
export async function getCurrentClerkUser() {
  if (shouldSkipAuth()) {
    return { id: DEV_MOCK_USER.clerk_id, ...DEV_MOCK_USER } as any
  }
  const { userId } = await auth()
  if (!userId) {
    return null
  }

  const user = await currentUser()
  return user
}

/**
 * Get the current user from the local database
 */
export async function getCurrentUser(): Promise<AuthUser | null> {
  if (shouldSkipAuth()) {
    return DEV_MOCK_USER as AuthUser
  }
  const clerkUser = await getCurrentClerkUser()
  if (!clerkUser) {
    return null
  }

  try {
    const response = await api.get('/api/users/me')
    // Handle nested response structure from Worker API: { success: true, data: { user: {...}, ... } }
    const responseData = response as any
    const payload = responseData.data || {}
    // Check for user in payload.user (nested) or payload directly (flat/legacy)
    return payload.user || (payload.id ? payload : null) || null
  } catch {
    return null
  }
}

/**
 * Require authentication - redirect to sign-in if not authenticated
 */
export async function requireAuth() {
  if (shouldSkipAuth()) {
    return DEV_MOCK_USER.clerk_id
  }
  const { userId } = await auth()
  if (!userId) {
    redirect('/sign-in')
  }
  return userId
}

/**
 * Require a specific role
 */
export async function requireRole(
  allowedRoles: UserRole[]
): Promise<AuthUser> {
  await requireAuth()
  const user = await getCurrentUser()

  if (!user) {
    redirect('/sign-in')
  }

  if (!allowedRoles.includes(user.role as UserRole)) {
    redirect('/unauthorized')
  }

  return user
}

/**
 * Check if the current user has a specific permission
 */
export async function hasPermission(
  permission: string
): Promise<boolean> {
  const user = await getCurrentUser()
  if (!user) {
    return false
  }

  const rolePermissions = ROLE_PERMISSIONS[user.role as UserRole] as readonly string[]
  return rolePermissions?.includes(permission) || false
}

/**
 * Require a specific permission
 */
export async function requirePermission(
  permission: string
): Promise<AuthUser> {
  const user = await getCurrentUser()
  if (!user) {
    redirect('/sign-in')
  }

  const rolePermissions = ROLE_PERMISSIONS[user.role as UserRole] as readonly string[]
  if (!rolePermissions?.includes(permission)) {
    throw new Error(`Permission denied: ${permission}`)
  }

  return user
}

/**
 * Check if user can access a specific branch
 */
export async function canAccessBranch(
  branchId: string
): Promise<boolean> {
  const user = await getCurrentUser()
  if (!user) {
    return false
  }

  // Multi-branch roles can access all branches
  if (isMultiBranchRole(user.role as UserRole)) {
    return true
  }

  // Single-branch roles can only access their assigned branch
  return user.branch_id === branchId
}
