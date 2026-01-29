/**
 * Attendance Management Service
 * 
 * Handles business logic for employee check-in, check-out, and attendance tracking.
 * Requirements: 18.1, 18.2, 18.4
 */

import { Env } from '../types/env';
import { getDatabase, schema } from '../db';
import { and, eq, desc, sql } from 'drizzle-orm';
import { EmployeeScheduleRepository } from '../repositories/employee-schedule.repository';

import { getAttendanceRepository } from '../repositories/attendance.repository';

import { getOperationalDate } from '../utils/date-utils';

export interface CheckInInput {
  user_id: string;
  branch_id: string;
  notes?: string;
}

export async function checkIn(_env: Env, input: CheckInInput) {
  // ... existing setup ...
  const db = getDatabase();
  const today = new Date(); // Current actual time

  // OPERATIONAL DAY LOGIC:
  // If it's 2 AM, this returns yesterday's date string.
  const todayStr = getOperationalDate(today);

  // ... (user lookup code) ...
  const [user] = await db.select()
    .from(schema.users)
    .where(eq(schema.users.clerk_id, input.user_id))
    .limit(1);

  if (!user) {
    throw new Error('User not found in database. Please contact administrator.');
  }

  const actualUserId = user.id;

  // ... (existing check logic) ...
  const existingEntry = await db.select().from(schema.attendance).where(
    and(
      eq(schema.attendance.user_id, actualUserId),
      eq(schema.attendance.attendance_date, todayStr)
    )
  ).limit(1);

  if (existingEntry.length > 0) {
    throw new Error('User has already checked in today.');
  }

  const schedulesRepo = new EmployeeScheduleRepository();
  const attendanceRepo = getAttendanceRepository(); // NEW: Get repo

  // Use the operational date to determine the day of week for the schedule
  const operationalDay = new Date(todayStr);
  const dayOfWeek = operationalDay.getDay(); // 0-6

  // Get schedule for today
  const schedule = await schedulesRepo.findByUserIdAndDay(actualUserId, dayOfWeek);

  let status: 'present' | 'late' | 'absent' = 'present';

  // NEW: Check for approved exemption
  const exemption = await attendanceRepo.findApprovedExemption(actualUserId, todayStr);

  // Calculate variance if schedule exists
  if (schedule && !schedule.is_off && schedule.start_time) {
    const now = new Date();
    const [schedHour, schedMin] = schedule.start_time.split(':').map(Number);

    const scheduledTime = new Date(now);
    scheduledTime.setHours(schedHour, schedMin, 0, 0);

    // Calculate difference in minutes
    const diffMs = now.getTime() - scheduledTime.getTime();
    const diffMins = Math.floor(diffMs / 60000);

    // If late by more than 15 minutes
    if (diffMins > 15) {
      if (exemption && exemption.type === 'late_entry') {
        // User has an approved late entry exemption
        status = 'present';
      } else {
        status = 'late';
      }
    }
  }

  const [newAttendance] = await db.insert(schema.attendance).values({
    user_id: actualUserId,
    branch_id: input.branch_id,
    attendance_date: todayStr,
    check_in_time: new Date().toISOString(),
    status: status,
    notes: exemption ? `Exemption: ${exemption.reason}` : input.notes, // Append note
    created_by: actualUserId,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  }).returning();

  return newAttendance;
}

export interface CheckOutInput {
  attendance_id: string;
  notes?: string;
}

/**
 * Checks out a user for the current day.
 * Requirement 18.1: Implement checkOut() method
 */
export async function checkOut(_env: Env, input: CheckOutInput) {
  const db = getDatabase();

  const [entry] = await db.select().from(schema.attendance).where(eq(schema.attendance.id, input.attendance_id));

  if (!entry) {
    throw new Error('Attendance record not found.');
  }

  if (entry.check_out_time) {
    throw new Error('User has already checked out.');
  }

  const checkOutTime = new Date();
  const checkInTime = new Date(entry.check_in_time);
  const workHours = (checkOutTime.getTime() - checkInTime.getTime()) / (1000 * 60 * 60);

  const [updatedAttendance] = await db.update(schema.attendance).set({
    check_out_time: checkOutTime.toISOString(),
    work_hours: workHours,
    notes: input.notes,
  }).where(eq(schema.attendance.id, input.attendance_id)).returning();

  return updatedAttendance;
}

export interface ListAttendanceInput {
  branch_id?: string;
  user_id?: string;
  start_date?: Date;
  end_date?: Date;
  page?: number;
  limit?: number;
}

/**
 * Lists attendance records based on filters.
 * Requirement 18.1: Implement list() method
 */
export async function list(_env: Env, input: ListAttendanceInput) {
  const db = getDatabase();
  const conditions = [];

  if (input.branch_id) {
    conditions.push(eq(schema.attendance.branch_id, input.branch_id));
  }
  if (input.user_id) {
    conditions.push(eq(schema.attendance.user_id, input.user_id));
  }
  if (input.start_date) {
    conditions.push(sql`${schema.attendance.attendance_date} >= ${input.start_date.toISOString()}`);
  }
  if (input.end_date) {
    conditions.push(sql`${schema.attendance.attendance_date} <= ${input.end_date.toISOString()}`);
  }

  const page = input.page ?? 1;
  const limit = Math.min(input.limit ?? 50, 100);
  const offset = (page - 1) * limit;

  const countResult = await db
    .select({ count: sql<number>`count(*)` })
    .from(schema.attendance)
    .where(conditions.length ? and(...conditions) : undefined)
    .get() as { count: number } | undefined;

  const total = countResult?.count ?? 0;

  const aggregations = await db
    .select({
      total_records: sql<number>`count(*)`,
      total_hours: sql<number>`sum(coalesce(${schema.attendance.work_hours}, 0))`,
      present_days: sql<number>`sum(case when ${schema.attendance.status} = 'present' then 1 else 0 end)`,
      absent_days: sql<number>`sum(case when ${schema.attendance.status} = 'absent' then 1 else 0 end)`,
      late_days: sql<number>`sum(case when ${schema.attendance.status} = 'late' then 1 else 0 end)`,
    })
    .from(schema.attendance)
    .where(conditions.length ? and(...conditions) : undefined)
    .get() as { total_records: number; total_hours: number; present_days: number; absent_days: number; late_days: number } | undefined;

  const data = await db
    .select({
      id: schema.attendance.id,
      user_id: schema.attendance.user_id,
      branch_id: schema.attendance.branch_id,
      attendance_date: schema.attendance.attendance_date,
      check_in_time: schema.attendance.check_in_time,
      check_out_time: schema.attendance.check_out_time,
      work_hours: schema.attendance.work_hours,
      status: schema.attendance.status,
      notes: schema.attendance.notes,
      created_at: schema.attendance.created_at,
      updated_at: schema.attendance.updated_at,
      user_name: sql<string>`(select full_name from users where users.id = ${schema.attendance.user_id})`,
      branch_name: sql<string>`(select name from branches where branches.id = ${schema.attendance.branch_id})`,
    })
    .from(schema.attendance)
    .where(conditions.length ? and(...conditions) : undefined)
    .orderBy(desc(schema.attendance.attendance_date))
    .limit(limit)
    .offset(offset)
    .all();

  const totalHours = Number(aggregations?.total_hours ?? 0);
  const totalRecords = Number(aggregations?.total_records ?? 0);
  const averageHours = totalRecords > 0 ? totalHours / totalRecords : 0;

  return {
    data,
    meta: {
      page,
      limit,
      total,
      pages: Math.ceil(total / limit),
      filters: {
        branch_id: input.branch_id,
        user_id: input.user_id,
        start_date: input.start_date,
        end_date: input.end_date,
      },
    },
    aggregations: {
      total_attendance_records: totalRecords,
      total_hours_worked: totalHours,
      average_hours_per_day: Number(averageHours.toFixed(2)),
      present_days: Number(aggregations?.present_days ?? 0),
      absent_days: Number(aggregations?.absent_days ?? 0),
      late_days: Number(aggregations?.late_days ?? 0),
    },
  };
}

/**
 * Generates attendance reports.
 * Requirement 18.1: Implement getReports() method
 */
export async function getReports(_env: Env, input: ListAttendanceInput) {
  const result = await list(_env, input);
  const totalDays = Number(result.aggregations?.total_attendance_records ?? 0);
  const totalHours = Number(result.aggregations?.total_hours_worked ?? 0);
  const presentDays = Number(result.aggregations?.present_days ?? 0);
  const lateDays = Number(result.aggregations?.late_days ?? 0);
  const absentDays = Number(result.aggregations?.absent_days ?? 0);
  const averageHours = totalDays > 0 ? totalHours / totalDays : 0;
  const halfDays = Math.max(0, totalDays - presentDays - lateDays - absentDays);

  return {
    total_days: totalDays,
    present_days: presentDays,
    late_days: lateDays,
    half_days: halfDays,
    absent_days: absentDays,
    total_work_hours: totalHours,
    average_work_hours: Number(averageHours.toFixed(2)),
  };
}

export interface AdjustAttendanceInput {
  attendance_id: string;
  check_in_time: Date;
  check_out_time?: Date;
  status: 'present' | 'absent' | 'late' | 'half_day';
  notes?: string;
  manager_notes?: string;
  penalty_status?: 'none' | 'warning' | 'deduction';
  penalty_amount?: number;
  reviewed_by?: string;
}

export async function adjust(_env: Env, input: AdjustAttendanceInput) {
  const db = getDatabase();

  const workHours = input.check_out_time
    ? (input.check_out_time.getTime() - input.check_in_time.getTime()) / (1000 * 60 * 60)
    : undefined;

  const [updated] = await db
    .update(schema.attendance)
    .set({
      check_in_time: input.check_in_time.toISOString(),
      check_out_time: input.check_out_time?.toISOString(),
      work_hours: workHours,
      status: input.status,
      notes: input.notes,
      manager_notes: input.manager_notes,
      penalty_status: input.penalty_status,
      penalty_amount: input.penalty_amount,
      reviewed_by: input.reviewed_by,
      updated_at: new Date().toISOString(),
    })
    .where(eq(schema.attendance.id, input.attendance_id))
    .returning();

  if (!updated) {
    throw new Error('Attendance record not found.');
  }

  return updated;
}
