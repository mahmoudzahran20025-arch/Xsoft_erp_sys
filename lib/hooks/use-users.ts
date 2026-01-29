/**
 * Users API Hooks
 * 
 * TanStack Query hooks for user management operations.
 * Provides caching, optimistic updates, and automatic invalidation.
 */

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useClientApi } from '@/lib/hooks/use-client-api'
import { toast } from 'sonner'
import type { UserRole } from '@/shared/auth'

// ============================================================================
// TYPES
// ============================================================================

export interface User {
    id: string
    clerk_id?: string
    full_name: string
    email: string
    role: UserRole
    branch_id: string | null
    branch_name: string | null
    hourly_rate?: number
    active: boolean
    created_at: string
    updated_at?: string
}

export interface CreateUserInput {
    full_name: string
    email: string
    role: UserRole
    branch_id: string
    hourly_rate?: number
}

export interface UpdateUserInput {
    full_name?: string
    email?: string
    role?: UserRole
    branch_id?: string | null
    hourly_rate?: number
    active?: boolean
}

export interface UsersFilters {
    search?: string
    role?: UserRole
    branch_id?: string
    active?: boolean
}

// ============================================================================
// QUERY KEYS
// ============================================================================

export const userKeys = {
    all: ['users'] as const,
    lists: () => [...userKeys.all, 'list'] as const,
    list: (filters: UsersFilters) => [...userKeys.lists(), filters] as const,
    details: () => [...userKeys.all, 'detail'] as const,
    detail: (id: string) => [...userKeys.details(), id] as const,
}

// ============================================================================
// HOOKS
// ============================================================================

/**
 * Fetch all users with optional filtering
 */
export function useUsers(filters: UsersFilters = {}) {
    const { api } = useClientApi()

    return useQuery({
        queryKey: userKeys.list(filters),
        queryFn: async () => {
            const response = await api.get('/api/users')
            if (!response.success) {
                throw new Error(response.error?.message || 'Failed to fetch users')
            }

            let users = (response.data as User[]) ?? []

            // Client-side filtering (backend doesn't support filters yet)
            if (filters.search && users.length > 0) {
                const searchLower = filters.search.toLowerCase()
                users = users.filter(
                    (u) =>
                        u.full_name?.toLowerCase().includes(searchLower) ||
                        u.email?.toLowerCase().includes(searchLower)
                )
            }

            if (filters.role && users.length > 0) {
                users = users.filter((u) => u.role === filters.role)
            }

            if (filters.branch_id && users.length > 0) {
                users = users.filter((u) => u.branch_id === filters.branch_id)
            }

            if (filters.active !== undefined && users.length > 0) {
                users = users.filter((u) => u.active === filters.active)
            }

            return users
        },
        staleTime: 30 * 1000, // 30 seconds
    })
}

/**
 * Fetch a single user by ID
 */
export function useUser(id: string) {
    const { api } = useClientApi()

    return useQuery({
        queryKey: userKeys.detail(id),
        queryFn: async () => {
            const response = await api.get(`/api/users/${id}`)
            if (!response.success) {
                throw new Error(response.error?.message || 'Failed to fetch user')
            }
            return response.data as User
        },
        enabled: !!id,
    })
}

/**
 * Create a new user
 */
export function useCreateUser() {
    const { api } = useClientApi()
    const queryClient = useQueryClient()

    return useMutation({
        mutationFn: async (input: CreateUserInput) => {
            const response = await api.post('/api/users', input)
            if (!response.success) {
                throw new Error(response.error?.message || 'Failed to create user')
            }
            return response.data as User
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: userKeys.lists() })
            toast.success('User created successfully')
        },
        onError: (error: Error) => {
            toast.error(error.message)
        },
    })
}

/**
 * Update an existing user
 */
export function useUpdateUser() {
    const { api } = useClientApi()
    const queryClient = useQueryClient()

    return useMutation({
        mutationFn: async ({ id, data }: { id: string; data: UpdateUserInput }) => {
            const response = await api.put(`/api/users/${id}`, data)
            if (!response.success) {
                throw new Error(response.error?.message || 'Failed to update user')
            }
            return response.data as User
        },
        onSuccess: (updatedUser) => {
            queryClient.invalidateQueries({ queryKey: userKeys.lists() })
            queryClient.setQueryData(userKeys.detail(updatedUser.id), updatedUser)
            toast.success('User updated successfully')
        },
        onError: (error: Error) => {
            toast.error(error.message)
        },
    })
}

/**
 * Delete (deactivate) a user
 */
export function useDeleteUser() {
    const { api } = useClientApi()
    const queryClient = useQueryClient()

    return useMutation({
        mutationFn: async (id: string) => {
            const response = await api.delete(`/api/users/${id}`)
            if (!response.success) {
                throw new Error(response.error?.message || 'Failed to deactivate user')
            }
            return id
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: userKeys.lists() })
            toast.success('User deactivated successfully')
        },
        onError: (error: Error) => {
            toast.error(error.message)
        },
    })
}

/**
 * Toggle user active status
 */
export function useToggleUserStatus() {
    const { api } = useClientApi()
    const queryClient = useQueryClient()

    return useMutation({
        mutationFn: async ({ id, active }: { id: string; active: boolean }) => {
            const response = await api.put(`/api/users/${id}`, { active })
            if (!response.success) {
                throw new Error(response.error?.message || 'Failed to update user status')
            }
            return response.data as User
        },
        onMutate: async ({ id, active }) => {
            // Cancel outgoing refetches
            await queryClient.cancelQueries({ queryKey: userKeys.lists() })

            // Snapshot previous value
            const previousUsers = queryClient.getQueryData(userKeys.lists())

            // Optimistically update
            queryClient.setQueriesData<User[]>(
                { queryKey: userKeys.lists() },
                (old) => old?.map((u) => (u.id === id ? { ...u, active } : u))
            )

            return { previousUsers }
        },
        onError: (err: Error, _variables, context) => {
            // Rollback on error
            if (context?.previousUsers) {
                queryClient.setQueryData(userKeys.lists(), context.previousUsers)
            }
            toast.error(err.message)
        },
        onSettled: () => {
            queryClient.invalidateQueries({ queryKey: userKeys.lists() })
        },
        onSuccess: (_data, { active }) => {
            toast.success(active ? 'User activated' : 'User deactivated')
        },
    })
}
