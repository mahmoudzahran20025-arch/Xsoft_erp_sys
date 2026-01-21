'use server'

import { api } from '@/lib/api-client'
import { revalidatePath } from 'next/cache'
import { z } from 'zod'

// ============================================================================
// Types
// ============================================================================

export interface CashShift {
  id: string
  branch_id: string
  shift_number: string
  start_time: string
  end_time?: string
  opening_balance: number
  closing_balance?: number
  cash_sales: number
  card_sales: number
  digital_sales: number
  total_sales: number
  expenses: number
  net_cash: number
  status: 'open' | 'closed'
  created_by: string
  closed_by?: string
  created_at: string
  updated_at: string
}

export interface ShiftExpense {
  id: string
  shift_id: string
  description: string
  amount: number
  receipt?: string
  created_at: string
}

export interface CreateShiftData {
  branch_id: string
  shift_number: string
  opening_balance: number
}

export interface CloseShiftData {
  closing_balance: number
  expenses?: {
    description: string
    amount: number
    receipt?: string
  }[]
}

// ============================================================================
// Validation Schemas
// ============================================================================

const requiredStringSchema = z.string().min(1, 'This field is required')
const nonNegativeNumberSchema = z.number().min(0, 'Value must be non-negative')

const cashShiftSchema = z.object({
  branch_id: requiredStringSchema,
  shift_number: requiredStringSchema,
  opening_balance: nonNegativeNumberSchema,
})

// ============================================================================
// Shift Functions
// ============================================================================

/**
 * Get cash shifts
 */
export async function getCashShifts(
  filters: {
    branch_id?: string
    date_from?: Date
    date_to?: Date
    status?: 'open' | 'closed'
    page?: number
    limit?: number
  } = {}
): Promise<{ success: boolean; data?: CashShift[]; meta?: any; aggregations?: any; error?: string }> {
  try {
    const response = await api.post('/api/shifts', { filters })

    if (!response.success) {
      throw new Error(response.error?.message || 'Failed to fetch cash shifts')
    }

    return { success: true, data: response.data, meta: response.meta, aggregations: response.aggregations }
  } catch (error) {
    console.error('Error fetching cash shifts:', error)
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to fetch cash shifts',
    }
  }
}

/**
 * Get shift by ID
 */
export async function getShiftById(
  shiftId: string
): Promise<{ success: boolean; data?: CashShift; error?: string }> {
  try {
    const response = await api.get(`/api/shifts/${shiftId}`)

    if (!response.success) {
      throw new Error(response.error?.message || 'Failed to fetch shift')
    }

    return { success: true, data: response.data }
  } catch (error) {
    console.error('Error fetching shift:', error)
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to fetch shift',
    }
  }
}

/**
 * Get active shift for branch
 */
export async function getActiveShift(
  branchId: string
): Promise<{ success: boolean; data?: CashShift; error?: string }> {
  try {
    const response = await api.get(`/api/shifts/active/${branchId}`)

    if (!response.success) {
      throw new Error(response.error?.message || 'Failed to fetch active shift')
    }

    return { success: true, data: response.data }
  } catch (error) {
    console.error('Error fetching active shift:', error)
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to fetch active shift',
    }
  }
}

/**
 * Alias for getCashShifts for compatibility
 */
export async function getShifts(
  filters?: any
): Promise<{ success: boolean; data?: CashShift[]; meta?: any; aggregations?: any; error?: string }> {
  return getCashShifts(filters || {})
}

/**
 * Open new shift
 */
export async function openShift(
  data: CreateShiftData
): Promise<{ success: boolean; data?: CashShift; error?: string }> {
  try {
    const validatedData = cashShiftSchema.parse(data)

    const response = await api.post('/api/shifts/open', validatedData)

    if (!response.success) {
      throw new Error(response.error?.message || 'Failed to open shift')
    }

    revalidatePath('/dashboard/shifts')

    return { success: true, data: response.data }
  } catch (error) {
    console.error('Error opening shift:', error)
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to open shift',
    }
  }
}

/**
 * Close shift
 */
export async function closeShift(
  shiftId: string,
  data: CloseShiftData
): Promise<{ success: boolean; data?: CashShift; error?: string }> {
  try {
    const response = await api.post(`/api/shifts/${shiftId}/close`, data)

    if (!response.success) {
      throw new Error(response.error?.message || 'Failed to close shift')
    }

    revalidatePath('/dashboard/shifts')

    return { success: true, data: response.data }
  } catch (error) {
    console.error('Error closing shift:', error)
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to close shift',
    }
  }
}

/**
 * Add expense to shift
 */
export async function addShiftExpense(
  shiftId: string,
  expense: {
    description: string
    amount: number
    receipt?: string
  }
): Promise<{ success: boolean; data?: ShiftExpense; error?: string }> {
  try {
    const response = await api.post(`/api/shifts/${shiftId}/expenses`, expense)

    if (!response.success) {
      throw new Error(response.error?.message || 'Failed to add shift expense')
    }

    revalidatePath('/dashboard/shifts')

    return { success: true, data: response.data }
  } catch (error) {
    console.error('Error adding shift expense:', error)
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to add shift expense',
    }
  }
}

/**
 * Delete shift expense
 */
export async function deleteShiftExpense(
  expenseId: string
): Promise<{ success: boolean; error?: string }> {
  try {
    const response = await api.delete(`/api/shifts/expenses/${expenseId}`)

    if (!response.success) {
      throw new Error(response.error?.message || 'Failed to delete shift expense')
    }

    revalidatePath('/dashboard/shifts')

    return { success: true }
  } catch (error) {
    console.error('Error deleting shift expense:', error)
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to delete shift expense',
    }
  }
}

/**
 * Create new cash shift
 */
export async function createCashShift(
  data: CreateShiftData
): Promise<{ success: boolean; data?: CashShift; error?: string }> {
  try {
    const validatedData = cashShiftSchema.parse(data)

    const response = await api.post('/api/shifts', validatedData)

    if (!response.success) {
      throw new Error(response.error?.message || 'Failed to create cash shift')
    }

    revalidatePath('/dashboard/shifts')

    return { success: true, data: response.data }
  } catch (error) {
    console.error('Error creating cash shift:', error)
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to create cash shift',
    }
  }
}

/**
 * Close cash shift
 */
export async function closeCashShift(
  shiftId: string,
  data: CloseShiftData
): Promise<{ success: boolean; data?: CashShift; error?: string }> {
  try {
    const response = await api.post(`/api/shifts/${shiftId}/close`, data)

    if (!response.success) {
      throw new Error(response.error?.message || 'Failed to close cash shift')
    }

    revalidatePath('/dashboard/shifts')

    return { success: true, data: response.data }
  } catch (error) {
    console.error('Error closing cash shift:', error)
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to close cash shift',
    }
  }
}
