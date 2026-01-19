import { auth, currentUser } from '@clerk/nextjs/server'
import { redirect } from 'next/navigation'
import { eq } from 'drizzle-orm'
import { getDb } from '@/lib/db'
import { users, type User } from '@/db/schema'
import { ROLE_PERMISSIONS, type UserRole, isValidRole, getRolePermissions } from './auth-constants'

// Re-export for backward compatibility
export { ROLE_PERMISSIONS, type UserRole, isValidRole, getRolePermissions }

/**
 * Get the current authenticated user from Clerk
 * Requirements: 1.4
 */
export async function getCurrentClerkUser() {
  const { userId } = await auth()
  if (!userId) {
    return null
  }

  const user = await currentUser()
  return user
}

/**
 * Get the current user from the local database
 * This includes role and branch information
 * Requirements: 1.2, 1.3
 */
export async function getCurrentUser(db: ReturnType<typeof getDb>): Promise<User | null> {
  const clerkUser = await getCurrentClerkUser()
  if (!clerkUser) {
    return null
  }

  const [user] = await db
    .select()
    .from(users)
    .where(eq(users.clerk_id, clerkUser.id))
    .limit(1)

  return user || null
}

/**
 * Require authentication - redirect to sign-in if not authenticated
 * Requirements: 1.6
 */
export async function requireAuth() {
  const { userId } = await auth()
  if (!userId) {
    redirect('/sign-in')
  }
  return userId
}

/**
 * Require a specific role - redirect to unauthorized if user doesn't have the role
 * Requirements: 1.7, 1.8, 1.9, 1.10
 */
export async function requireRole(
  db: ReturnType<typeof getDb>,
  allowedRoles: UserRole[]
): Promise<User> {
  await requireAuth()
  const user = await getCurrentUser(db)

  if (!user) {
    redirect('/sign-in')
  }

  if (!allowedRoles.includes(user.role)) {
    redirect('/unauthorized')
  }

  return user
}

/**
 * Check if the current user has a specific permission
 * Requirements: 1.7, 1.8, 1.9, 1.10
 */
export async function hasPermission(
  db: ReturnType<typeof getDb>,
  permission: string
): Promise<boolean> {
  const user = await getCurrentUser(db)
  if (!user) {
    return false
  }

  const rolePermissions = ROLE_PERMISSIONS[user.role] as readonly string[]
  return rolePermissions.includes(permission)
}

/**
 * Require a specific permission - throw error if user doesn't have it
 * Requirements: 1.7, 1.8, 1.9, 1.10
 */
export async function requirePermission(
  db: ReturnType<typeof getDb>,
  permission: string
): Promise<User> {
  const user = await getCurrentUser(db)
  if (!user) {
    redirect('/sign-in')
  }

  const rolePermissions = ROLE_PERMISSIONS[user.role] as readonly string[]
  if (!rolePermissions.includes(permission)) {
    throw new Error(`Permission denied: ${permission}`)
  }

  return user
}

/**
 * Check if user can access a specific branch
 * Admins and Managers can access all branches
 * Cashiers and Staff can only access their assigned branch
 */
export async function canAccessBranch(
  db: ReturnType<typeof getDb>,
  branchId: string
): Promise<boolean> {
  const user = await getCurrentUser(db)
  if (!user) {
    return false
  }

  // Admins and Managers can access all branches
  if (user.role === 'Admin' || user.role === 'Manager') {
    return true
  }

  // Cashiers and Staff can only access their assigned branch
  return user.branch_id === branchId
}
