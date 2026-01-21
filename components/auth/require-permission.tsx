'use client'

/**
 * RequirePermission Component
 * 
 * Guards content based on user permissions.
 * Shows loading state, proper unauthorized message, or children.
 * Never returns null silently.
 */

import React, { type ReactNode } from 'react'
import { useAuth, usePermission, useAnyPermission } from '@/lib/providers/auth-provider'
import { ShieldAlert, Loader2 } from 'lucide-react'

interface RequirePermissionProps {
  /** Single permission to check */
  permission?: string
  /** Multiple permissions - user must have ANY of these */
  anyOf?: string[]
  /** Multiple permissions - user must have ALL of these */
  allOf?: string[]
  /** Content to render if user has permission */
  children: ReactNode
  /** Custom fallback for unauthorized state */
  fallback?: ReactNode
  /** Whether to show loading skeleton (default: true) */
  showLoading?: boolean
  /** Whether to show unauthorized message (default: true) */
  showUnauthorized?: boolean
}

/**
 * Loading skeleton component
 */
function LoadingSkeleton() {
  return (
    <div className="flex items-center justify-center p-8 animate-pulse">
      <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
    </div>
  )
}

/**
 * Default unauthorized message
 */
function UnauthorizedMessage() {
  return (
    <div className="flex flex-col items-center justify-center p-8 text-center">
      <ShieldAlert className="h-12 w-12 text-destructive mb-4" />
      <h3 className="text-lg font-semibold text-foreground mb-2">
        غير مصرح لك بالوصول
      </h3>
      <p className="text-sm text-muted-foreground max-w-md">
        ليس لديك الصلاحيات اللازمة لعرض هذا المحتوى.
        إذا كنت تعتقد أن هذا خطأ، يرجى التواصل مع مدير النظام.
      </p>
    </div>
  )
}

/**
 * Component that only renders children if user has the required permission(s)
 * Shows proper loading and unauthorized states instead of returning null
 */
export function RequirePermission({
  permission,
  anyOf,
  allOf,
  children,
  fallback,
  showLoading = true,
  showUnauthorized = true,
}: RequirePermissionProps) {
  const { isLoading, can, user } = useAuth()

  // Show loading state
  if (isLoading) {
    if (showLoading) {
      return <LoadingSkeleton />
    }
    return null
  }

  // No user = not authenticated
  if (!user) {
    if (fallback) return <>{fallback}</>
    if (showUnauthorized) return <UnauthorizedMessage />
    return null
  }

  // Check permissions
  let hasPermission = false

  if (permission) {
    // Single permission check
    hasPermission = can(permission)
  } else if (anyOf && anyOf.length > 0) {
    // Any of the permissions
    hasPermission = anyOf.some(p => can(p))
  } else if (allOf && allOf.length > 0) {
    // All of the permissions
    hasPermission = allOf.every(p => can(p))
  } else {
    // No permission specified = always show
    hasPermission = true
  }

  if (!hasPermission) {
    if (fallback) return <>{fallback}</>
    if (showUnauthorized) return <UnauthorizedMessage />
    return null
  }

  return <>{children}</>
}

/**
 * RequireRole Component
 * Guards content based on user role
 */
interface RequireRoleProps {
  /** Allowed roles */
  roles: string[]
  children: ReactNode
  fallback?: ReactNode
  showLoading?: boolean
  showUnauthorized?: boolean
}

export function RequireRole({
  roles,
  children,
  fallback,
  showLoading = true,
  showUnauthorized = true,
}: RequireRoleProps) {
  const { isLoading, user } = useAuth()

  if (isLoading) {
    if (showLoading) return <LoadingSkeleton />
    return null
  }

  if (!user || !roles.includes(user.role)) {
    if (fallback) return <>{fallback}</>
    if (showUnauthorized) return <UnauthorizedMessage />
    return null
  }

  return <>{children}</>
}

/**
 * IfCan Component
 * Conditionally render content based on permission (inline version)
 * Doesn't show loading/unauthorized - just hides content
 */
interface IfCanProps {
  permission: string
  children: ReactNode
}

export function IfCan({ permission, children }: IfCanProps) {
  const hasPermission = usePermission(permission)
  if (!hasPermission) return null
  return <>{children}</>
}

/**
 * IfAnyPermission Component
 * Conditionally render content if user has any of the permissions
 */
interface IfAnyPermissionProps {
  permissions: string[]
  children: ReactNode
}

export function IfAnyPermission({ permissions, children }: IfAnyPermissionProps) {
  const hasAny = useAnyPermission(permissions)
  if (!hasAny) return null
  return <>{children}</>
}
