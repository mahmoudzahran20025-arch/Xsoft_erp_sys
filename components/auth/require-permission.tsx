'use client'

import { usePermission } from '@/lib/hooks/use-auth'
import type { ReactNode } from 'react'

interface RequirePermissionProps {
  permission: string
  children: ReactNode
  fallback?: ReactNode
}

/**
 * Component that only renders children if user has the required permission
 * Requirements: 1.7, 1.8, 1.9, 1.10
 */
export function RequirePermission({
  permission,
  children,
  fallback = null,
}: RequirePermissionProps) {
  const hasPermission = usePermission(permission)

  if (!hasPermission) {
    return <>{fallback}</>
  }

  return <>{children}</>
}
