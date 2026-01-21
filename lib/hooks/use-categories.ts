/**
 * Categories API Hooks
 * 
 * TanStack Query hooks for category management operations.
 */

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useClientApi } from '@/lib/hooks/use-client-api'
import { toast } from 'sonner'
import type { Category, CategoryNode, CreateCategoryData, UpdateCategoryData } from '@/lib/actions/categories'

// ============================================================================
// QUERY KEYS
// ============================================================================

export const categoryKeys = {
    all: ['categories'] as const,
    lists: () => [...categoryKeys.all, 'list'] as const,
    list: (filters?: any) => [...categoryKeys.lists(), filters] as const,
    tree: () => [...categoryKeys.all, 'tree'] as const,
    details: () => [...categoryKeys.all, 'detail'] as const,
    detail: (id: string) => [...categoryKeys.details(), id] as const,
}

// ============================================================================
// HOOKS
// ============================================================================

/**
 * Fetch hierarchical category tree
 */
export function useCategoryTree() {
    const { api } = useClientApi()

    return useQuery({
        queryKey: categoryKeys.tree(),
        queryFn: async () => {
            const response = await api.get('/api/categories?hierarchical=true')
            if (!response.success) {
                throw new Error(response.error?.message || 'Failed to fetch category tree')
            }
            return response.data as CategoryNode[]
        },
    })
}

/**
 * Fetch all categories (flat list)
 */
export function useCategories(includeInactive: boolean = false) {
    const { api } = useClientApi()

    return useQuery({
        queryKey: categoryKeys.list({ includeInactive }),
        queryFn: async () => {
            const response = await api.get(`/api/categories${includeInactive ? '?include_inactive=true' : ''}`)
            if (!response.success) {
                throw new Error(response.error?.message || 'Failed to fetch categories')
            }
            return response.data as Category[]
        },
    })
}

/**
 * Fetch category by ID
 */
export function useCategory(id: string) {
    const { api } = useClientApi()

    return useQuery({
        queryKey: categoryKeys.detail(id),
        queryFn: async () => {
            const response = await api.get(`/api/categories/${id}`)
            if (!response.success) {
                throw new Error(response.error?.message || 'Failed to fetch category')
            }
            return response.data as Category
        },
        enabled: !!id,
    })
}

/**
 * Create a new category
 */
export function useCreateCategory() {
    const { api } = useClientApi()
    const queryClient = useQueryClient()

    return useMutation({
        mutationFn: async (input: CreateCategoryData) => {
            const response = await api.post('/api/categories', input)
            if (!response.success) {
                throw new Error(response.error?.message || 'Failed to create category')
            }
            return response.data as Category
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: categoryKeys.all })
            toast.success('Category created successfully')
        },
        onError: (error: Error) => {
            toast.error(error.message)
        },
    })
}

/**
 * Update a category
 */
export function useUpdateCategory() {
    const { api } = useClientApi()
    const queryClient = useQueryClient()

    return useMutation({
        mutationFn: async ({ id, data }: { id: string; data: UpdateCategoryData }) => {
            const response = await api.put(`/api/categories/${id}`, data)
            if (!response.success) {
                throw new Error(response.error?.message || 'Failed to update category')
            }
            return response.data as Category
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: categoryKeys.all })
            toast.success('Category updated successfully')
        },
        onError: (error: Error) => {
            toast.error(error.message)
        },
    })
}

/**
 * Delete a category
 */
export function useDeleteCategory() {
    const { api } = useClientApi()
    const queryClient = useQueryClient()

    return useMutation({
        mutationFn: async (id: string) => {
            const response = await api.delete(`/api/categories/${id}`)
            if (!response.success) {
                throw new Error(response.error?.message || 'Failed to delete category')
            }
            return id
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: categoryKeys.all })
            toast.success('Category deleted successfully')
        },
        onError: (error: Error) => {
            toast.error(error.message)
        },
    })
}
