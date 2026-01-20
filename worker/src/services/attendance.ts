/**
 * Attendance Management Service
 * 
 * Handles business logic for employee check-in, check-out, and attendance tracking.
 * Requirements: 18.1, 18.2, 18.4
 */

import { Env } from '../types/env';
import { getDatabase, schema } from '../db';
import { and, eq, gte, lte } from 'drizzle-orm';

export interface CheckInInput {
  user_id: string;
  branch_id: string;
  notes?: string;
}

/**
 * Checks in a user for the current day.
 * Requirement 18.1: Implement checkIn() method
 */
export async function checkIn(_env: Env, input: CheckInInput) {
  const db = getDatabase();
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  // Check if already checked in today
  const existingEntry = await db.select().from(schema.attendance).where(
    and(
      eq(schema.attendance.user_id, input.user_id),
      eq(schema.attendance.attendance_date, today)
    )
  ).limit(1);

  if (existingEntry.length > 0) {
    throw new Error('User has already checked in today.');
  }

  const [newAttendance] = await db.insert(schema.attendance).values({
    user_id: input.user_id,
    branch_id: input.branch_id,
    attendance_date: today,
    check_in_time: new Date(),
    status: 'present', // Simplified status
    notes: input.notes,
    created_by: input.user_id, // Assuming self check-in
    created_at: new Date(),
    updated_at: new Date(),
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
    check_out_time: checkOutTime,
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
    conditions.push(gte(schema.attendance.attendance_date, input.start_date));
  }
  if (input.end_date) {
    conditions.push(lte(schema.attendance.attendance_date, input.end_date));
  }

  return db.select().from(schema.attendance).where(and(...conditions));
}

/**
 * Generates attendance reports.
 * Requirement 18.1: Implement getReports() method
 */
export async function getReports(_env: Env, input: ListAttendanceInput) {
  const records = await list(_env, input);

  const totalHours = records.reduce((sum, record) => sum + (record.work_hours || 0), 0);
  const totalDays = records.length;
  const presentDays = records.filter((r) => r.status === 'present').length;
  const lateDays = records.filter((r) => r.status === 'late').length;
  const halfDays = records.filter((r) => r.status === 'half_day').length;
  const absentDays = records.filter((r) => r.status === 'absent').length;
  const averageHours = totalDays > 0 ? totalHours / totalDays : 0;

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
}

export async function adjust(_env: Env, input: AdjustAttendanceInput) {
  const db = getDatabase();

  const workHours = input.check_out_time
    ? (input.check_out_time.getTime() - input.check_in_time.getTime()) / (1000 * 60 * 60)
    : undefined;

  const [updated] = await db
    .update(schema.attendance)
    .set({
      check_in_time: input.check_in_time,
      check_out_time: input.check_out_time,
      work_hours: workHours,
      status: input.status,
      notes: input.notes,
      updated_at: new Date(),
    })
    .where(eq(schema.attendance.id, input.attendance_id))
    .returning();

  if (!updated) {
    throw new Error('Attendance record not found.');
  }

  return updated;
}
