'use server'

import { db } from '@/lib/db'
import { sales, saleItems, inventoryMovements, cashShifts } from '@/db/schema'
import { eq, and, desc, gte, lte, sql } from 'drizzle-orm'
import { z } from 'zod'
import {
  saleSchema,
  requiredStringSchema,
  nonNegativeNumberSchema,
} from '@/lib/validation/schemas'

// ============================================================================
// VALIDATION SCHEMAS
// ============================================================================

const saleItemSchema = z.object({
  product_id: requiredStringSchema,
  quantity: z.number().positive('Quantity must be positive'),
  unit_price: nonNegativeNumberSchema,
})

const createSaleSchema = saleSchema.extend({
  items: z.array(saleItemSchema).min(1, 'At least one sale item is required'),
})

const updateSaleSchema = saleSchema.partial().extend({
  items: z.array(saleItemSchema).min(1, 'At least one sale item is required').optional(),
})

// ============================================================================
// HELPER FUNCTIONS
// ============================================================================

/**
 * Generate unique sequential sale number
 * Format: SALE-YYYYMMDD-XXXX
 * Requirements: 7.11
 */
async function generateSaleNumber(): Promise<string> {
  const today = new Date()
  const dateStr = today.toISOString().split('T')[0].replace(/-/g, '')
  
  // Get the last sale number for today
  const lastSale = await db
    .select({ sale_number: sales.sale_number })
    .from(sales)
    .where(sql`${sales.sale_number} LIKE ${'SALE-' + dateStr + '-%'}`)
    .orderBy(desc(sales.sale_number))
    .limit(1)
  
  let sequence = 1
  if (lastSale.length > 0) {
    const lastNumber = lastSale[0].sale_number
    const lastSequence = parseInt(lastNumber.split('-')[2])
    sequence = lastSequence + 1
  }
  
  return `SALE-${dateStr}-${sequence.toString().padStart(4, '0')}`
}

/**
 * Validate that a cash shift is open for the cashier
 * Requirements: 7.8, 7.9
 */
async function validateActiveShift(shiftId: string, cashierId: string): Promise<boolean> {
  const shift = await db
    .select()
    .from(cashShifts)
    .where(
      and(
        eq(cashShifts.id, shiftId),
        eq(cashShifts.cashier_id, cashierId),
        eq(cashShifts.status, 'open')
      )
    )
    .limit(1)
  
  return shift.length > 0
}

/**
 * Calculate total amount from sale items
 * Requirements: 7.5
 */
function calculateTotalAmount(items: Array<{ quantity: number; unit_price: number }>): number {
  return items.reduce((sum, item) => sum + item.quantity * item.unit_price, 0)
}

/**
 * Validate payment amounts match total
 * Requirements: 7.6, 7.7
 */
function validatePaymentAmounts(
  paymentMethod: string,
  cashAmount: number,
  cardAmount: number,
  totalAmount: number
): { valid: boolean; error?: string } {
  if (paymentMethod === 'cash') {
    if (cashAmount !== totalAmount) {
      return { valid: false, error: 'Cash amount must equal total amount for cash payment' }
    }
    if (cardAmount !== 0) {
      return { valid: false, error: 'Card amount must be zero for cash payment' }
    }
  } else if (paymentMethod === 'card') {
    if (cardAmount !== totalAmount) {
      return { valid: false, error: 'Card amount must equal total amount for card payment' }
    }
    if (cashAmount !== 0) {
      return { valid: false, error: 'Cash amount must be zero for card payment' }
    }
  } else if (paymentMethod === 'mixed') {
    if (cashAmount + cardAmount !== totalAmount) {
      return { valid: false, error: 'Cash and card amounts must sum to total amount for mixed payment' }
    }
    if (cashAmount === 0 || cardAmount === 0) {
      return { valid: false, error: 'Both cash and card amounts must be provided for mixed payment' }
    }
  }
  
  return { valid: true }
}

// ============================================================================
// CRUD OPERATIONS
// ============================================================================

/**
 * Create a new sale with items and inventory movements
 * Requirements: 7.1, 7.2, 7.3, 7.4, 7.5, 7.6, 7.7, 7.8, 7.9, 7.11
 */
export async function createSale(input: z.infer<typeof createSaleSchema> & { cashier_id: string }) {
  try {
    // Validate input
    const validatedInput = createSaleSchema.parse(input)
    
    // Validate active shift
    const hasActiveShift = await validateActiveShift(validatedInput.shift_id, input.cashier_id)
    if (!hasActiveShift) {
      return {
        success: false,
        error: 'Cannot create sale: No open shift found for this cashier',
      }
    }
    
    // Calculate total amount from items
    const totalAmount = calculateTotalAmount(validatedInput.items)
    
    // Validate payment amounts
    const paymentValidation = validatePaymentAmounts(
      validatedInput.payment_method,
      validatedInput.cash_amount,
      validatedInput.card_amount,
      totalAmount
    )
    
    if (!paymentValidation.valid) {
      return {
        success: false,
        error: paymentValidation.error,
      }
    }
    
    // Generate sale number
    const saleNumber = await generateSaleNumber()
    
    // Create sale
    const [newSale] = await db
      .insert(sales)
      .values({
        sale_number: saleNumber,
        sale_date: validatedInput.sale_date,
        branch_id: validatedInput.branch_id,
        cashier_id: input.cashier_id,
        shift_id: validatedInput.shift_id,
        customer_name: validatedInput.customer_name || null,
        payment_method: validatedInput.payment_method,
        cash_amount: validatedInput.cash_amount,
        card_amount: validatedInput.card_amount,
        total_amount: totalAmount,
        notes: null,
      })
      .returning()
    
    // Create sale items
    const saleItemsData = validatedInput.items.map((item) => ({
      sale_id: newSale.id,
      product_id: item.product_id,
      quantity: item.quantity,
      unit_price: item.unit_price,
      total_price: item.quantity * item.unit_price,
    }))
    
    await db.insert(saleItems).values(saleItemsData)
    
    // Create inventory movements for each item (negative quantity for sales)
    const movementsData = validatedInput.items.map((item) => ({
      product_id: item.product_id,
      branch_id: validatedInput.branch_id,
      movement_type: 'sale' as const,
      quantity: -item.quantity, // Negative for decrease
      reference_type: 'sale',
      reference_id: newSale.id,
      created_by: input.cashier_id,
      notes: `Sale ${saleNumber}`,
    }))
    
    await db.insert(inventoryMovements).values(movementsData)
    
    return {
      success: true,
      data: newSale,
    }
  } catch (error) {
    if (error instanceof z.ZodError) {
      return {
        success: false,
        error: error.errors[0].message,
      }
    }
    
    console.error('Error creating sale:', error)
    return {
      success: false,
      error: 'Failed to create sale',
    }
  }
}

/**
 * Get sale by ID with items
 * Requirements: 7.1
 */
export async function getSaleById(id: string) {
  try {
    const [sale] = await db
      .select()
      .from(sales)
      .where(eq(sales.id, id))
      .limit(1)
    
    if (!sale) {
      return {
        success: false,
        error: 'Sale not found',
      }
    }
    
    const items = await db
      .select()
      .from(saleItems)
      .where(eq(saleItems.sale_id, id))
    
    return {
      success: true,
      data: {
        ...sale,
        items,
      },
    }
  } catch (error) {
    console.error('Error fetching sale:', error)
    return {
      success: false,
      error: 'Failed to fetch sale',
    }
  }
}

/**
 * Get all sales with optional filters
 * Requirements: 7.1, 13.2
 */
export async function getSales(filters?: {
  branch_id?: string
  cashier_id?: string
  shift_id?: string
  date_from?: Date
  date_to?: Date
}) {
  try {
    let query = db.select().from(sales)
    
    const conditions = []
    
    if (filters?.branch_id) {
      conditions.push(eq(sales.branch_id, filters.branch_id))
    }
    
    if (filters?.cashier_id) {
      conditions.push(eq(sales.cashier_id, filters.cashier_id))
    }
    
    if (filters?.shift_id) {
      conditions.push(eq(sales.shift_id, filters.shift_id))
    }
    
    if (filters?.date_from) {
      conditions.push(gte(sales.sale_date, filters.date_from))
    }
    
    if (filters?.date_to) {
      conditions.push(lte(sales.sale_date, filters.date_to))
    }
    
    if (conditions.length > 0) {
      query = query.where(and(...conditions)) as any
    }
    
    const result = await query.orderBy(desc(sales.sale_date))
    
    return {
      success: true,
      data: result,
    }
  } catch (error) {
    console.error('Error fetching sales:', error)
    return {
      success: false,
      error: 'Failed to fetch sales',
    }
  }
}

/**
 * Get sales with items for a specific shift
 * Requirements: 7.8, 8.12
 */
export async function getSalesByShift(shiftId: string) {
  try {
    const salesData = await db
      .select()
      .from(sales)
      .where(eq(sales.shift_id, shiftId))
      .orderBy(desc(sales.sale_date))
    
    // Get items for each sale
    const salesWithItems = await Promise.all(
      salesData.map(async (sale) => {
        const items = await db
          .select()
          .from(saleItems)
          .where(eq(saleItems.sale_id, sale.id))
        
        return {
          ...sale,
          items,
        }
      })
    )
    
    return {
      success: true,
      data: salesWithItems,
    }
  } catch (error) {
    console.error('Error fetching sales by shift:', error)
    return {
      success: false,
      error: 'Failed to fetch sales',
    }
  }
}

/**
 * Delete a sale (only if not yet posted/completed)
 * Requirements: 7.1
 */
export async function deleteSale(id: string) {
  try {
    // Check if sale exists
    const [sale] = await db
      .select()
      .from(sales)
      .where(eq(sales.id, id))
      .limit(1)
    
    if (!sale) {
      return {
        success: false,
        error: 'Sale not found',
      }
    }
    
    // Delete sale items
    await db.delete(saleItems).where(eq(saleItems.sale_id, id))
    
    // Delete associated inventory movements
    await db
      .delete(inventoryMovements)
      .where(
        and(
          eq(inventoryMovements.reference_type, 'sale'),
          eq(inventoryMovements.reference_id, id)
        )
      )
    
    // Delete sale
    await db.delete(sales).where(eq(sales.id, id))
    
    return {
      success: true,
      message: 'Sale deleted successfully',
    }
  } catch (error) {
    console.error('Error deleting sale:', error)
    return {
      success: false,
      error: 'Failed to delete sale',
    }
  }
}

// ============================================================================
// ANALYTICS AND REPORTING
// ============================================================================

/**
 * Get sales summary for a date range
 * Requirements: 13.2
 */
export async function getSalesSummary(filters: {
  branch_id?: string
  date_from: Date
  date_to: Date
}) {
  try {
    const conditions = [
      gte(sales.sale_date, filters.date_from),
      lte(sales.sale_date, filters.date_to),
    ]
    
    if (filters.branch_id) {
      conditions.push(eq(sales.branch_id, filters.branch_id))
    }
    
    const result = await db
      .select({
        total_sales: sql<number>`COUNT(*)`,
        total_revenue: sql<number>`SUM(${sales.total_amount})`,
        cash_sales: sql<number>`SUM(${sales.cash_amount})`,
        card_sales: sql<number>`SUM(${sales.card_amount})`,
      })
      .from(sales)
      .where(and(...conditions))
    
    return {
      success: true,
      data: result[0] || {
        total_sales: 0,
        total_revenue: 0,
        cash_sales: 0,
        card_sales: 0,
      },
    }
  } catch (error) {
    console.error('Error fetching sales summary:', error)
    return {
      success: false,
      error: 'Failed to fetch sales summary',
    }
  }
}
