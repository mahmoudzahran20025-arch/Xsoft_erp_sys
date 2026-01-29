/**
 * Inventory API Hooks
 * 
 * TanStack Query hooks for inventory management operations.
 */

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useClientApi } from '@/lib/hooks/use-client-api'
import { toast } from 'sonner'
import { InventoryMovement } from '@/lib/actions/inventory'

// ============================================================================
// TYPES
// ============================================================================

export interface InventoryFilters {
    product_id?: string
    branch_id?: string
    movement_type?: string
    date_from?: Date
    date_to?: Date
    page?: number
    limit?: number
}

export interface CurrentInventoryFilters {
    branch_id?: string
    category_id?: string
    low_stock?: boolean
    page?: number
    limit?: number
}

export interface CreateMovementInput {
    product_id: string
    branch_id: string
    movement_type: 'in' | 'out' | 'adjustment' | 'transfer'
    quantity: number
    reference_id?: string
    reference_type?: 'purchase' | 'sale' | 'adjustment' | 'transfer'
    notes?: string
}

export interface AdjustInventoryInput {
    product_id: string
    branch_id: string
    new_quantity: number
    reason?: string
}

// ============================================================================
// QUERY KEYS
// ============================================================================

export const inventoryKeys = {
    all: ['inventory'] as const,
    movements: (filters: InventoryFilters) => [...inventoryKeys.all, 'movements', filters] as const,
    current: (filters: CurrentInventoryFilters) => [...inventoryKeys.all, 'current', filters] as const,
    stats: (branchId?: string) => [...inventoryKeys.all, 'stats', branchId] as const,
}

// ============================================================================
// HOOKS
// ============================================================================

/**
 * Fetch inventory movements
 */
export function useInventoryMovements(filters: InventoryFilters = {}) {
    const { api } = useClientApi()

    return useQuery({
        queryKey: inventoryKeys.movements(filters),
        queryFn: async () => {
            const response = await api.post('/api/inventory/movements', { filters })
            if (!response.success) {
                throw new Error(response.error?.message || 'Failed to fetch inventory movements')
            }
            return response.data as InventoryMovement[]
        },
    })
}

/**
 * Fetch current inventory levels
 */
export function useCurrentInventory(filters: CurrentInventoryFilters) {
    const { api } = useClientApi()

    return useQuery({
        queryKey: inventoryKeys.current(filters),
        queryFn: async () => {
            // Use POST /api/inventory/current or GET with params?
            // worker/src/routes/inventory.ts Line 187 defines POST /api/inventory/current
            // worker/src/routes/inventory.ts Line 211 defines GET /api/inventory/current
            // lib/actions/inventory.ts uses GET.
            // Let's use GET to align with action if possible, but POST is cleaner for filters.
            // Using POST as defined in worker line 187 which accepts body filters
            const response = await api.post('/api/inventory/current', {
                filters: { ...filters, limit: 250 }
            })
            if (!response.success) {
                throw new Error(response.error?.message || 'Failed to fetch current inventory')
            }
            return (response.data ?? []) as any[] // Replace with CurrentInventoryItem type if available
        },
        enabled: !!filters.branch_id,
    })
}

/**
 * Fetch inventory statistics
 */
export function useInventoryStats(branchId?: string) {
    const { api } = useClientApi()

    return useQuery({
        queryKey: inventoryKeys.stats(branchId),
        queryFn: async () => {
            const response = await api.get(`/api/inventory/stats${branchId ? `?branch_id=${branchId}` : ''}`)
            if (!response.success) {
                throw new Error(response.error?.message || 'Failed to fetch inventory stats')
            }
            return response.data
        },
    })
}

/**
 * Create inventory movement
 */
export function useCreateMovement() {
    const { api } = useClientApi()
    const queryClient = useQueryClient()

    return useMutation({
        mutationFn: async (input: CreateMovementInput) => {
            // Use POST /api/inventory/movements (overloaded for create)
            const response = await api.post('/api/inventory/movements', input)
            if (!response.success) {
                throw new Error(response.error?.message || 'Failed to create movement')
            }
            return response.data as InventoryMovement
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: inventoryKeys.all })
            toast.success('Inventory movement recorded')
        },
        onError: (error: Error) => {
            toast.error(error.message)
        },
    })
}

/**
 * Adjust inventory
 */
export function useAdjustInventory() {
    const { api } = useClientApi()
    const queryClient = useQueryClient()

    return useMutation({
        mutationFn: async (input: AdjustInventoryInput) => {
            const response = await api.post('/api/inventory/adjust', input)
            if (!response.success) {
                throw new Error(response.error?.message || 'Failed to adjust inventory')
            }
            return response.data
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: inventoryKeys.all })
            toast.success('Inventory adjusted successfully')
        },
        onError: (error: Error) => {
            toast.error(error.message)
        },
    })
}
/**
 * Fetch daily incoming inventory
 */
export function useDailyIncoming(branchId?: string, date?: Date) {
    const { api } = useClientApi()

    return useQuery({
        queryKey: ['inventory', 'daily-incoming', branchId, date?.toISOString()],
        queryFn: async () => {
            const query = new URLSearchParams()
            if (branchId) query.set('branch_id', branchId)
            if (date) query.set('date', date.toISOString())

            const response = await api.get(`/api/inventory/daily-incoming?${query.toString()}`)
            if (!response.success) {
                throw new Error(response.error?.message || 'Failed to fetch daily incoming')
            }
            return response.data as Record<string, number>
        },
        enabled: !!branchId,
    })
}
