/**
 * Attendance Management Service
 * 
 * Handles business logic for employee check-in, check-out, and attendance tracking.
 * Requirements: 18.1, 18.2, 18.4
 */

import { Env } from '../types/env';
import { getDatabase, schema } from '../db';
import { and, eq } from 'drizzle-orm';

export interface CheckInInput {
  user_id: string;
  branch_id: string;
  notes?: string;
}

/**
 * Checks in a user for the current day.
 * Requirement 18.1: Implement checkIn() method
 */
export async function checkIn(env: Env, input: CheckInInput) {
  const db = getDatabase(env);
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
export async function checkOut(env: Env, input: CheckOutInput) {
  const db = getDatabase(env);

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
export async function list(env: Env, input: ListAttendanceInput) {
  const db = getDatabase(env);
  const conditions = [];

  if (input.branch_id) {
    conditions.push(eq(schema.attendance.branch_id, input.branch_id));
  }
  if (input.user_id) {
    conditions.push(eq(schema.attendance.user_id, input.user_id));
  }
  // Date filtering would be added here

  return db.select().from(schema.attendance).where(and(...conditions));
}

/**
 * Generates attendance reports.
 * Requirement 18.1: Implement getReports() method
 */
export async function getReports(env: Env, input: ListAttendanceInput) {
  const records = await list(env, input);

  const totalHours = records.reduce((sum, record) => sum + (record.work_hours || 0), 0);
  const summary = {
    total_records: records.length,
    total_hours_worked: totalHours,
    // More detailed reporting logic would be added here
  };

  return summary;
}
