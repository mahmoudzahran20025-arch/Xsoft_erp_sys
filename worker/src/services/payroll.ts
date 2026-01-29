/**
 * Payroll Service
 * 
 * Handles business logic for calculating payroll, generating payroll runs, and managing points.
 * Requirements: 19.1, 19.2, 19.4, 19.5
 */

import { Env } from '../types/env';
import { getDatabase, schema } from '../db';
import { and, eq, sql } from 'drizzle-orm';

export interface PayrollCalculationInput {
  user_id: string;
  start_date: Date;
  end_date: Date;
}

/**
 * Calculates payroll for a single user over a given period.
 * Requirement 19.1: Implement calculatePayroll() method
 */
export async function calculatePayroll(_env: Env, input: PayrollCalculationInput) {
  const db = getDatabase();

  const [user] = await db
    .select({ hourly_rate: schema.users.hourly_rate })
    .from(schema.users)
    .where(eq(schema.users.id, input.user_id));

  if (!user) {
    throw new Error('User not found');
  }

  const attendanceRecords = await db.select().from(schema.attendance).where(
    and(
      eq(schema.attendance.user_id, input.user_id),
      sql`${schema.attendance.attendance_date} >= ${input.start_date.toISOString()}`,
      sql`${schema.attendance.attendance_date} <= ${input.end_date.toISOString()}`
    )
  );

  const totalHours = attendanceRecords.reduce((sum, record) => sum + (record.work_hours || 0), 0);
  const baseSalary = totalHours * Number(user.hourly_rate || 0);

  // Points and other adjustments would be calculated and added here

  return {
    user_id: input.user_id,
    start_date: input.start_date,
    end_date: input.end_date,
    total_hours: totalHours,
    base_salary: baseSalary,
    // ... other details
  };
}
