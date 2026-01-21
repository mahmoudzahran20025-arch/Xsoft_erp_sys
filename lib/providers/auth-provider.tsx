'use client'

/**
 * Auth Provider
 * 
 * Centralized authentication context for the frontend.
 * Fetches user once on mount, caches permissions and branch access.
 */

import React, { createContext, useContext, useEffect, useState, useCallback } from 'react'
import { useUser, useClerk, useAuth as useClerkAuth } from '@clerk/nextjs'
import type { AuthUser, AuthContextData, BranchAccess } from '@/shared/auth'
import { getRolePermissions, isMultiBranchRole, type UserRole } from '@/shared/auth'
import { shouldSkipAuth, DEV_MOCK_USER } from '@/lib/config'
import { API_BASE_URL } from '@/lib/config/api'

interface AuthContextValue extends AuthContextData {
    /** Refresh user data (e.g., after role change) */
    refreshUser: () => Promise<void>
    /** Check if user has a specific permission */
    can: (permission: string) => boolean
    /** Check if user can access a specific branch */
    canAccessBranch: (branchId: string) => boolean
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined)

interface AuthProviderProps {
    children: React.ReactNode
}

export function AuthProvider({ children }: AuthProviderProps) {
    const { user: clerkUser, isLoaded: clerkLoaded } = useUser()
    const { signOut } = useClerk()
    const { getToken } = useClerkAuth()

    const [user, setUser] = useState<AuthUser | null>(null)
    const [permissions, setPermissions] = useState<string[]>([])
    const [branchAccess, setBranchAccess] = useState<BranchAccess>(null)
    const [defaultBranch, setDefaultBranch] = useState<string | null>(null)
    const [isLoading, setIsLoading] = useState(true)
    const [isError, setIsError] = useState(false)
    const [error, setError] = useState<string | null>(null)

    const fetchUser = useCallback(async () => {
        // Development mode bypass
        if (shouldSkipAuth()) {
            const mockUser = DEV_MOCK_USER as AuthUser
            const mockPermissions = getRolePermissions(mockUser.role as UserRole)
            setUser(mockUser)
            setPermissions([...mockPermissions])
            const mockBranchAccess: BranchAccess = isMultiBranchRole(mockUser.role as UserRole)
                ? 'all'
                : (mockUser.branch_id as BranchAccess)
            setBranchAccess(mockBranchAccess)
            setDefaultBranch(mockUser.branch_id)
            setIsLoading(false)
            return
        }

        if (!clerkLoaded) return
        if (!clerkUser) {
            setUser(null)
            setPermissions([])
            setBranchAccess(null)
            setIsLoading(false)
            return
        }

        try {
            setIsLoading(true)
            setIsError(false)
            setError(null)

            const baseUrl = API_BASE_URL

            // Get the Clerk session token to send as Bearer token
            const token = await getToken()

            console.log('[AUTH] Fetching user from:', baseUrl)
            console.log('[AUTH] Token available:', !!token)

            const headers: Record<string, string> = {
                'Content-Type': 'application/json',
            }

            if (token) {
                headers['Authorization'] = `Bearer ${token}`
            }

            const response = await fetch(`${baseUrl}/api/users/me`, {
                headers,
                // NOTE: credentials:'include' removed - Bearer tokens don't need it
                // and it was causing CORS issues with the production Worker
            })

            if (response.status === 401 || response.status === 403) {
                const text = await response.text()
                console.error(`[AUTH] User unauthorized (${response.status}): ${text}`)
                console.error('[AUTH] This usually means: 1) No Bearer token sent, 2) User not in DB, or 3) Token invalid')
                // TEMPORARILY DISABLED: Auto-logout was causing infinite loop
                // TODO: Re-enable after fixing production Worker
                // await signOut()
                setIsError(true)
                setError(`Unauthorized: ${response.status}`)
                return
            }

            if (!response.ok) {
                throw new Error(`Failed to fetch user: ${response.status}`)
            }

            const responseData = await response.json() as any

            // Handle success: false case
            if (responseData.success === false) {
                throw new Error(responseData.error?.message || 'Failed to fetch user')
            }

            // The worker returns: { success: true, data: { user: {...}, permissions: [...], branchAccess: ... } }
            // So we need to access responseData.data.user
            const payload = responseData.data || {}
            // Handle both legacy (flat) and new (nested) response structures just in case
            const fetchedUser = payload.user || payload

            if (fetchedUser && fetchedUser.role) {
                // If API returns permissions, use them. Otherwise calculate from role.
                // The worker /api/users/me returns explicit permissions.
                const userPermissions = payload.permissions || getRolePermissions(fetchedUser.role as UserRole)

                const userBranchAccess: BranchAccess = payload.branchAccess !== undefined
                    ? payload.branchAccess
                    : (isMultiBranchRole(fetchedUser.role as UserRole) ? 'all' : fetchedUser.branch_id)

                setUser(fetchedUser)
                setPermissions(userPermissions)
                setBranchAccess(userBranchAccess)
                setDefaultBranch(payload.defaultBranch || fetchedUser.branch_id)

                console.log('[AUTH] User set:', fetchedUser.email, 'Role:', fetchedUser.role)
                console.log('[AUTH] Permissions count:', userPermissions.length)
            } else {
                console.warn('[AUTH] Fetched data missing user or role:', payload)
                setUser(null)
                setPermissions([])
                setBranchAccess(null)
            }
        } catch (err) {
            console.error('Error fetching user:', err)
            setIsError(true)
            setError(err instanceof Error ? err.message : 'Unknown error')
        } finally {
            setIsLoading(false)
        }
    }, [clerkUser, clerkLoaded, signOut])

    // Fetch user on mount and when clerk user changes
    useEffect(() => {
        fetchUser()
    }, [fetchUser])

    // Check if user has a specific permission
    const can = useCallback((permission: string): boolean => {
        return permissions.includes(permission)
    }, [permissions])

    // Check if user can access a specific branch
    const canAccessBranch = useCallback((branchId: string): boolean => {
        if (!user) return false

        if (branchAccess === 'all') return true
        if (Array.isArray(branchAccess)) return branchAccess.includes(branchId)
        return branchAccess === branchId
    }, [user, branchAccess])

    const value: AuthContextValue = {
        user,
        permissions,
        branchAccess,
        defaultBranch,
        isLoading,
        isError,
        error,
        refreshUser: fetchUser,
        can,
        canAccessBranch,
    }

    return (
        <AuthContext.Provider value={value}>
            {children}
        </AuthContext.Provider>
    )
}

/**
 * Hook to access auth context
 */
export function useAuth(): AuthContextValue {
    const context = useContext(AuthContext)
    if (context === undefined) {
        throw new Error('useAuth must be used within an AuthProvider')
    }
    return context
}

/**
 * Hook to check if user has a specific permission
 * Returns false while loading
 */
export function usePermission(permission: string): boolean {
    const { can, isLoading } = useAuth()
    if (isLoading) return false
    return can(permission)
}

/**
 * Hook to check if user has any of the specified permissions
 */
export function useAnyPermission(permissions: string[]): boolean {
    const { can, isLoading } = useAuth()
    if (isLoading) return false
    return permissions.some(p => can(p))
}

/**
 * Hook to check if user has all of the specified permissions
 */
export function useAllPermissions(permissions: string[]): boolean {
    const { can, isLoading } = useAuth()
    if (isLoading) return false
    return permissions.every(p => can(p))
}
