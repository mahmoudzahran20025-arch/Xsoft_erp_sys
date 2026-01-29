'use server'

import { db } from '../db'
import { attendance } from '../db/schema'
import { eq, and, desc, sql } from 'drizzle-orm'
import { getCurrentUser } from '../auth'

/**
 * Get current user from Clerk
 */
async function getCurrentAuthUser() {
  const user = await getCurrentUser()
  if (!user) {
    throw new Error('Unauthorized')
  }
  return user
}

/**
 * Calculate work hours between check-in and check-out times
 */
function calculateWorkHours(checkInTime: Date, checkOutTime: Date): number {
  const diffMs = checkOutTime.getTime() - checkInTime.getTime()
  const diffHours = diffMs / (1000 * 60 * 60)
  return Math.round(diffHours * 100) / 100 // Round to 2 decimal places
}

/**
 * Determine if check-in is late based on scheduled start time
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
 */
export async function checkIn(data: {
  user_id: string
  branch_id: string
  attendance_date: Date
  notes?: string
}) {
  try {
    const currentUser = await getCurrentAuthUser()

    // Check if already checked in today
    const existingAttendance = await db.query.attendance.findFirst({
      where: and(
        eq(attendance.user_id, data.user_id),
        eq(attendance.attendance_date, data.attendance_date.toISOString().split('T')[0])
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
        attendance_date: data.attendance_date.toISOString().split('T')[0],
        check_in_time: checkInTime.toISOString(),
        status,
        notes: data.notes,
        created_by: currentUser.id,
      })
      .returning()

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
 */
export async function checkOut(attendanceId: string) {
  try {
    await getCurrentAuthUser()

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
    const checkInDate = new Date(existingAttendance.check_in_time)
    const workHours = calculateWorkHours(
      checkInDate,
      checkOutTime
    )
    const status = determineAttendanceStatus(
      checkInDate,
      checkOutTime
    )

    // Update attendance record
    const [updatedAttendance] = await db
      .update(attendance)
      .set({
        check_out_time: checkOutTime.toISOString(),
        work_hours: workHours,
        status,
        updated_at: new Date().toISOString(),
      })
      .where(eq(attendance.id, attendanceId))
      .returning()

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
          sql`${attendance.attendance_date} >= ${startDate.toISOString().split('T')[0]}`,
          sql`${attendance.attendance_date} <= ${endDate.toISOString().split('T')[0]}`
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
 * Get today's attendance for current user
 */
export async function getTodayAttendance() {
  try {
    const currentUser = await getCurrentAuthUser()
    const today = new Date()
    today.setHours(0, 0, 0, 0)

    const record = await db.query.attendance.findFirst({
      where: and(
        eq(attendance.user_id, currentUser.id),
        eq(attendance.attendance_date, today.toISOString().split('T')[0])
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
