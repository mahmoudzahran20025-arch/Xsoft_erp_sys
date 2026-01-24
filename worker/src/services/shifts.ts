/**
 * Shift Management Service
 * 
 * Handles business logic for opening, closing, and managing shifts.
 * Requirements: 16.1, 16.3, 16.4, 16.5
 */

import { Env } from '../types/env';
import { getDatabase, schema } from '../db';
import { and, eq, gte, lte, desc, sql } from 'drizzle-orm';

import { getOperationalDate } from '../utils/date-utils';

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
export async function openShift(_env: Env, input: OpenShiftInput) {
  const db = getDatabase();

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

  const now = new Date(); // Drizzle with mode: 'timestamp' handles Date → integer conversion
  const operationalDate = getOperationalDate(now);

  const [newShift] = await db.insert(schema.shifts).values({
    branch_id: input.branch_id,
    user_id: input.user_id,
    opening_balance: input.opening_balance,
    status: 'open',
    operational_date: operationalDate,
    created_at: now,
    updated_at: now,
  } as any).returning();

  return newShift;
}

export interface CloseShiftInput {
  shift_id: string;
  closing_balance: number;
  notes?: string;
}

export interface ShiftFilters {
  branch_id?: string;
  date_from?: Date;
  date_to?: Date;
  status?: 'open' | 'closed' | 'locked';
  page?: number;
  limit?: number;
}

/**
 * Closes an open shift.
 * Requirement 16.1: Implement closeShift() method
 */
export async function closeShift(_env: Env, input: CloseShiftInput) {
  const db = getDatabase();

  const [shift] = await db.select().from(schema.shifts).where(eq(schema.shifts.id, input.shift_id));

  if (!shift) {
    throw new Error('Shift not found.');
  }

  if (shift.status !== 'open') {
    throw new Error('Shift is not open.');
  }

  const [closedShift] = await db.update(schema.shifts).set({
    closing_balance: input.closing_balance,
    close_time: new Date(), // Drizzle handles Date → integer conversion
    status: 'closed',
    notes: input.notes,
  } as any).where(eq(schema.shifts.id, input.shift_id)).returning();

  return closedShift;
}

/**
 * Gets a summary of a shift, including sales and expenses.
 * Requirement 16.1: Implement getShiftSummary() method
 */
export async function getShiftSummary(_env: Env, shiftId: string) {
  const db = getDatabase();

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
export async function lockShift(_env: Env, shiftId: string) {
  const db = getDatabase();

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

/**
 * List shifts with filters
 */
export async function listShifts(_env: Env, filters: ShiftFilters = {}) {
  const db = getDatabase();
  const conditions = [] as any[];

  if (filters.branch_id) {
    conditions.push(eq(schema.shifts.branch_id, filters.branch_id));
  }
  if (filters.status) {
    conditions.push(eq(schema.shifts.status, filters.status));
  }
  if (filters.date_from) {
    conditions.push(gte(schema.shifts.open_time, filters.date_from));
  }
  if (filters.date_to) {
    conditions.push(lte(schema.shifts.open_time, filters.date_to));
  }

  const limit = Math.max(1, Math.min(filters.limit ?? 50, 100));
  const page = Math.max(1, filters.page ?? 1);
  const offset = (page - 1) * limit;

  const countResult = await db
    .select({ count: sql<number>`count(*)` })
    .from(schema.shifts)
    .where(conditions.length ? and(...conditions) : undefined)
    .get();

  const total = countResult?.count ?? 0;

  const aggregations = await db
    .select({
      total_shifts: sql<number>`count(*)`,
      active_shifts: sql<number>`sum(case when ${schema.shifts.status} = 'open' then 1 else 0 end)`,
      total_variance: sql<number>`sum(coalesce(${schema.shifts.closing_balance}, 0) - coalesce(${schema.shifts.opening_balance}, 0))`,
      high_variance_shifts: sql<number>`sum(case when abs(coalesce(${schema.shifts.closing_balance}, 0) - coalesce(${schema.shifts.opening_balance}, 0)) > 100 then 1 else 0 end)`,
    })
    .from(schema.shifts)
    .where(conditions.length ? and(...conditions) : undefined)
    .get();

  const data = await db
    .select({
      id: schema.shifts.id,
      branch_id: schema.shifts.branch_id,
      user_id: schema.shifts.user_id,
      open_time: schema.shifts.open_time,
      close_time: schema.shifts.close_time,
      status: schema.shifts.status,
      opening_balance: schema.shifts.opening_balance,
      closing_balance: schema.shifts.closing_balance,
      operational_date: schema.shifts.operational_date,
      notes: schema.shifts.notes,
      created_at: schema.shifts.created_at,
      updated_at: schema.shifts.updated_at,
      branch_name: sql<string>`(select name from branches where branches.id = ${schema.shifts.branch_id})`,
      opened_by_name: sql<string>`(select full_name from users where users.id = ${schema.shifts.user_id})`,
      total_sales: sql<number>`(select coalesce(sum(total_amount), 0) from sales where sales.shift_id = ${schema.shifts.id})`,
      total_expenses: sql<number>`(select coalesce(sum(amount), 0) from shift_expenses where shift_expenses.shift_id = ${schema.shifts.id})`,
    })
    .from(schema.shifts)
    .where(conditions.length ? and(...conditions) : undefined)
    .orderBy(desc(schema.shifts.open_time))
    .limit(limit)
    .offset(offset)
    .all();

  return {
    data,
    meta: {
      page,
      limit,
      total,
      pages: Math.ceil(total / limit),
      filters: {
        branch_id: filters.branch_id,
        status: filters.status,
        date_from: filters.date_from,
        date_to: filters.date_to,
      },
    },
    aggregations: {
      total_shifts: Number(aggregations?.total_shifts ?? 0),
      active_shifts: Number(aggregations?.active_shifts ?? 0),
      total_variance: Number(aggregations?.total_variance ?? 0),
      high_variance_shifts: Number(aggregations?.high_variance_shifts ?? 0),
    },
  };
}

/**
 * Get shift by ID
 */
export async function getShiftById(_env: Env, shiftId: string) {
  const db = getDatabase();
  const shift = await db
    .select({
      id: schema.shifts.id,
      branch_id: schema.shifts.branch_id,
      user_id: schema.shifts.user_id,
      open_time: schema.shifts.open_time,
      close_time: schema.shifts.close_time,
      status: schema.shifts.status,
      opening_balance: schema.shifts.opening_balance,
      closing_balance: schema.shifts.closing_balance,
      notes: schema.shifts.notes,
      created_at: schema.shifts.created_at,
      updated_at: schema.shifts.updated_at,
      branch_name: sql<string>`(select name from branches where branches.id = ${schema.shifts.branch_id})`,
      opened_by_name: sql<string>`(select full_name from users where users.id = ${schema.shifts.user_id})`,
    })
    .from(schema.shifts)
    .where(eq(schema.shifts.id, shiftId))
    .get();

  return shift || null;
}

/**
 * Get active shift for a branch
 */
export async function getActiveShift(_env: Env, branchId: string) {
  const db = getDatabase();
  const shift = await db
    .select()
    .from(schema.shifts)
    .where(and(eq(schema.shifts.branch_id, branchId), eq(schema.shifts.status, 'open')))
    .limit(1)
    .get();

  return shift || null;
}
