"use server"

import { api } from '@/lib/api-client'
import { revalidatePath } from 'next/cache'

export async function checkIn(data: { branch_id: string; notes?: string }) {
  try {
    const response = await api.post('/api/attendance/check-in', data)
    if (!response.success) {
      throw new Error(response.error?.message || 'Failed to check in')
    }
    revalidatePath('/dashboard/attendance')
    return { success: true, data: response.data }
  } catch (error) {
    console.error('Error checking in:', error)
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to check in',
    }
  }
}

/**
 * Check out employee
 * Requirements: 9.3, 9.4, 9.8
 */
export async function checkOut(attendanceId: string, notes?: string) {
  try {
    const response = await api.post('/api/attendance/check-out', {
      attendance_id: attendanceId,
      notes,
    })
    if (!response.success) {
      throw new Error(response.error?.message || 'Failed to check out')
    }
    revalidatePath('/dashboard/attendance')
    return { success: true, data: response.data }
  } catch (error) {
    console.error('Error checking out:', error)
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to check out',
    }
  }
}

/**
 * Get attendance records for a user
 */
export async function getUserAttendance(
  userId: string,
  startDate?: Date,
  endDate?: Date
): Promise<{ success: boolean; data?: any[]; meta?: any; aggregations?: any; error?: string }> {
  try {
    const params = new URLSearchParams({ user_id: userId })
    if (startDate) params.set('start_date', startDate.toISOString())
    if (endDate) params.set('end_date', endDate.toISOString())
    const response = await api.get(`/api/attendance?${params.toString()}`)
    if (!response.success) {
      throw new Error(response.error?.message || 'Failed to fetch attendance')
    }
    return { success: true, data: response.data, meta: response.meta, aggregations: response.aggregations }
  } catch (error) {
    console.error('Error fetching attendance:', error)
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to fetch attendance',
    }
  }
}

/**
 * Get all attendance records for a branch
 */
export async function getBranchAttendance(
  branchId: string,
  date?: Date
): Promise<{ success: boolean; data?: any[]; meta?: any; aggregations?: any; error?: string }> {
  try {
    const params = new URLSearchParams({ branch_id: branchId })
    if (date) {
      params.set('start_date', date.toISOString())
      params.set('end_date', date.toISOString())
    }
    const response = await api.get(`/api/attendance?${params.toString()}`)
    if (!response.success) {
      throw new Error(response.error?.message || 'Failed to fetch branch attendance')
    }
    return { success: true, data: response.data, meta: response.meta, aggregations: response.aggregations }
  } catch (error) {
    console.error('Error fetching branch attendance:', error)
    return {
      success: false,
      error:
        error instanceof Error ? error.message : 'Failed to fetch branch attendance',
    }
  }
}

/**
 * Get today's attendance for current user
 */
export async function getTodayAttendance() {
  try {
    const today = new Date()
    today.setHours(0, 0, 0, 0)
    const params = new URLSearchParams({
      start_date: today.toISOString(),
      end_date: today.toISOString(),
    })
    const response = await api.get(`/api/attendance?${params.toString()}`)
    if (!response.success) {
      throw new Error(response.error?.message || 'Failed to fetch today attendance')
    }
    const data = Array.isArray(response.data) ? response.data[0] ?? null : response.data
    return { success: true, data }
  } catch (error) {
    console.error('Error fetching today attendance:', error)
    return {
      success: false,
      error:
        error instanceof Error ? error.message : 'Failed to fetch today attendance',
    }
  }
}

/**
 * Manually adjust attendance record (Manager only)
 * Requirements: 9.7, 9.8
 */
export async function adjustAttendance(
  attendanceId: string,
  data: {
    check_in_time?: Date
    check_out_time?: Date
    status?: 'present' | 'absent' | 'late' | 'half_day'
    notes?: string
    manager_notes?: string
    penalty_status?: 'none' | 'warning' | 'deduction'
    penalty_amount?: number
  }
) {
  try {
    const response = await api.put(`/api/attendance/${attendanceId}`, {
      check_in_time: data.check_in_time?.toISOString(),
      check_out_time: data.check_out_time?.toISOString(),
      status: data.status,
      notes: data.notes,
      manager_notes: data.manager_notes,
      penalty_status: data.penalty_status,
      penalty_amount: data.penalty_amount,
    })
    if (!response.success) {
      throw new Error(response.error?.message || 'Failed to adjust attendance')
    }
    revalidatePath('/dashboard/attendance')
    return { success: true, data: response.data }
  } catch (error) {
    console.error('Error adjusting attendance:', error)
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to adjust attendance',
    }
  }
}

/**
 * Get attendance statistics for a user
 */
export async function getAttendanceStats(
  userId: string,
  startDate: Date,
  endDate: Date
): Promise<{ success: boolean; data?: any; meta?: any; aggregations?: any; error?: string }> {
  try {
    const params = new URLSearchParams({
      user_id: userId,
      start_date: startDate.toISOString(),
      end_date: endDate.toISOString(),
    })
    const response = await api.get(`/api/attendance/reports?${params.toString()}`)
    if (!response.success) {
      throw new Error(response.error?.message || 'Failed to fetch attendance stats')
    }
    return { success: true, data: response.data, meta: response.meta, aggregations: response.aggregations }
  } catch (error) {
    console.error('Error fetching attendance stats:', error)
    return {
      success: false,
      error:
        error instanceof Error ? error.message : 'Failed to fetch attendance stats',
    }
  }
}
