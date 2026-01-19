'use client'

import { useRole } from '@/lib/hooks/use-auth'
import type { UserRole } from '@/lib/auth'
import type { ReactNode } from 'react'

interface RequireRoleProps {
  roles: UserRole[]
  children: ReactNode
  fallback?: ReactNode
}

/**
 * Component that only renders children if user has one of the required roles
 * Requirements: 1.7, 1.8, 1.9, 1.10
 */
export function RequireRole({
  roles,
  children,
  fallback = null,
}: RequireRoleProps) {
  const hasRole = useRole(roles)

  if (!hasRole) {
    return <>{fallback}</>
  }

  return <>{children}</>
}
