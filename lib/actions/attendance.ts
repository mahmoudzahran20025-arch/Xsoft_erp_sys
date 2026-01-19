'use server'

import { db } from '@/lib/db'
import { attendance, users } from '@/db/schema'
import { eq, and, desc, gte, lte } from 'drizzle-orm'
import { revalidatePath } from 'next/cache'
import { auth } from '@clerk/nextjs/server'
import { attendanceSchema } from '@/lib/validation/schemas'
import type { NewAttendance, Attendance } from '@/db/schema'
import { createAuditLog } from './audit'

/**
 * Get current user from Clerk
 */
async function getCurrentUser() {
  const { userId } = await auth()
  if (!userId) {
    throw new Error('Unauthorized')
  }

  const user = await db.query.users.findFirst({
    where: eq(users.clerk_id, userId),
  })

  if (!user) {
    throw new Error('User not found')
  }

  return user
}

/**
 * Calculate work hours between check-in and check-out times
 * Requirements: 9.4
 */
function calculateWorkHours(checkInTime: Date, checkOutTime: Date): number {
  const diffMs = checkOutTime.getTime() - checkInTime.getTime()
  const diffHours = diffMs / (1000 * 60 * 60)
  return Math.round(diffHours * 100) / 100 // Round to 2 decimal places
}

/**
 * Determine if check-in is late based on scheduled start time
 * Requirements: 9.6
 * Default scheduled start time is 9:00 AM
 */
function isLateCheckIn(checkInTime: Date, scheduledStartHour: number = 9): boolean {
  const checkInHour = checkInTime.getHours()
  const checkInMinute = checkInTime.getMinutes()
  const checkInTotalMinutes = checkInHour * 60 + checkInMinute
  const scheduledStartMinutes = scheduledStartHour * 60

  return checkInTotalMinutes > scheduledStartMinutes
}

/**
 * Determine attendance status based on check-in time and work hours
 * Requirements: 9.5, 9.6
 */
function determineAttendanceStatus(
  checkInTime: Date,
  checkOutTime?: Date,
  scheduledStartHour: number = 9
): 'present' | 'absent' | 'late' | 'half_day' {
  const isLate = isLateCheckIn(checkInTime, scheduledStartHour)

  if (checkOutTime) {
    const workHours = calculateWorkHours(checkInTime, checkOutTime)
    
    // Half day if worked less than 4 hours
    if (workHours < 4) {
      return 'half_day'
    }
    
    // Late if checked in late, otherwise present
    return isLate ? 'late' : 'present'
  }

  // If no check-out yet, determine based on check-in time
  return isLate ? 'late' : 'present'
}

/**
 * Check in employee
 * Requirements: 9.1, 9.2, 9.6, 9.8
 */
export async function checkIn(data: {
  user_id: string
  branch_id: string
  attendance_date: Date
  notes?: string
}) {
  try {
    const currentUser = await getCurrentUser()

    // Check if already checked in today
    const existingAttendance = await db.query.attendance.findFirst({
      where: and(
        eq(attendance.user_id, data.user_id),
        eq(attendance.attendance_date, data.attendance_date)
      ),
    })

    if (existingAttendance) {
      return {
        success: false,
        error: 'Already checked in today',
      }
    }

    const checkInTime = new Date()
    const status = determineAttendanceStatus(checkInTime)

    // Create attendance record
    const [newAttendance] = await db
      .insert(attendance)
      .values({
        user_id: data.user_id,
        branch_id: data.branch_id,
        attendance_date: data.attendance_date,
        check_in_time: checkInTime,
        status,
        notes: data.notes,
        created_by: currentUser.id,
      })
      .returning()

    // Create audit log
    await createAuditLog(
      currentUser.id,
      'create',
      'attendance',
      newAttendance.id,
      {
        new_value: {
          user_id: data.user_id,
          check_in_time: checkInTime,
          status,
        },
      }
    )

    revalidatePath('/dashboard/attendance')

    return {
      success: true,
      data: newAttendance,
    }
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
export async function checkOut(attendanceId: string) {
  try {
    const currentUser = await getCurrentUser()

    // Get existing attendance record
    const existingAttendance = await db.query.attendance.findFirst({
      where: eq(attendance.id, attendanceId),
    })

    if (!existingAttendance) {
      return {
        success: false,
        error: 'Attendance record not found',
      }
    }

    if (existingAttendance.check_out_time) {
      return {
        success: false,
        error: 'Already checked out',
      }
    }

    const checkOutTime = new Date()
    const workHours = calculateWorkHours(
      existingAttendance.check_in_time,
      checkOutTime
    )
    const status = determineAttendanceStatus(
      existingAttendance.check_in_time,
      checkOutTime
    )

    // Update attendance record
    const [updatedAttendance] = await db
      .update(attendance)
      .set({
        check_out_time: checkOutTime,
        work_hours: workHours,
        status,
        updated_at: new Date(),
      })
      .where(eq(attendance.id, attendanceId))
      .returning()

    // Create audit log
    await createAuditLog(
      currentUser.id,
      'update',
      'attendance',
      attendanceId,
      {
        old_value: {
          check_out_time: null,
          work_hours: null,
        },
        new_value: {
          check_out_time: checkOutTime,
          work_hours: workHours,
          status,
        },
      }
    )

    revalidatePath('/dashboard/attendance')

    return {
      success: true,
      data: updatedAttendance,
    }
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
) {
  try {
    let query = db.query.attendance.findMany({
      where: eq(attendance.user_id, userId),
      orderBy: [desc(attendance.attendance_date)],
      with: {
        user: true,
        branch: true,
      },
    })

    // Apply date filters if provided
    if (startDate && endDate) {
      query = db.query.attendance.findMany({
        where: and(
          eq(attendance.user_id, userId),
          gte(attendance.attendance_date, startDate),
          lte(attendance.attendance_date, endDate)
        ),
        orderBy: [desc(attendance.attendance_date)],
        with: {
          user: true,
          branch: true,
        },
      })
    }

    const records = await query

    return {
      success: true,
      data: records,
    }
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
) {
  try {
    const targetDate = date || new Date()
    targetDate.setHours(0, 0, 0, 0)

    const records = await db.query.attendance.findMany({
      where: and(
        eq(attendance.branch_id, branchId),
        eq(attendance.attendance_date, targetDate)
      ),
      orderBy: [desc(attendance.check_in_time)],
      with: {
        user: true,
        branch: true,
      },
    })

    return {
      success: true,
      data: records,
    }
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
    const currentUser = await getCurrentUser()
    const today = new Date()
    today.setHours(0, 0, 0, 0)

    const record = await db.query.attendance.findFirst({
      where: and(
        eq(attendance.user_id, currentUser.id),
        eq(attendance.attendance_date, today)
      ),
    })

    return {
      success: true,
      data: record || null,
    }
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
  }
) {
  try {
    const currentUser = await getCurrentUser()

    // Check if user has permission to adjust attendance
    if (currentUser.role !== 'Admin' && currentUser.role !== 'Manager') {
      return {
        success: false,
        error: 'Unauthorized: Only managers can adjust attendance',
      }
    }

    // Get existing attendance record
    const existingAttendance = await db.query.attendance.findFirst({
      where: eq(attendance.id, attendanceId),
    })

    if (!existingAttendance) {
      return {
        success: false,
        error: 'Attendance record not found',
      }
    }

    // Calculate work hours if both times are provided
    let workHours = existingAttendance.work_hours
    const checkInTime = data.check_in_time || existingAttendance.check_in_time
    const checkOutTime = data.check_out_time || existingAttendance.check_out_time

    if (checkOutTime) {
      workHours = calculateWorkHours(checkInTime, checkOutTime)
    }

    // Determine status if not explicitly provided
    const status = data.status || determineAttendanceStatus(checkInTime, checkOutTime)

    // Update attendance record
    const [updatedAttendance] = await db
      .update(attendance)
      .set({
        check_in_time: data.check_in_time || existingAttendance.check_in_time,
        check_out_time: data.check_out_time || existingAttendance.check_out_time,
        work_hours: workHours,
        status,
        notes: data.notes || existingAttendance.notes,
        updated_at: new Date(),
      })
      .where(eq(attendance.id, attendanceId))
      .returning()

    // Create audit log
    await createAuditLog(
      currentUser.id,
      'update',
      'attendance',
      attendanceId,
      {
        old_value: {
          check_in_time: existingAttendance.check_in_time,
          check_out_time: existingAttendance.check_out_time,
          work_hours: existingAttendance.work_hours,
          status: existingAttendance.status,
        },
        new_value: {
          check_in_time: updatedAttendance.check_in_time,
          check_out_time: updatedAttendance.check_out_time,
          work_hours: updatedAttendance.work_hours,
          status: updatedAttendance.status,
        },
      }
    )

    revalidatePath('/dashboard/attendance')

    return {
      success: true,
      data: updatedAttendance,
    }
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
) {
  try {
    const records = await db.query.attendance.findMany({
      where: and(
        eq(attendance.user_id, userId),
        gte(attendance.attendance_date, startDate),
        lte(attendance.attendance_date, endDate)
      ),
    })

    const stats = {
      total_days: records.length,
      present_days: records.filter((r) => r.status === 'present').length,
      late_days: records.filter((r) => r.status === 'late').length,
      half_days: records.filter((r) => r.status === 'half_day').length,
      absent_days: records.filter((r) => r.status === 'absent').length,
      total_work_hours: records.reduce((sum, r) => sum + (r.work_hours || 0), 0),
      average_work_hours:
        records.length > 0
          ? records.reduce((sum, r) => sum + (r.work_hours || 0), 0) / records.length
          : 0,
    }

    return {
      success: true,
      data: stats,
    }
  } catch (error) {
    console.error('Error fetching attendance stats:', error)
    return {
      success: false,
      error:
        error instanceof Error ? error.message : 'Failed to fetch attendance stats',
    }
  }
}
