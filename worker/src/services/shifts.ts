/**
 * Shift Management Service
 * 
 * Handles business logic for opening, closing, and managing shifts.
 * Requirements: 16.1, 16.3, 16.4, 16.5
 */

import { Env } from '../types/env';
import { getDatabase, schema } from '../db';
import { and, eq, gte, lte, desc, sql, or } from 'drizzle-orm';

export interface OpenShiftInput {
  branch_id: string;
  cashier_id: string;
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

  const now = new Date();

  const [newShift] = await db.insert(schema.shifts).values({
    branch_id: input.branch_id,
    cashier_id: input.cashier_id,
    opening_balance: input.opening_balance,
    status: 'open',
    shift_date: now,
    opened_at: now,
  } as any).returning();

  return newShift;
}

export interface CloseShiftInput {
  shift_id: string;
  closing_balance: number; // Actual Cash in Drawer
  notes?: string;

  // Financial Breakdown
  visa_amount: number;
  credit_amount: number; // Apps/Credit
  waffarha_amount: number;

  // Expenses are auto-calculated but can be overridden/verified if needed
  // discrepancy_reason is required if there is a significant variance
  discrepancy_reason?: string;
}

export interface ShiftFilters {
  branch_id?: string;
  date_from?: Date;
  date_to?: Date;
  status?: 'open' | 'closed' | 'locked';
  page?: number;
  limit?: number;
}

export interface ShiftFinancials {
  total_sales: number;
  total_expenses: number;
  expected_cash: number;
  net_cash: number;
  documents: {
    expenses: any[];
    sales: any[];
    payouts?: any[];
  }
}

/**
 * Calculates preliminary financials for a shift before closing.
 */
export async function getShiftFinancials(_env: Env, shiftId: string): Promise<ShiftFinancials> {
  const db = getDatabase();
  const [shift] = await db.select().from(schema.shifts).where(eq(schema.shifts.id, shiftId));
  if (!shift) throw new Error('Shift not found');

  // 1. Get Expenses AND Cash Invoices (Money Out)
  const expenses = await db.select().from(schema.documents).where(
    and(
      or(
        eq(schema.documents.document_type, 'expense'),
        and(
          or(
            eq(schema.documents.document_type, 'invoice'),
            eq(schema.documents.document_type, 'return') // Cash Returns are Money Out
          ),
          eq(schema.documents.payment_method, 'cash')
        )
      ),
      // STRICT: Must be 'approved' or 'posted' or 'completed' ideally, but staying with shift_linkage for now.
      // Assuming created_at active shift linkage is strong enough for V1.
      eq(schema.documents.shift_id, shiftId)
    )
  );

  // 2. Get Sales (Money In)
  const sales = await db.select().from(schema.sales).where(eq(schema.sales.shift_id, shiftId));

  // 3. Get User Advances/Payouts (Money Out from Drawer)
  // These are transaction types 'advance' or 'loan' linked to this shift
  const payouts = await db.select().from(schema.userTransactions).where(
    and(
      eq(schema.userTransactions.shift_id, shiftId),
      or(
        eq(schema.userTransactions.transaction_type, 'advance'),
        eq(schema.userTransactions.transaction_type, 'loan')
      )
    )
  )

  const totalSales = sales.reduce((sum, sale) => sum + sale.total_amount, 0);
  const totalExpenses = expenses.reduce((sum, doc) => sum + doc.total_amount, 0);
  const totalPayouts = payouts.reduce((sum, tx) => sum + tx.amount, 0)

  // Expected Cash Calculation
  // Opening + Sales - Expenses - Payouts
  // *Note: Does not yet account for Visa/Credit sales split until Close Input is provided.
  // This is "Gross Cash Expected" assuming 100% Cash Sales.
  // The Frontend will subtract Non-Cash Sales to get final Net Cash.

  return {
    total_sales: totalSales,
    total_expenses: totalExpenses,
    expected_cash: shift.opening_balance + totalSales - totalExpenses - totalPayouts,
    net_cash: 0, // Placeholder
    documents: {
      expenses,
      sales,
      payouts: payouts as any // Type assertion for now or add to interface
    }
  };
}

/**
 * Closes an open shift with full financial reconciliation.
 */
export async function closeShift(_env: Env, input: CloseShiftInput) {
  const db = getDatabase();

  const [shift] = await db.select().from(schema.shifts).where(eq(schema.shifts.id, input.shift_id));

  if (!shift) throw new Error('Shift not found.');
  if (shift.status !== 'open') throw new Error('Shift is not open.');

  // 1. Re-calculate financials to ensure data integrity
  const financials = await getShiftFinancials(_env, input.shift_id);

  // 2. Apply Formula: Net Cash (Theoretical Cash in Drawer)
  // Net Cash = Opening + Sales - (Visa + Credit + Waffarha + Expenses)
  // Note: Opening Balance is already "Cash in Drawer" at start.
  const nonCashTotal = input.visa_amount + input.credit_amount + input.waffarha_amount;
  const netCash = (shift.opening_balance + financials.total_sales) - (nonCashTotal + financials.total_expenses);

  // 3. Calculate Variance
  const variance = input.closing_balance - netCash;

  // 4. Create Financial Summary Snapshot
  const summary = {
    cash_actual: input.closing_balance,
    cash_expected: netCash,
    visa: input.visa_amount,
    credit: input.credit_amount,
    waffarha: input.waffarha_amount,
    expenses_total: financials.total_expenses,
    sales_total: financials.total_sales,
    opening: shift.opening_balance
  };

  // 5. Update Shift
  const [closedShift] = await db.update(schema.shifts).set({
    closing_balance: input.closing_balance,
    expected_closing: netCash,
    variance: variance,
    total_sales: financials.total_sales,
    total_expenses: financials.total_expenses,
    financial_summary: JSON.stringify(summary),
    discrepancy_reason: input.discrepancy_reason,
    closed_at: new Date(),
    status: 'closed',
    notes: input.notes,
  } as any).where(eq(schema.shifts.id, input.shift_id)).returning();

  // 6. Handle Significant Variance -> Employee Ledger
  // Threshold: e.g., > 5 EGP or < -5 EGP
  if (Math.abs(variance) > 5) {
    await db.insert(schema.userTransactions).values({
      user_id: shift.cashier_id,
      transaction_type: variance < 0 ? 'shortage' : 'overage',
      amount: Math.abs(variance),
      shift_id: shift.id,
      created_by: shift.cashier_id, // Self-reported via close
      notes: `Shift Close Variance: ${input.discrepancy_reason || 'No reason provided'}`,
    });
  }

  return closedShift;
}

/**
 * Gets a summary of a shift, including sales and expenses. (Legacy/Enhanced)
 */
export async function getShiftSummary(_env: Env, shiftId: string) {
  const db = getDatabase();
  const [shift] = await db.select().from(schema.shifts).where(eq(schema.shifts.id, shiftId));
  if (!shift) throw new Error('Shift not found.');

  // Use the stored summary if closed, otherwise calculate live
  if (shift.status === 'closed' || shift.status === 'locked') {
    let summary = {};
    try {
      summary = shift.financial_summary ? JSON.parse(shift.financial_summary as string) : {};
    } catch (e) { }

    return { ...shift, ...summary, live: false };
  }

  const financials = await getShiftFinancials(_env, shiftId);
  return { ...shift, ...financials, live: true };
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
    conditions.push(gte(schema.shifts.opened_at, filters.date_from));
  }
  if (filters.date_to) {
    conditions.push(lte(schema.shifts.opened_at, filters.date_to));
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
      cashier_id: schema.shifts.cashier_id,
      opened_at: schema.shifts.opened_at,
      closed_at: schema.shifts.closed_at,
      status: schema.shifts.status,
      opening_balance: schema.shifts.opening_balance,
      closing_balance: schema.shifts.closing_balance,
      notes: schema.shifts.notes,
      branch_name: sql<string>`(select name from branches where branches.id = ${schema.shifts.branch_id})`,
      opened_by_name: sql<string>`(select full_name from users where users.id = ${schema.shifts.cashier_id})`,
      total_sales: sql<number>`(select coalesce(sum(total_amount), 0) from sales where sales.shift_id = ${schema.shifts.id})`,
      total_expenses: sql<number>`(
        select coalesce(sum(total_amount), 0) 
        from documents 
        where (
          documents.document_type = 'expense' 
          OR (documents.document_type = 'invoice' AND documents.payment_method = 'cash')
        )
        and documents.created_at >= ${schema.shifts.opened_at}
        and (documents.created_at <= ${schema.shifts.closed_at} or ${schema.shifts.closed_at} is null)
      )`,
    })
    .from(schema.shifts)
    .where(conditions.length ? and(...conditions) : undefined)
    .orderBy(desc(schema.shifts.opened_at))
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
      cashier_id: schema.shifts.cashier_id,
      opened_at: schema.shifts.opened_at,
      closed_at: schema.shifts.closed_at,
      status: schema.shifts.status,
      opening_balance: schema.shifts.opening_balance,
      closing_balance: schema.shifts.closing_balance,
      notes: schema.shifts.notes,
      branch_name: sql<string>`(select name from branches where branches.id = ${schema.shifts.branch_id})`,
      opened_by_name: sql<string>`(select full_name from users where users.id = ${schema.shifts.cashier_id})`,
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
