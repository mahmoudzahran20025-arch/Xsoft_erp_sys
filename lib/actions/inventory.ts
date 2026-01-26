'use server'

import { api } from '@/lib/api-client'
import { revalidatePath } from 'next/cache'
import { z } from 'zod'

// ============================================================================
// Types
// ============================================================================

export interface InventoryMovement {
  id: string
  product_id: string
  branch_id: string
  movement_type: 'in' | 'out' | 'adjustment' | 'transfer'
  quantity: number
  reference_id?: string
  reference_type?: 'purchase' | 'sale' | 'adjustment' | 'transfer'
  notes?: string
  created_by: string
  created_at: string
}

export interface CreateInventoryMovementData {
  product_id: string
  branch_id: string
  movement_type: 'in' | 'out' | 'adjustment' | 'transfer'
  quantity: number
  reference_id?: string
  reference_type?: 'purchase' | 'sale' | 'adjustment' | 'transfer'
  notes?: string
}

export interface InventoryStats {
  total_products: number
  low_stock_products: number
  out_of_stock_products: number
  total_inventory_value: number
  branches_count: number
}

// ============================================================================
// Validation Schemas
// ============================================================================

/**
 * Schema for creating an inventory movement
 * Requirements: 4.2, 4.3, 4.4
 */
const createInventoryMovementSchema = z.object({
  product_id: z.string().min(1, 'Product ID is required'),
  branch_id: z.string().min(1, 'Branch ID is required'),
  movement_type: z.enum(['in', 'out', 'adjustment', 'transfer']),
  quantity: z.number().min(1, 'Quantity must be greater than 0'),
  reference_id: z.string().optional(),
  reference_type: z.enum(['purchase', 'sale', 'adjustment', 'transfer']).optional(),
  notes: z.string().optional(),
})

// ============================================================================
// Inventory Functions
// ============================================================================

/**
 * Get inventory movements with filters
 */
export async function getInventoryMovements(
  filters: {
    product_id?: string
    branch_id?: string
    movement_type?: string
    date_from?: Date
    date_to?: Date
    page?: number
    limit?: number
  } = {}
): Promise<{ success: boolean; data?: InventoryMovement[]; meta?: any; aggregations?: any; error?: string }> {
  try {
    const response = await api.post('/api/inventory/movements', { filters })

    if (!response.success) {
      throw new Error(response.error?.message || 'Failed to fetch inventory movements')
    }

    return { success: true, data: response.data, meta: response.meta, aggregations: response.aggregations }
  } catch (error) {
    console.error('Error fetching inventory movements:', error)
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to fetch inventory movements',
    }
  }
}

/**
 * Create inventory movement
 * Requirements: 4.1, 4.2, 4.3, 4.4, 4.5
 */
export async function createInventoryMovement(
  data: CreateInventoryMovementData
): Promise<{ success: boolean; data?: InventoryMovement; error?: string }> {
  try {
    // Validate input data
    const validatedData = createInventoryMovementSchema.parse(data)

    const response = await api.post('/api/inventory/movements', validatedData)

    if (!response.success) {
      throw new Error(response.error?.message || 'Failed to create inventory movement')
    }

    revalidatePath('/dashboard/inventory')
    revalidatePath('/dashboard/products')

    return { success: true, data: response.data }
  } catch (error) {
    console.error('Error creating inventory movement:', error)
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to create inventory movement',
    }
  }
}

/**
 * Get current inventory levels
 */
export async function getCurrentInventory(
  filters: {
    branch_id?: string
    category_id?: string
    low_stock?: boolean
    page?: number
    limit?: number
  } = {}
): Promise<{ success: boolean; data?: any[]; meta?: any; aggregations?: any; error?: string }> {
  try {
    const params = new URLSearchParams()
    if (filters.branch_id) params.set('branch_id', filters.branch_id)
    if (filters.category_id) params.set('category_id', filters.category_id)
    if (typeof filters.low_stock === 'boolean') params.set('low_stock', String(filters.low_stock))
    if (filters.page) params.set('page', String(filters.page))
    if (filters.limit) params.set('limit', String(filters.limit))
    const query = params.toString()
    const response = await api.get(`/api/inventory/current${query ? `?${query}` : ''}`)

    if (!response.success) {
      throw new Error(response.error?.message || 'Failed to fetch current inventory')
    }

    return { success: true, data: response.data, meta: response.meta, aggregations: response.aggregations }
  } catch (error) {
    console.error('Error fetching current inventory:', error)
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to fetch current inventory',
    }
  }
}

/**
 * Get inventory statistics
 */
export async function getInventoryStats(
  branch_id?: string
): Promise<{ success: boolean; data?: InventoryStats; error?: string }> {
  try {
    const response = await api.get(`/api/inventory/stats${branch_id ? `?branch_id=${branch_id}` : ''}`)

    if (!response.success) {
      throw new Error(response.error?.message || 'Failed to fetch inventory statistics')
    }

    return { success: true, data: response.data }
  } catch (error) {
    console.error('Error fetching inventory statistics:', error)
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to fetch inventory statistics',
    }
  }
}

/**
 * Get branch inventory balances
 */
export async function getBranchInventoryBalances(
  branchId: string
): Promise<{ success: boolean; data?: any[]; error?: string }> {
  try {
    const response = await api.get(`/api/inventory/branch-balances?branch_id=${branchId}`)

    if (!response.success) {
      throw new Error(response.error?.message || 'Failed to fetch branch inventory balances')
    }

    return { success: true, data: response.data }
  } catch (error) {
    console.error('Error fetching branch inventory balances:', error)
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to fetch branch inventory balances',
    }
  }
}

/**
 * Adjust inventory levels
 */
export async function adjustInventory(
  productId: string,
  branchId: string,
  newQuantity: number,
  reason?: string
): Promise<{ success: boolean; error?: string }> {
  try {
    const response = await api.post('/api/inventory/adjust', {
      product_id: productId,
      branch_id: branchId,
      new_quantity: newQuantity,
      reason,
    })

    if (!response.success) {
      throw new Error(response.error?.message || 'Failed to adjust inventory')
    }

    revalidatePath('/dashboard/inventory')
    revalidatePath('/dashboard/products')

    return { success: true }
  } catch (error) {
    console.error('Error adjusting inventory:', error)
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to adjust inventory',
    }
  }
}
/**
 * Create batch inventory movements
 */
export async function createInventoryBatch(
  data: {
    type?: 'delivery' | 'audit' | 'return'
    movements: any[]
    metadata?: any
  }
): Promise<{ success: boolean; data?: any; error?: string }> {
  try {
    const response = await api.post('/api/inventory/batch', data)

    if (!response.success) {
      throw new Error(response.error?.message || 'Failed to process inventory batch')
    }

    revalidatePath('/dashboard/inventory')
    revalidatePath('/dashboard/products')

    return { success: true, data: response.data }
  } catch (error) {
    console.error('Error creating inventory batch:', error)
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to process inventory batch',
    }
  }
}
