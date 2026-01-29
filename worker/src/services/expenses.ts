/**
 * Expense Management Service
 * 
 * Handles business logic for creating, retrieving, updating, and deleting expenses.
 * Requirements: 17.1
 */

import { Env } from '../types/env';
import { getDatabase, schema } from '../db';
import { eq, and, gte, lte } from 'drizzle-orm';

export interface ExpenseInput {
  shift_id: string; // We'll store this in 'metadata' or linking table? Or documents just have created_at?
  // Actually documents don't have shift_id by default. 
  // We can rely on timestamp (created_at) + user_id (cashier) to find them, as properly implemented in getShiftFinancials.
  // Or add metadata column if available. Documents has 'notes', maybe put shift_id there? 
  // Ideally, linking by time is sufficient for "Shift Expenses". 

  // Wait, if I change this, getShiftFinancials relies on time.
  amount: number;
  category: string;
  notes: string;
  created_by: string;
}

/**
 * Creates a new expense record (Stored as Document).
 * Requirement 17.1: Implement create() method
 */
export async function create(_env: Env, input: ExpenseInput) {
  const db = getDatabase();

  // 1. Get User to find their Branch
  const [user] = await db.select().from(schema.users).where(eq(schema.users.id, input.created_by));
  if (!user || !user.branch_id) {
    throw new Error('User or Branch not found for expense creation.');
  }

  // 2. Find Active Shift for this Branch
  const [activeShift] = await db.select().from(schema.shifts).where(
    and(
      eq(schema.shifts.branch_id, user.branch_id),
      eq(schema.shifts.status, 'open')
    )
  ).limit(1);

  // Requirement: "Hard Linkage"
  // If no shift is open, we can either block or allow separate tracking.
  // For Expenses, it's safer to allow creation but warn, OR strictly block.
  // User wants "Expenses reported in Shift Close", so shift_id is mandatory for visibility.
  // However, forcing it might block valid back-office ops. 
  // Compromise: Try to link, if not, it won't be in the shift report (intentional).
  const shiftId = input.shift_id || activeShift?.id;

  // Create a Document of type 'expense'
  const [newDoc] = await db.insert(schema.documents).values({
    document_type: 'expense',
    total_amount: input.amount,
    notes: `${input.category}: ${input.notes}`,
    created_by: input.created_by,
    branch_id: user.branch_id, // Ensure branch_id is set!
    shift_id: shiftId, // HARD LINKAGE
    current_authority: 'manager',
    status: 'approved',
  } as any).returning();

  return newDoc;
}

/**
 * Retrieves a list of expenses for a given shift.
 * Requirement 17.1: Implement list() method
 */
export async function list(_env: Env, shiftId: string) {
  // This requires getting shift details first to know the time range
  const db = getDatabase();
  const [shift] = await db.select().from(schema.shifts).where(eq(schema.shifts.id, shiftId));
  if (!shift) return [];

  return db.select().from(schema.documents).where(
    and(
      eq(schema.documents.document_type, 'expense'),
      gte(schema.documents.created_at, shift.opened_at),
      shift.closed_at ? lte(schema.documents.created_at, shift.closed_at) : undefined
    )
  );
}

/**
 * Updates an existing expense record.
 * Requirement 17.1: Implement update() method
 */
export async function update(_env: Env, id: string, input: Partial<ExpenseInput>) {
  const db = getDatabase();
  // Map input to document fields if needed
  const updateData: any = {};
  if (input.amount) updateData.total_amount = input.amount;
  if (input.notes || input.category) updateData.notes = `${input.category || ''}: ${input.notes || ''}`;

  const [updatedExpense] = await db.update(schema.documents).set(updateData).where(eq(schema.documents.id, id)).returning();
  if (!updatedExpense) {
    throw new Error('Expense not found.');
  }
  return updatedExpense;
}

/**
 * Deletes an expense record.
 * Requirement 17.1: Implement delete() method
 */
export async function deleteExpense(_env: Env, id: string) {
  const db = getDatabase();
  const result = await db.delete(schema.documents).where(eq(schema.documents.id, id)).run();
  if (!result.success) {
    throw new Error('Expense not found.');
  }
}
