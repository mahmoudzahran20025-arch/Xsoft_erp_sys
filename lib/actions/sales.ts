'use server'

import { api } from '@/lib/api-client'
import { revalidatePath } from 'next/cache'
import { z } from 'zod'

// ============================================================================
// Types
// ============================================================================

export interface Sale {
  id: string
  branch_id: string
  customer_name?: string
  total_amount: number
  discount_amount: number
  final_amount: number
  payment_method: 'cash' | 'card' | 'digital'
  status: 'pending' | 'completed' | 'cancelled'
  notes?: string
  created_by: string
  created_at: string
  updated_at: string
}

export interface SaleItem {
  id: string
  sale_id: string
  product_id: string
  quantity: number
  unit_price: number
  total_price: number
  discount_amount: number
  final_price: number
}

export interface CreateSaleData {
  branch_id: string
  shift_id: string
  customer_name?: string
  items: {
    product_id: string
    quantity: number
    unit_price: number
    discount_amount?: number
  }[]
  payment_method?: 'cash' | 'card' | 'digital'
  notes?: string
}

export interface SaleFilters {
  branch_id?: string
  date_from?: Date
  date_to?: Date
  status?: 'pending' | 'completed' | 'cancelled'
  payment_method?: 'cash' | 'card' | 'digital'
  page?: number
  limit?: number
}

// ============================================================================
// Validation Schemas
// ============================================================================

const requiredStringSchema = z.string().min(1, 'This field is required')
const nonNegativeNumberSchema = z.number().min(0, 'Value must be non-negative')

const saleSchema = z.object({
  branch_id: requiredStringSchema,
  shift_id: requiredStringSchema,
  customer_name: z.string().optional(),
  items: z.array(z.object({
    product_id: requiredStringSchema,
    quantity: nonNegativeNumberSchema,
    unit_price: nonNegativeNumberSchema,
    discount_amount: z.number().min(0).optional(),
  })).min(1, 'At least one item is required'),
  payment_method: z.enum(['cash', 'card', 'digital']).optional(),
  notes: z.string().optional(),
})

// ============================================================================
// Sales Functions
// ============================================================================

/**
 * Get sales with filters
 */
export async function getSales(
  filters: SaleFilters = {}
): Promise<{ success: boolean; data?: Sale[]; meta?: any; aggregations?: any; error?: string }> {
  try {
    const params = new URLSearchParams()
    if (filters.branch_id) params.set('branch_id', filters.branch_id)
    if (filters.status) params.set('status', filters.status)
    if (filters.payment_method) params.set('payment_method', filters.payment_method)
    if (filters.date_from) params.set('date_from', filters.date_from.toISOString())
    if (filters.date_to) params.set('date_to', filters.date_to.toISOString())
    if (filters.page) params.set('page', String(filters.page))
    if (filters.limit) params.set('limit', String(filters.limit))
    const query = params.toString()

    const response = await api.get(`/api/sales${query ? `?${query}` : ''}`)

    if (!response.success) {
      throw new Error(response.error?.message || 'Failed to fetch sales')
    }

    return { success: true, data: response.data, meta: response.meta, aggregations: response.aggregations }
  } catch (error) {
    console.error('Error fetching sales:', error)
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to fetch sales',
    }
  }
}

/**
 * Get sale by ID
 */
export async function getSaleById(
  saleId: string
): Promise<{ success: boolean; data?: Sale; error?: string }> {
  try {
    const response = await api.get(`/api/sales/${saleId}`)

    if (!response.success) {
      throw new Error(response.error?.message || 'Failed to fetch sale')
    }

    return { success: true, data: response.data }
  } catch (error) {
    console.error('Error fetching sale:', error)
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to fetch sale',
    }
  }
}

/**
 * Create new sale
 * Requirements: 5.1, 5.2, 5.3, 5.4, 5.5
 */
export async function createSale(
  data: CreateSaleData
): Promise<{ success: boolean; data?: Sale; error?: string }> {
  try {
    // Validate input data
    const validatedData = saleSchema.parse(data)

    const response = await api.post('/api/sales', validatedData)

    if (!response.success) {
      throw new Error(response.error?.message || 'Failed to create sale')
    }

    revalidatePath('/dashboard/sales')
    revalidatePath('/dashboard/pos')

    return { success: true, data: response.data }
  } catch (error) {
    console.error('Error creating sale:', error)
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to create sale',
    }
  }
}

/**
 * Update sale
 */
export async function updateSale(
  saleId: string,
  data: Partial<CreateSaleData>
): Promise<{ success: boolean; data?: Sale; error?: string }> {
  try {
    const response = await api.put(`/api/sales/${saleId}`, data)

    if (!response.success) {
      throw new Error(response.error?.message || 'Failed to update sale')
    }

    revalidatePath('/dashboard/sales')

    return { success: true, data: response.data }
  } catch (error) {
    console.error('Error updating sale:', error)
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to update sale',
    }
  }
}

/**
 * Cancel sale
 */
export async function cancelSale(
  saleId: string,
  reason?: string
): Promise<{ success: boolean; error?: string }> {
  try {
    const response = await api.post(`/api/sales/${saleId}/cancel`, { reason })

    if (!response.success) {
      throw new Error(response.error?.message || 'Failed to cancel sale')
    }

    revalidatePath('/dashboard/sales')
    revalidatePath('/dashboard/pos')

    return { success: true }
  } catch (error) {
    console.error('Error cancelling sale:', error)
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to cancel sale',
    }
  }
}

/**
 * Get sales statistics
 */
export async function getSalesStats(
  filters: {
    branch_id?: string
    date_from?: Date
    date_to?: Date
  } = {}
): Promise<{ success: boolean; data?: any; error?: string }> {
  try {
    const response = await api.post('/api/sales/stats', { filters })

    if (!response.success) {
      throw new Error(response.error?.message || 'Failed to fetch sales statistics')
    }

    return { success: true, data: response.data }
  } catch (error) {
    console.error('Error fetching sales statistics:', error)
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to fetch sales statistics',
    }
  }
}

/**
 * Get sales summary for reporting
 */
export async function getSalesSummary(
  filters: {
    branch_id?: string
    date_from?: Date
    date_to?: Date
  } = {}
): Promise<{ success: boolean; data?: any; error?: string }> {
  try {
    const response = await api.post('/api/sales/summary', { filters })

    if (!response.success) {
      throw new Error(response.error?.message || 'Failed to fetch sales summary')
    }

    return { success: true, data: response.data }
  } catch (error) {
    console.error('Error fetching sales summary:', error)
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to fetch sales summary',
    }
  }
}

/**
 * Get sales by shift ID
 */
export async function getSalesByShift(
  shiftId: string
): Promise<{ success: boolean; data?: Sale[]; error?: string }> {
  try {
    const response = await api.get(`/api/sales/shift/${shiftId}`)

    if (!response.success) {
      throw new Error(response.error?.message || 'Failed to fetch sales by shift')
    }

    return { success: true, data: response.data }
  } catch (error) {
    console.error('Error fetching sales by shift:', error)
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to fetch sales by shift',
    }
  }
}
