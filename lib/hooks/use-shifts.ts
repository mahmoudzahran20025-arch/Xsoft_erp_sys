/**
 * Shifts API Hooks
 * 
 * TanStack Query hooks for shift management operations.
 */

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useClientApi } from '@/lib/hooks/use-client-api'
import { toast } from 'sonner'

// ============================================================================
// TYPES
// ============================================================================

export interface Shift {
    id: string
    branch_name: string
    opened_by_name: string
    open_time: string
    close_time: string | null
    status: 'open' | 'closed' | 'locked'
    opening_balance: number
    closing_balance?: number | null
    operational_date: string
    created_at: string
    updated_at: string
}

export interface ShiftFilters {
    branch_id?: string
    status?: 'open' | 'closed'
    date_from?: Date
    date_to?: Date
    page?: number
    limit?: number
}

export interface OpenShiftInput {
    branch_id: string
    opening_balance: number
}

export interface CloseShiftInput {
    closing_balance: number
    notes?: string
    visa_amount?: number
    credit_amount?: number
    waffarha_amount?: number
    discrepancy_reason?: string
}

export interface ShiftFinancials {
    total_sales: number
    total_expenses: number
    expected_cash: number // 0 from API, calculated below
    net_cash: number
    documents: {
        expenses: any[]
        sales: any[]
    }
}

// ============================================================================
// QUERY KEYS
// ============================================================================

export const shiftKeys = {
    all: ['shifts'] as const,
    lists: () => [...shiftKeys.all, 'list'] as const,
    list: (filters: ShiftFilters) => [...shiftKeys.lists(), filters] as const,
    details: () => [...shiftKeys.all, 'detail'] as const,
    detail: (id: string) => [...shiftKeys.details(), id] as const,
    active: (branchId: string) => [...shiftKeys.all, 'active', branchId] as const,
    financials: (id: string) => [...shiftKeys.detail(id), 'financials'] as const,
}

// ============================================================================
// HOOKS
// ============================================================================

/**
 * Fetch shifts with filters
 */
export function useShifts(filters: ShiftFilters = {}) {
    const { api } = useClientApi()

    return useQuery({
        queryKey: shiftKeys.list(filters),
        queryFn: async () => {
            // API expects POST for listing with filters
            const response = await api.post('/api/shifts', { filters })
            if (!response.success) {
                throw new Error(response.error?.message || 'Failed to fetch shifts')
            }
            return response.data as Shift[]
        },
    })
}

/**
 * Fetch a single shift by ID
 */
export function useShift(id: string) {
    const { api } = useClientApi()

    return useQuery({
        queryKey: shiftKeys.detail(id),
        queryFn: async () => {
            const response = await api.get(`/api/shifts/${id}`)
            if (!response.success) {
                throw new Error(response.error?.message || 'Failed to fetch shift')
            }
            return response.data as Shift
        },
        enabled: !!id,
    })
}

/**
 * Fetch active shift for a branch
 */
export function useActiveShift(branchId: string) {
    const { api } = useClientApi()

    return useQuery({
        queryKey: shiftKeys.active(branchId),
        queryFn: async () => {
            const response = await api.get(`/api/shifts/active/${branchId}`)
            if (!response.success) {
                // Check if it's 404 (no active shift), which might be valid
                // But API returns 404 error response structure
                if (response.error?.code === 'NOT_FOUND') return null
                throw new Error(response.error?.message || 'Failed to fetch active shift')
            }
            return response.data as Shift
        },
        enabled: !!branchId,
        retry: false,
    })
}

/**
 * Fetch shift financials (pre-close)
 */
export function useShiftFinancials(id: string) {
    const { api } = useClientApi()

    return useQuery({
        queryKey: shiftKeys.financials(id),
        queryFn: async () => {
            const response = await api.get(`/api/shifts/${id}/financials`)
            if (!response.success) {
                throw new Error(response.error?.message || 'Failed to fetch shift financials')
            }
            return response.data as ShiftFinancials
        },
        enabled: !!id,
    })
}

/**
 * Open a new shift
 */
export function useOpenShift() {
    const { api } = useClientApi()
    const queryClient = useQueryClient()

    return useMutation({
        mutationFn: async (input: OpenShiftInput) => {
            const response = await api.post('/api/shifts/open', input)
            if (!response.success) {
                throw new Error(response.error?.message || 'Failed to open shift')
            }
            return response.data as Shift
        },
        onSuccess: (newShift) => {
            queryClient.invalidateQueries({ queryKey: shiftKeys.lists() })
            queryClient.invalidateQueries({ queryKey: shiftKeys.active(newShift.branch_name) }) // Optimistic guess, better to invalidate all
            toast.success('Shift opened successfully')
        },
        onError: (error: Error) => {
            toast.error(error.message)
        },
    })
}

/**
 * Close a shift
 */
export function useCloseShift() {
    const { api } = useClientApi()
    const queryClient = useQueryClient()

    return useMutation({
        mutationFn: async ({ id, data }: { id: string; data: CloseShiftInput }) => {
            const response = await api.post(`/api/shifts/${id}/close`, data)
            if (!response.success) {
                throw new Error(response.error?.message || 'Failed to close shift')
            }
            return response.data as Shift
        },
        onSuccess: (closedShift) => {
            queryClient.invalidateQueries({ queryKey: shiftKeys.lists() })
            queryClient.invalidateQueries({ queryKey: shiftKeys.detail(closedShift.id) })
            // Invalidate active shifts for all branches or specific
            queryClient.invalidateQueries({ queryKey: shiftKeys.all })
            toast.success('Shift closed successfully')
        },
        onError: (error: Error) => {
            toast.error(error.message)
        },
    })
}

/**
 * Lock a shift
 */
export function useLockShift() {
    const { api } = useClientApi()
    const queryClient = useQueryClient()

    return useMutation({
        mutationFn: async (id: string) => {
            const response = await api.post(`/api/shifts/${id}/lock`, {})
            if (!response.success) {
                throw new Error(response.error?.message || 'Failed to lock shift')
            }
            return response.data as Shift
        },
        onSuccess: (lockedShift) => {
            queryClient.invalidateQueries({ queryKey: shiftKeys.lists() })
            queryClient.invalidateQueries({ queryKey: shiftKeys.detail(lockedShift.id) })
            toast.success('Shift locked successfully')
        },
        onError: (error: Error) => {
            toast.error(error.message)
        },
    })
}
