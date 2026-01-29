/**
 * Products API Hooks
 * 
 * TanStack Query hooks for product management operations.
 */

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useClientApi } from '@/lib/hooks/use-client-api'
import { toast } from 'sonner'
import type { Product, CreateProductData, UpdateProductData, ProductFilters } from '@/lib/actions/products'

// ============================================================================
// QUERY KEYS
// ============================================================================

export const productKeys = {
    all: ['products'] as const,
    lists: () => [...productKeys.all, 'list'] as const,
    list: (filters?: ProductFilters) => [...productKeys.lists(), filters] as const,
    details: () => [...productKeys.all, 'detail'] as const,
    detail: (id: string) => [...productKeys.details(), id] as const,
}

// ============================================================================
// HOOKS
// ============================================================================

/**
 * Fetch all products with optional filters
 */
export function useProducts(filters?: ProductFilters) {
    const { api } = useClientApi()

    return useQuery({
        queryKey: productKeys.list(filters),
        queryFn: async () => {
            const params = new URLSearchParams()
            if (filters?.page) params.set('page', String(filters.page))
            if (filters?.limit) params.set('limit', String(filters.limit))
            if (filters?.category_id) params.set('category_id', filters.category_id)
            if (filters?.status) params.set('status', filters.status)
            if (filters?.search) params.set('search', filters.search)

            const query = params.toString()
            const response = await api.get(`/api/products${query ? `?${query}` : ''}`)

            if (!response.success) {
                throw new Error(response.error?.message || 'Failed to fetch products')
            }
            return (response.data as Product[]) ?? []
        },
    })
}

/**
 * Fetch a single product by ID
 */
export function useProduct(id: string) {
    const { api } = useClientApi()

    return useQuery({
        queryKey: productKeys.detail(id),
        queryFn: async () => {
            const response = await api.get(`/api/products/${id}`)
            if (!response.success) {
                throw new Error(response.error?.message || 'Failed to fetch product')
            }
            return response.data as Product
        },
        enabled: !!id,
    })
}

/**
 * Create a new product
 */
export function useCreateProduct() {
    const { api } = useClientApi()
    const queryClient = useQueryClient()

    return useMutation({
        mutationFn: async (input: CreateProductData) => {
            const response = await api.post('/api/products', input)
            if (!response.success) {
                throw new Error(response.error?.message || 'Failed to create product')
            }
            return response.data as Product
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: productKeys.lists() })
            toast.success('Product created successfully')
        },
        onError: (error: Error) => {
            toast.error(error.message)
        },
    })
}

/**
 * Update an existing product
 */
export function useUpdateProduct() {
    const { api } = useClientApi()
    const queryClient = useQueryClient()

    return useMutation({
        mutationFn: async ({ id, data }: { id: string; data: UpdateProductData }) => {
            const response = await api.put(`/api/products/${id}`, data)
            if (!response.success) {
                throw new Error(response.error?.message || 'Failed to update product')
            }
            return response.data as Product
        },
        onSuccess: (updatedProduct) => {
            queryClient.invalidateQueries({ queryKey: productKeys.lists() })
            queryClient.setQueryData(productKeys.detail(updatedProduct.id), updatedProduct)
            toast.success('Product updated successfully')
        },
        onError: (error: Error) => {
            toast.error(error.message)
        },
    })
}

/**
 * Delete a product
 */
export function useDeleteProduct() {
    const { api } = useClientApi()
    const queryClient = useQueryClient()

    return useMutation({
        mutationFn: async (id: string) => {
            const response = await api.delete(`/api/products/${id}`)
            if (!response.success) {
                throw new Error(response.error?.message || 'Failed to delete product')
            }
            return id
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: productKeys.lists() })
            toast.success('Product deleted successfully')
        },
        onError: (error: Error) => {
            toast.error(error.message)
        },
    })
}
