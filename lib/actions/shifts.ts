'use server'

import { db } from '@/lib/db'
import { cashShifts, shiftExpenses, sales, users, notifications, branches } from '@/db/schema'
import { eq, and, desc, sql } from 'drizzle-orm'
import { z } from 'zod'
import { cashShiftSchema, requiredStringSchema, nonNegativeNumberSchema } from '@/lib/validation/schemas'

// ============================================================================
// VALIDATION SCHEMAS
// ============================================================================

const shiftExpenseSchema = z.object({
  amount: z.number().positive('Amount must be positive'),
  category: requiredStringSchema,
  notes: requiredStringSchema,
})

const openShiftSchema = cashShiftSchema.pick({
  shift_date: true,
  branch_id: true,
  opening_balance: true,
  notes: true,
})

const closeShiftSchema = z.object({
  closing_balance: nonNegativeNumberSchema,
  notes: z.string().optional(),
})

// ============================================================================
// HELPER FUNCTIONS
// ============================================================================

/**
 * Calculate shift expected closing balance
 * Expected = opening + total_cash_sales - total_expenses
 * Requirements: 8.7
 */
function calculateExpectedClosing(
  openingBalance: number,
  totalCashSales: number,
  totalExpenses: number
): number {
  return openingBalance + totalCashSales - totalExpenses
}

/**
 * Calculate shift variance
 * Variance = actual_closing - expected_closing
 * Requirements: 8.8
 */
function calculateVariance(closingBalance: number, expectedClosing: number): number {
  return closingBalance - expectedClosing
}

// ============================================================================
// CRUD OPERATIONS
// ============================================================================

/**
 * Open a new cash shift
 * Requirements: 8.1, 8.2, 8.4, 8.5
 */
export async function openShift(input: z.infer<typeof openShiftSchema> & { cashier_id: string }) {
  try {
    // Validate input
    const validatedInput = openShiftSchema.parse(input)
    
    // Check if cashier already has an open shift
    const existingShift = await db
      .select()
      .from(cashShifts)
      .where(
        and(
          eq(cashShifts.cashier_id, input.cashier_id),
          eq(cashShifts.status, 'open')
        )
      )
      .limit(1)
    
    if (existingShift.length > 0) {
      return {
        success: false,
        error: 'Cashier already has an open shift. Please close the existing shift first.',
      }
    }
    
    // Create new shift
    const [newShift] = await db
      .insert(cashShifts)
      .values({
        shift_date: validatedInput.shift_date,
        branch_id: validatedInput.branch_id,
        cashier_id: input.cashier_id,
        opening_balance: validatedInput.opening_balance,
        status: 'open',
        notes: validatedInput.notes || null,
      })
      .returning()
    
    return {
      success: true,
      data: newShift,
    }
  } catch (error) {
    if (error instanceof z.ZodError) {
      return {
        success: false,
        error: error.errors[0].message,
      }
    }
    
    console.error('Error opening shift:', error)
    return {
      success: false,
      error: 'Failed to open shift',
    }
  }
}

/**
 * Close a cash shift with reconciliation
 * Requirements: 8.6, 8.7, 8.8, 8.9, 8.10, 8.12
 */
export async function closeShift(shiftId: string, input: z.infer<typeof closeShiftSchema>) {
  try {
    // Validate input
    const validatedInput = closeShiftSchema.parse(input)
    
    // Get shift
    const [shift] = await db
      .select()
      .from(cashShifts)
      .where(eq(cashShifts.id, shiftId))
      .limit(1)
    
    if (!shift) {
      return {
        success: false,
        error: 'Shift not found',
      }
    }
    
    if (shift.status !== 'open') {
      return {
        success: false,
        error: 'Shift is not open',
      }
    }
    
    // Calculate total cash sales for this shift
    const cashSalesResult = await db
      .select({
        total: sql<number>`SUM(${sales.cash_amount})`,
      })
      .from(sales)
      .where(eq(sales.shift_id, shiftId))
    
    const totalCashSales = cashSalesResult[0]?.total || 0
    
    // Calculate total expenses for this shift
    const expensesResult = await db
      .select({
        total: sql<number>`SUM(${shiftExpenses.amount})`,
      })
      .from(shiftExpenses)
      .where(eq(shiftExpenses.shift_id, shiftId))
    
    const totalExpenses = expensesResult[0]?.total || 0
    
    // Calculate total sales (all payment methods)
    const totalSalesResult = await db
      .select({
        total: sql<number>`SUM(${sales.total_amount})`,
      })
      .from(sales)
      .where(eq(sales.shift_id, shiftId))
    
    const totalSales = totalSalesResult[0]?.total || 0
    
    // Calculate expected closing and variance
    const expectedClosing = calculateExpectedClosing(
      shift.opening_balance,
      totalCashSales,
      totalExpenses
    )
    
    const variance = calculateVariance(validatedInput.closing_balance, expectedClosing)
    
    // Check if notes are required for high variance
    if (Math.abs(variance) > 10 && !validatedInput.notes) {
      return {
        success: false,
        error: 'Notes are required when variance exceeds 10',
      }
    }
    
    // Update shift
    const [updatedShift] = await db
      .update(cashShifts)
      .set({
        closing_balance: validatedInput.closing_balance,
        expected_closing: expectedClosing,
        variance,
        total_sales: totalSales,
        total_expenses: totalExpenses,
        status: 'closed',
        notes: validatedInput.notes || shift.notes,
        closed_at: new Date(),
      })
      .where(eq(cashShifts.id, shiftId))
      .returning()
    
    // Create shift variance notification if variance is significant (Requirement 11.5)
    if (Math.abs(variance) > 10) {
      // Find branch managers to notify
      const managers = await db
        .select()
        .from(users)
        .where(
          and(
            eq(users.branch_id, shift.branch_id),
            eq(users.role, 'Manager')
          )
        )
      
      // Get branch name for notification
      const [branch] = await db
        .select()
        .from(branches)
        .where(eq(branches.id, shift.branch_id))
        .limit(1)
      
      const branchName = branch?.name || 'Unknown Branch'
      
      for (const manager of managers) {
        await db.insert(notifications).values({
          user_id: manager.id,
          notification_type: 'shift_variance',
          title: 'Shift Variance Alert',
          message: `Cash shift closed with variance of ${variance.toFixed(2)} at ${branchName}. Expected: ${expectedClosing.toFixed(2)}, Actual: ${validatedInput.closing_balance.toFixed(2)}`,
          related_entity_type: 'shift',
          related_entity_id: shiftId,
        })
      }
    }
    
    return {
      success: true,
      data: updatedShift,
    }
  } catch (error) {
    if (error instanceof z.ZodError) {
      return {
        success: false,
        error: error.errors[0].message,
      }
    }
    
    console.error('Error closing shift:', error)
    return {
      success: false,
      error: 'Failed to close shift',
    }
  }
}

/**
 * Get shift by ID
 * Requirements: 8.1
 */
export async function getShiftById(id: string) {
  try {
    const [shift] = await db
      .select()
      .from(cashShifts)
      .where(eq(cashShifts.id, id))
      .limit(1)
    
    if (!shift) {
      return {
        success: false,
        error: 'Shift not found',
      }
    }
    
    // Get expenses for this shift
    const expenses = await db
      .select()
      .from(shiftExpenses)
      .where(eq(shiftExpenses.shift_id, id))
    
    return {
      success: true,
      data: {
        ...shift,
        expenses,
      },
    }
  } catch (error) {
    console.error('Error fetching shift:', error)
    return {
      success: false,
      error: 'Failed to fetch shift',
    }
  }
}

/**
 * Get all shifts with optional filters
 * Requirements: 8.1
 */
export async function getShifts(filters?: {
  branch_id?: string
  cashier_id?: string
  status?: 'open' | 'closed' | 'reconciled'
}) {
  try {
    let query = db.select().from(cashShifts)
    
    const conditions = []
    
    if (filters?.branch_id) {
      conditions.push(eq(cashShifts.branch_id, filters.branch_id))
    }
    
    if (filters?.cashier_id) {
      conditions.push(eq(cashShifts.cashier_id, filters.cashier_id))
    }
    
    if (filters?.status) {
      conditions.push(eq(cashShifts.status, filters.status))
    }
    
    if (conditions.length > 0) {
      query = query.where(and(...conditions)) as any
    }
    
    const result = await query.orderBy(desc(cashShifts.shift_date))
    
    return {
      success: true,
      data: result,
    }
  } catch (error) {
    console.error('Error fetching shifts:', error)
    return {
      success: false,
      error: 'Failed to fetch shifts',
    }
  }
}

/**
 * Get active shift for a cashier
 * Requirements: 7.8, 8.5
 */
export async function getActiveShift(cashierId: string) {
  try {
    const [shift] = await db
      .select()
      .from(cashShifts)
      .where(
        and(
          eq(cashShifts.cashier_id, cashierId),
          eq(cashShifts.status, 'open')
        )
      )
      .limit(1)
    
    if (!shift) {
      return {
        success: false,
        error: 'No active shift found',
      }
    }
    
    return {
      success: true,
      data: shift,
    }
  } catch (error) {
    console.error('Error fetching active shift:', error)
    return {
      success: false,
      error: 'Failed to fetch active shift',
    }
  }
}

/**
 * Add expense to a shift
 * Requirements: 8.11
 */
export async function addShiftExpense(
  shiftId: string,
  input: z.infer<typeof shiftExpenseSchema>
) {
  try {
    // Validate input
    const validatedInput = shiftExpenseSchema.parse(input)
    
    // Check if shift exists and is open
    const [shift] = await db
      .select()
      .from(cashShifts)
      .where(eq(cashShifts.id, shiftId))
      .limit(1)
    
    if (!shift) {
      return {
        success: false,
        error: 'Shift not found',
      }
    }
    
    if (shift.status !== 'open') {
      return {
        success: false,
        error: 'Cannot add expense to a closed shift',
      }
    }
    
    // Create expense
    const [newExpense] = await db
      .insert(shiftExpenses)
      .values({
        shift_id: shiftId,
        amount: validatedInput.amount,
        category: validatedInput.category,
        notes: validatedInput.notes,
      })
      .returning()
    
    return {
      success: true,
      data: newExpense,
    }
  } catch (error) {
    if (error instanceof z.ZodError) {
      return {
        success: false,
        error: error.errors[0].message,
      }
    }
    
    console.error('Error adding shift expense:', error)
    return {
      success: false,
      error: 'Failed to add expense',
    }
  }
}

/**
 * Get expenses for a shift
 * Requirements: 8.11
 */
export async function getShiftExpenses(shiftId: string) {
  try {
    const expenses = await db
      .select()
      .from(shiftExpenses)
      .where(eq(shiftExpenses.shift_id, shiftId))
    
    return {
      success: true,
      data: expenses,
    }
  } catch (error) {
    console.error('Error fetching shift expenses:', error)
    return {
      success: false,
      error: 'Failed to fetch expenses',
    }
  }
}

/**
 * Delete a shift expense
 * Requirements: 8.11
 */
export async function deleteShiftExpense(expenseId: string) {
  try {
    // Get expense to check shift status
    const [expense] = await db
      .select()
      .from(shiftExpenses)
      .where(eq(shiftExpenses.id, expenseId))
      .limit(1)
    
    if (!expense) {
      return {
        success: false,
        error: 'Expense not found',
      }
    }
    
    // Check if shift is still open
    const [shift] = await db
      .select()
      .from(cashShifts)
      .where(eq(cashShifts.id, expense.shift_id))
      .limit(1)
    
    if (shift && shift.status !== 'open') {
      return {
        success: false,
        error: 'Cannot delete expense from a closed shift',
      }
    }
    
    // Delete expense
    await db.delete(shiftExpenses).where(eq(shiftExpenses.id, expenseId))
    
    return {
      success: true,
      message: 'Expense deleted successfully',
    }
  } catch (error) {
    console.error('Error deleting shift expense:', error)
    return {
      success: false,
      error: 'Failed to delete expense',
    }
  }
}
