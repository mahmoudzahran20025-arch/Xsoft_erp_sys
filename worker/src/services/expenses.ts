/**
 * Expense Management Service
 * 
 * Handles business logic for creating, retrieving, updating, and deleting expenses.
 * Requirements: 17.1
 */

import { Env } from '../types/env';
import { getDatabase, schema } from '../db';
import { eq } from 'drizzle-orm';

export interface ExpenseInput {
  shift_id: string;
  amount: number;
  category: string;
  notes: string;
}

/**
 * Creates a new expense record.
 * Requirement 17.1: Implement create() method
 */
export async function create(_env: Env, input: ExpenseInput) {
  const db = getDatabase();
  const [newExpense] = await db.insert(schema.shiftExpenses).values(input).returning();
  return newExpense;
}

/**
 * Retrieves a list of expenses for a given shift.
 * Requirement 17.1: Implement list() method
 */
export async function list(_env: Env, shiftId: string) {
  const db = getDatabase();
  return db.select().from(schema.shiftExpenses).where(eq(schema.shiftExpenses.shift_id, shiftId));
}

/**
 * Updates an existing expense record.
 * Requirement 17.1: Implement update() method
 */
export async function update(_env: Env, id: string, input: Partial<ExpenseInput>) {
  const db = getDatabase();
  const [updatedExpense] = await db.update(schema.shiftExpenses).set(input).where(eq(schema.shiftExpenses.id, id)).returning();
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
  const result = await db.delete(schema.shiftExpenses).where(eq(schema.shiftExpenses.id, id)).run();
  if (!result.success) {
    throw new Error('Expense not found.');
  }
}
