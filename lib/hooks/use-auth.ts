'use client'

/**
 * Auth Hooks
 * 
 * Re-exports from the centralized AuthProvider.
 * For backward compatibility with existing code.
 */

// Re-export all hooks from the auth provider
export {
  useAuth,
  usePermission,
  useAnyPermission,
  useAllPermissions,
} from '@/lib/providers/auth-provider'

import { useAuth } from '@/lib/providers/auth-provider'
import type { UserRole } from '@/shared/auth'

/**
 * @deprecated Use useAuth() hook instead
 * Kept for backward compatibility
 */
export function useCurrentUser() {
  const { user, isLoading } = useAuth()
  return {
    user,
    clerkUser: null, // Not used anymore
    isLoaded: !isLoading,
    loading: isLoading,
  }
}

/**
 * Hook to check if the current user has a specific role
 */
export function useRole(allowedRoles: UserRole[]): boolean {
  const { user, isLoading } = useAuth()
  if (isLoading || !user) return false
  return allowedRoles.includes(user.role as UserRole)
}

/**
 * Hook to check if the current user can access a specific branch
 */
export function useCanAccessBranch(branchId: string | null | undefined): boolean {
  const { canAccessBranch, isLoading } = useAuth()
  if (isLoading || !branchId) return false
  return canAccessBranch(branchId)
}
