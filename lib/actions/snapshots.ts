'use server'

import { api } from '@/lib/api-client'
import { revalidatePath } from 'next/cache'
import { z } from 'zod'

// ============================================================================
// Types
// ============================================================================

export interface InventorySnapshot {
  id: string
  branch_id: string
  product_id: string
  product_name?: string
  category_id?: string
  snapshot_date: string
  morning_count: number
  evening_count: number
  expected_closing: number
  actual_closing: number
  variance: number
  variance_percentage: number
  notes?: string
  created_by: string
  created_at: string
}

export interface CreateSnapshotData {
  branch_id: string
  product_id: string
  morning_count: number
  notes?: string
}

export interface SnapshotFilters {
  branch_id?: string
  date_from?: Date
  date_to?: Date
  has_variance?: boolean
  page?: number
  limit?: number
}

// ============================================================================
// Validation Schemas
// ============================================================================

const createSnapshotSchema = z.object({
  branch_id: z.string().min(1, 'Branch ID is required'),
  product_id: z.string().min(1, 'Product ID is required'),
  morning_count: z.number().min(0, 'Morning count must be non-negative'),
  notes: z.string().optional(),
})

// ============================================================================
// Snapshot Functions
// ============================================================================

/**
 * Get inventory snapshots
 */
export async function getInventorySnapshots(
  filters: SnapshotFilters = {}
): Promise<{ success: boolean; data?: InventorySnapshot[]; error?: string }> {
  try {
    const response = await api.post('/api/snapshots', { filters })

    if (!response.success) {
      throw new Error(String(response.error) || 'Failed to fetch inventory snapshots')
    }

    return { success: true, data: response.data }
  } catch (error) {
    console.error('Error fetching inventory snapshots:', error)
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to fetch inventory snapshots',
    }
  }
}

/**
 * Get snapshot by ID
 */
export async function getSnapshotById(
  snapshotId: string
): Promise<{ success: boolean; data?: InventorySnapshot; error?: string }> {
  try {
    const response = await api.get(`/api/snapshots/${snapshotId}`)

    if (!response.success) {
      throw new Error(String(response.error) || 'Failed to fetch snapshot')
    }

    return { success: true, data: response.data }
  } catch (error) {
    console.error('Error fetching snapshot:', error)
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to fetch snapshot',
    }
  }
}

/**
 * Create morning inventory snapshot
 */
export async function createMorningSnapshot(
  data: CreateSnapshotData
): Promise<{ success: boolean; data?: InventorySnapshot; error?: string }> {
  try {
    const validatedData = createSnapshotSchema.parse(data)

    const response = await api.post('/api/snapshots/morning', validatedData)

    if (!response.success) {
      throw new Error(String(response.error) || 'Failed to create morning snapshot')
    }

    revalidatePath('/dashboard/snapshots')

    return { success: true, data: response.data }
  } catch (error) {
    console.error('Error creating morning snapshot:', error)
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to create morning snapshot',
    }
  }
}

/**
 * Close evening inventory snapshot
 */
export async function closeEveningSnapshot(
  snapshotId: string,
  eveningCount: number,
  notes?: string
): Promise<{ success: boolean; data?: InventorySnapshot; error?: string }> {
  try {
    const response = await api.post(`/api/snapshots/${snapshotId}/evening`, {
      evening_count: eveningCount,
      notes,
    })

    if (!response.success) {
      throw new Error(String(response.error) || 'Failed to close evening snapshot')
    }

    revalidatePath('/dashboard/snapshots')

    return { success: true, data: response.data }
  } catch (error) {
    console.error('Error closing evening snapshot:', error)
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to close evening snapshot',
    }
  }
}

/**
 * Alias for getInventorySnapshots for compatibility
 */
export async function getSnapshots(
  filters: SnapshotFilters = {}
): Promise<{ success: boolean; data?: InventorySnapshot[]; error?: string }> {
  return getInventorySnapshots(filters)
}

/**
 * Update snapshot with evening count and notes
 */
export async function updateSnapshot(
  snapshotId: string,
  data: {
    morning_count?: number
    shift_handover?: number
    evening_count?: number | null
    sales_reported?: number
    notes?: string
  }
): Promise<{ success: boolean; data?: InventorySnapshot; error?: string }> {
  try {
    const response = await api.put(`/api/snapshots/${snapshotId}`, data)

    if (!response.success) {
      throw new Error(String(response.error) || 'Failed to update snapshot')
    }

    revalidatePath('/dashboard/snapshots')

    return { success: true, data: response.data }
  } catch (error) {
    console.error('Error updating snapshot:', error)
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to update snapshot',
    }
  }
}

/**
 * Approve snapshot (manager approval)
 */
export async function approveSnapshot(
  snapshotId: string
): Promise<{ success: boolean; data?: InventorySnapshot; error?: string }> {
  try {
    const response = await api.post(`/api/snapshots/${snapshotId}/approve`)

    if (!response.success) {
      throw new Error(String(response.error) || 'Failed to approve snapshot')
    }

    revalidatePath('/dashboard/snapshots')

    return { success: true, data: response.data }
  } catch (error) {
    console.error('Error approving snapshot:', error)
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to approve snapshot',
    }
  }
}

/**
 * Create bulk snapshots for multiple products
 */
export async function createBulkSnapshots(
  snapshots: CreateSnapshotData[]
): Promise<{ success: boolean; data?: InventorySnapshot[]; error?: string }> {
  try {
    const validatedSnapshots = snapshots.map(snapshot => createSnapshotSchema.parse(snapshot))

    const response = await api.post('/api/snapshots/bulk', {
      snapshots: validatedSnapshots
    })

    if (!response.success) {
      throw new Error(String(response.error) || 'Failed to create bulk snapshots')
    }

    revalidatePath('/dashboard/snapshots')

    return { success: true, data: response.data }
  } catch (error) {
    console.error('Error creating bulk snapshots:', error)
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to create bulk snapshots',
    }
  }
}
