/**
 * Shift Management Service
 * 
 * Handles business logic for opening, closing, and managing shifts.
 * Requirements: 16.1, 16.3, 16.4, 16.5
 */

import { Env } from '../types/env';
import { getDatabase, schema } from '../db';
import { and, eq } from 'drizzle-orm';

export interface OpenShiftInput {
  branch_id: string;
  user_id: string;
  opening_balance: number;
}

/**
 * Opens a new shift for a given branch.
 * Requirement 16.1: Implement openShift() method
 * Requirement 16.5: Prevent overlapping shifts per branch
 */
export async function openShift(env: Env, input: OpenShiftInput) {
  const db = getDatabase(env);

  // Check for existing open shifts in the same branch
  const existingOpenShift = await db.select().from(schema.shifts).where(
    and(
      eq(schema.shifts.branch_id, input.branch_id),
      eq(schema.shifts.status, 'open')
    )
  ).limit(1);

  if (existingOpenShift.length > 0) {
    throw new Error('An open shift already exists for this branch.');
  }

  const [newShift] = await db.insert(schema.shifts).values({
    branch_id: input.branch_id,
    user_id: input.user_id,
    opening_balance: input.opening_balance,
    status: 'open',
    created_at: new Date(),
    updated_at: new Date(),
  }).returning();

  return newShift;
}

export interface CloseShiftInput {
  shift_id: string;
  closing_balance: number;
  notes?: string;
}

/**
 * Closes an open shift.
 * Requirement 16.1: Implement closeShift() method
 */
export async function closeShift(env: Env, input: CloseShiftInput) {
  const db = getDatabase(env);

  const [shift] = await db.select().from(schema.shifts).where(eq(schema.shifts.id, input.shift_id));

  if (!shift) {
    throw new Error('Shift not found.');
  }

  if (shift.status !== 'open') {
    throw new Error('Shift is not open.');
  }

  const [closedShift] = await db.update(schema.shifts).set({
    closing_balance: input.closing_balance,
    close_time: new Date(),
    status: 'closed',
    notes: input.notes,
  }).where(eq(schema.shifts.id, input.shift_id)).returning();

  return closedShift;
}

/**
 * Gets a summary of a shift, including sales and expenses.
 * Requirement 16.1: Implement getShiftSummary() method
 */
export async function getShiftSummary(env: Env, shiftId: string) {
  const db = getDatabase(env);

  const [shift] = await db.select().from(schema.shifts).where(eq(schema.shifts.id, shiftId));

  if (!shift) {
    throw new Error('Shift not found.');
  }

  const sales = await db.select().from(schema.sales).where(eq(schema.sales.shift_id, shiftId));
  const expenses = await db.select().from(schema.shiftExpenses).where(eq(schema.shiftExpenses.shift_id, shiftId));

  const totalSales = sales.reduce((sum, sale) => sum + Number(sale.total_amount), 0);
  const salesByPaymentMethod = sales.reduce((acc, sale) => {
    const method = sale.payment_method as keyof typeof acc;
    acc[method] = (acc[method] || 0) + Number(sale.total_amount);
    return acc;
  }, {} as Record<string, number>);

  const totalExpenses = expenses.reduce((sum, expense) => sum + Number(expense.amount), 0);
  const expensesByCategory = expenses.reduce((acc, expense) => {
    const category = expense.category as keyof typeof acc;
    acc[category] = (acc[category] || 0) + Number(expense.amount);
    return acc;
  }, {} as Record<string, number>);

  return {
    ...shift,
    total_sales: totalSales,
    sales_by_payment_method: salesByPaymentMethod,
    total_expenses: totalExpenses,
    expenses_by_category: expensesByCategory,
  };
}

/**
 * Locks a closed shift to prevent further modification.
 * Requirement 16.1: Implement lockShift() method
 */
export async function lockShift(env: Env, shiftId: string) {
  const db = getDatabase(env);

  const [shift] = await db.select().from(schema.shifts).where(eq(schema.shifts.id, shiftId));

  if (!shift) {
    throw new Error('Shift not found.');
  }

  if (shift.status !== 'closed') {
    throw new Error('Only closed shifts can be locked.');
  }

  const [lockedShift] = await db.update(schema.shifts).set({
    status: 'locked',
  }).where(eq(schema.shifts.id, shiftId)).returning();

  return lockedShift;
}
