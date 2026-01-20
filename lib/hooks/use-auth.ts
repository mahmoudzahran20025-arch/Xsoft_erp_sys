'use client'

import { useUser } from '@clerk/nextjs'
import { useEffect, useState } from 'react'
import type { User } from '@/db/schema'
import { ROLE_PERMISSIONS, type UserRole } from '@/lib/auth-constants'
import { shouldSkipAuth, DEV_MOCK_USER } from '@/lib/config'

/**
 * Hook to get the current user from the local database
 * This fetches the user data including role and branch information
 * In development mode with SKIP_AUTH_IN_DEV, returns mock user
 */
export function useCurrentUser() {
  const { user: clerkUser, isLoaded } = useUser()
  const [dbUser, setDbUser] = useState<User | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    async function fetchUser() {
      // In development mode with skip auth, return mock user
      if (shouldSkipAuth()) {
        setDbUser(DEV_MOCK_USER as User)
        setLoading(false)
        return
      }

      if (!isLoaded || !clerkUser) {
        setLoading(false)
        return
      }

      try {
        const baseUrl = process.env.NEXT_PUBLIC_API_BASE_URL || 'http://localhost:8787'
        const response = await fetch(`${baseUrl}/api/users/me`)
        if (response.ok) {
          const data = await response.json()
          setDbUser(data.user || data.data)
        }
      } catch (error) {
        console.error('Error fetching user:', error)
      } finally {
        setLoading(false)
      }
    }

    fetchUser()
  }, [clerkUser, isLoaded])

  return {
    user: dbUser,
    clerkUser,
    isLoaded: isLoaded && !loading,
    loading,
  }
}

/**
 * Hook to check if the current user has a specific permission
 * Requirements: 1.7, 1.8, 1.9, 1.10
 */
export function usePermission(permission: string): boolean {
  const { user } = useCurrentUser()

  if (!user) {
    return false
  }

  const rolePermissions = ROLE_PERMISSIONS[user.role as UserRole] as readonly string[]
  return rolePermissions.includes(permission)
}

/**
 * Hook to check if the current user has a specific role
 * Requirements: 1.7, 1.8, 1.9, 1.10
 */
export function useRole(allowedRoles: UserRole[]): boolean {
  const { user } = useCurrentUser()

  if (!user) {
    return false
  }

  return allowedRoles.includes(user.role as UserRole)
}

/**
 * Hook to check if the current user can access a specific branch
 */
export function useCanAccessBranch(branchId: string | null | undefined): boolean {
  const { user } = useCurrentUser()

  if (!user || !branchId) {
    return false
  }

  // Admins and Managers can access all branches
  if (user.role === 'Admin' || user.role === 'Manager') {
    return true
  }

  // Cashiers and Staff can only access their assigned branch
  return user.branch_id === branchId
}
