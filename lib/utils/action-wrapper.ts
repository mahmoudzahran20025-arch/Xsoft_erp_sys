/**
 * Action Wrapper Utilities
 * 
 * Helper functions to wrap server actions with consistent error handling,
 * authentication, and authorization checks
 */

import { auth } from '@clerk/nextjs/server'
import { db } from '@/lib/db'
import { users } from '@/db/schema'
import { eq } from 'drizzle-orm'
import {
  AuthenticationError,
  AuthorizationError,
  handleError,
  validateOrThrow,
} from './error-handler'
import type { z } from 'zod'

/**
 * Get authenticated user from database
 */
export async function getAuthenticatedUser() {
  const { userId } = await auth()

  if (!userId) {
    throw new AuthenticationError('You must be logged in to perform this action')
  }

  const user = await db.query.users.findFirst({
    where: eq(users.clerk_id, userId),
  })

  if (!user) {
    throw new AuthenticationError('User not found in database')
  }

  if (!user.active) {
    throw new AuthorizationError('Your account has been deactivated')
  }

  return user
}

/**
 * Check if user has required role
 */
export function requireRole(
  user: { role: string },
  allowedRoles: string[]
): void {
  if (!allowedRoles.includes(user.role)) {
    throw new AuthorizationError(
      `This action requires one of the following roles: ${allowedRoles.join(', ')}`
    )
  }
}

/**
 * Check if user can access branch
 */
export function requireBranchAccess(
  user: { role: string; branch_id: string },
  branchId: string
): void {
  // Admins and Managers can access all branches
  if (user.role === 'Admin' || user.role === 'Manager') {
    return
  }

  // Other users can only access their assigned branch
  if (user.branch_id !== branchId) {
    throw new AuthorizationError('You do not have access to this branch')
  }
}

/**
 * Wrap server action with authentication
 */
export function withAuth<T extends (...args: any[]) => Promise<any>>(
  action: (user: Awaited<ReturnType<typeof getAuthenticatedUser>>, ...args: Parameters<T>) => ReturnType<T>
): T {
  return (async (...args: Parameters<T>) => {
    try {
      const user = await getAuthenticatedUser()
      return await action(user, ...args)
    } catch (error) {
      return handleError(error)
    }
  }) as T
}

/**
 * Wrap server action with authentication and role check
 */
export function withAuthAndRole<T extends (...args: any[]) => Promise<any>>(
  allowedRoles: string[],
  action: (user: Awaited<ReturnType<typeof getAuthenticatedUser>>, ...args: Parameters<T>) => ReturnType<T>
): T {
  return (async (...args: Parameters<T>) => {
    try {
      const user = await getAuthenticatedUser()
      requireRole(user, allowedRoles)
      return await action(user, ...args)
    } catch (error) {
      return handleError(error)
    }
  }) as T
}

/**
 * Wrap server action with validation
 */
export function withValidation<TSchema extends z.ZodSchema, T extends (...args: any[]) => Promise<any>>(
  schema: TSchema,
  action: (validatedData: z.infer<TSchema>, ...args: any[]) => ReturnType<T>
): T {
  return (async (data: unknown, ...args: any[]) => {
    try {
      const validatedData = validateOrThrow(schema, data)
      return await action(validatedData, ...args)
    } catch (error) {
      return handleError(error)
    }
  }) as T
}

/**
 * Wrap server action with authentication, role check, and validation
 */
export function withAuthRoleAndValidation<TSchema extends z.ZodSchema, T extends (...args: any[]) => Promise<any>>(
  allowedRoles: string[],
  schema: TSchema,
  action: (
    user: Awaited<ReturnType<typeof getAuthenticatedUser>>,
    validatedData: z.infer<TSchema>,
    ...args: any[]
  ) => ReturnType<T>
): T {
  return (async (data: unknown, ...args: any[]) => {
    try {
      const user = await getAuthenticatedUser()
      requireRole(user, allowedRoles)
      const validatedData = validateOrThrow(schema, data)
      return await action(user, validatedData, ...args)
    } catch (error) {
      return handleError(error)
    }
  }) as T
}

/**
 * Standard success response
 */
export function successResponse<T>(data: T, message?: string) {
  return {
    success: true as const,
    data,
    message,
  }
}

/**
 * Type for action responses
 */
export type ActionResponse<T> =
  | {
      success: true
      data: T
      message?: string
    }
  | {
      success: false
      error: string
      errors?: Record<string, string>
    }
