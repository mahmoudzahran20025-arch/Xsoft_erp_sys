/**
 * Branches API Hooks
 * 
 * TanStack Query hooks for branch management operations.
 */

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useClientApi } from '@/lib/hooks/use-client-api'
import { toast } from 'sonner'

// ============================================================================
// TYPES
// ============================================================================

export interface Branch {
    id: string
    code: string
    name: string
    status: 'active' | 'inactive'
    created_at: string
    updated_at: string
}

export interface CreateBranchInput {
    code: string
    name: string
    status?: 'active' | 'inactive'
}

export interface UpdateBranchInput {
    code?: string
    name?: string
    status?: 'active' | 'inactive'
}

// ============================================================================
// QUERY KEYS
// ============================================================================

export const branchKeys = {
    all: ['branches'] as const,
    lists: () => [...branchKeys.all, 'list'] as const,
    list: (filters?: { status?: string }) => [...branchKeys.lists(), filters] as const,
    details: () => [...branchKeys.all, 'detail'] as const,
    detail: (id: string) => [...branchKeys.details(), id] as const,
}

// ============================================================================
// HOOKS
// ============================================================================

/**
 * Fetch all branches
 */
export function useBranches(filters?: { status?: 'active' | 'inactive' }) {
    const { api } = useClientApi()

    return useQuery({
        queryKey: branchKeys.list(filters),
        queryFn: async () => {
            const response = await api.get('/api/branches')
            if (!response.success) {
                throw new Error(response.error?.message || 'Failed to fetch branches')
            }

            let branches = (response.data ?? []) as Branch[]

            // Client-side filtering
            if (filters?.status) {
                branches = branches.filter((b) => b.status === filters.status)
            }

            return branches
        },
        staleTime: 60 * 1000, // 1 minute - branches don't change often
    })
}

/**
 * Fetch a single branch by ID
 */
export function useBranch(id: string) {
    const { api } = useClientApi()

    return useQuery({
        queryKey: branchKeys.detail(id),
        queryFn: async () => {
            const response = await api.get(`/api/branches/${id}`)
            if (!response.success) {
                throw new Error(response.error?.message || 'Failed to fetch branch')
            }
            return response.data as Branch
        },
        enabled: !!id,
    })
}

/**
 * Create a new branch
 */
export function useCreateBranch() {
    const { api } = useClientApi()
    const queryClient = useQueryClient()

    return useMutation({
        mutationFn: async (input: CreateBranchInput) => {
            const response = await api.post('/api/branches', input)
            if (!response.success) {
                throw new Error(response.error?.message || 'Failed to create branch')
            }
            return response.data as Branch
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: branchKeys.lists() })
            toast.success('Branch created successfully')
        },
        onError: (error: Error) => {
            toast.error(error.message)
        },
    })
}

/**
 * Update an existing branch
 */
export function useUpdateBranch() {
    const { api } = useClientApi()
    const queryClient = useQueryClient()

    return useMutation({
        mutationFn: async ({ id, data }: { id: string; data: UpdateBranchInput }) => {
            const response = await api.put(`/api/branches/${id}`, data)
            if (!response.success) {
                throw new Error(response.error?.message || 'Failed to update branch')
            }
            return response.data as Branch
        },
        onSuccess: (updatedBranch) => {
            queryClient.invalidateQueries({ queryKey: branchKeys.lists() })
            queryClient.setQueryData(branchKeys.detail(updatedBranch.id), updatedBranch)
            toast.success('Branch updated successfully')
        },
        onError: (error: Error) => {
            toast.error(error.message)
        },
    })
}

/**
 * Delete a branch
 */
export function useDeleteBranch() {
    const { api } = useClientApi()
    const queryClient = useQueryClient()

    return useMutation({
        mutationFn: async (id: string) => {
            const response = await api.delete(`/api/branches/${id}`)
            if (!response.success) {
                throw new Error(response.error?.message || 'Failed to delete branch')
            }
            return id
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: branchKeys.lists() })
            toast.success('Branch deleted successfully')
        },
        onError: (error: Error) => {
            toast.error(error.message)
        },
    })
}
