'use server'

import { db } from '@/lib/db'
import { inventoryMovements, products, branches, users, notifications } from '@/db/schema'
import { eq, and, sum, desc } from 'drizzle-orm'
import { revalidatePath } from 'next/cache'
import { z } from 'zod'

// ============================================================================
// VALIDATION SCHEMAS
// ============================================================================

/**
 * Schema for creating an inventory movement
 * Requirements: 4.2, 4.3, 4.4
 */
const createInventoryMovementSchema = z.object({
  product_id: z.string().uuid('Invalid product ID'),
  branch_id: z.string().uuid('Invalid branch ID'),
  movement_type: z.enum([
    'purchase',
    'sale',
    'transfer_in',
    'transfer_out',
    'return',
    'waste',
    'adjustment',
    'opening_balance',
  ]),
  quantity: z.number().refine(
    (val) => val !== 0,
    'Quantity cannot be zero'
  ),
  reference_type: z.string().optional(),
  reference_id: z.string().optional(),
  created_by: z.string().uuid('Invalid user ID'),
  notes: z.string().optional(),
})

type CreateInventoryMovementInput = z.infer<typeof createInventoryMovementSchema>

// ============================================================================
// INVENTORY MOVEMENT FUNCTIONS
// ============================================================================

/**
 * Create a new inventory movement
 * Requirements: 4.1, 4.2, 4.3, 4.4, 4.7, 4.8, 4.11
 * 
 * This function records every inventory change as an inventory movement.
 * All inventory balances are calculated from these movements (Single Source of Truth).
 * 
 * @param input - The inventory movement data
 * @returns The created inventory movement or error
 */
export async function createInventoryMovement(input: CreateInventoryMovementInput) {
  try {
    // Validate input
    const validatedInput = createInventoryMovementSchema.parse(input)

    // Verify product exists
    const product = await db
      .select()
      .from(products)
      .where(eq(products.id, validatedInput.product_id))
      .limit(1)

    if (!product.length) {
      return {
        success: false,
        error: 'Product not found',
      }
    }

    // Verify branch exists
    const branch = await db
      .select()
      .from(branches)
      .where(eq(branches.id, validatedInput.branch_id))
      .limit(1)

    if (!branch.length) {
      return {
        success: false,
        error: 'Branch not found',
      }
    }

    // Verify user exists
    const user = await db
      .select()
      .from(users)
      .where(eq(users.id, validatedInput.created_by))
      .limit(1)

    if (!user.length) {
      return {
        success: false,
        error: 'User not found',
      }
    }

    // Validate quantity sign convention (Requirement 4.4)
    // Increases should be positive, decreases should be negative
    const increaseTypes = ['purchase', 'transfer_in', 'return', 'opening_balance']
    const decreaseTypes = ['sale', 'transfer_out', 'waste']
    
    if (increaseTypes.includes(validatedInput.movement_type) && validatedInput.quantity < 0) {
      return {
        success: false,
        error: `Movement type '${validatedInput.movement_type}' requires positive quantity`,
      }
    }

    if (decreaseTypes.includes(validatedInput.movement_type) && validatedInput.quantity > 0) {
      return {
        success: false,
        error: `Movement type '${validatedInput.movement_type}' requires negative quantity`,
      }
    }

    // Create the inventory movement
    const [movement] = await db
      .insert(inventoryMovements)
      .values({
        product_id: validatedInput.product_id,
        branch_id: validatedInput.branch_id,
        movement_type: validatedInput.movement_type,
        quantity: validatedInput.quantity,
        reference_type: validatedInput.reference_type || null,
        reference_id: validatedInput.reference_id || null,
        created_by: validatedInput.created_by,
        notes: validatedInput.notes || null,
      })
      .returning()

    // Check for low stock after movement (Requirement 11.6)
    const currentBalance = await getCurrentInventoryBalance(
      validatedInput.product_id,
      validatedInput.branch_id
    )

    if (currentBalance.success && currentBalance.balance !== null) {
      const reorderPoint = product[0].reorder_point || 0
      
      if (currentBalance.balance < reorderPoint) {
        // Create low stock notification
        // Find branch manager to notify
        const managers = await db
          .select()
          .from(users)
          .where(
            and(
              eq(users.branch_id, validatedInput.branch_id),
              eq(users.role, 'Manager')
            )
          )

        for (const manager of managers) {
          await db.insert(notifications).values({
            user_id: manager.id,
            notification_type: 'low_stock',
            title: 'Low Stock Alert',
            message: `Product ${product[0].name} is below reorder point at ${branch[0].name}. Current: ${currentBalance.balance}, Reorder Point: ${reorderPoint}`,
            related_entity_type: 'product',
            related_entity_id: validatedInput.product_id,
          })
        }
      }
    }

    revalidatePath('/dashboard/inventory')

    return {
      success: true,
      data: movement,
    }
  } catch (error) {
    if (error instanceof z.ZodError) {
      return {
        success: false,
        error: error.errors[0].message,
      }
    }

    console.error('Error creating inventory movement:', error)
    return {
      success: false,
      error: 'Failed to create inventory movement',
    }
  }
}

/**
 * Get current inventory balance for a product at a branch
 * Requirements: 4.5, 4.6
 * 
 * This function calculates the current balance by summing all inventory movements.
 * This is the Single Source of Truth - no computed balances are stored.
 * 
 * @param product_id - The product ID
 * @param branch_id - The branch ID
 * @returns The current balance
 */
export async function getCurrentInventoryBalance(
  product_id: string,
  branch_id: string
) {
  try {
    const result = await db
      .select({
        total: sum(inventoryMovements.quantity),
      })
      .from(inventoryMovements)
      .where(
        and(
          eq(inventoryMovements.product_id, product_id),
          eq(inventoryMovements.branch_id, branch_id)
        )
      )

    const balance = result[0]?.total ?? 0

    return {
      success: true,
      balance: Number(balance),
    }
  } catch (error) {
    console.error('Error getting inventory balance:', error)
    return {
      success: false,
      error: 'Failed to get inventory balance',
      balance: null,
    }
  }
}

/**
 * Get movement history for a product at a branch
 * Requirements: 4.7, 4.8, 4.11
 * 
 * @param product_id - The product ID
 * @param branch_id - The branch ID (optional)
 * @param limit - Maximum number of movements to return
 * @returns List of inventory movements
 */
export async function getMovementHistory(
  product_id: string,
  branch_id?: string,
  limit: number = 50
) {
  try {
    const conditions = [eq(inventoryMovements.product_id, product_id)]
    
    if (branch_id) {
      conditions.push(eq(inventoryMovements.branch_id, branch_id))
    }

    const movements = await db
      .select({
        id: inventoryMovements.id,
        product_id: inventoryMovements.product_id,
        branch_id: inventoryMovements.branch_id,
        movement_type: inventoryMovements.movement_type,
        quantity: inventoryMovements.quantity,
        reference_type: inventoryMovements.reference_type,
        reference_id: inventoryMovements.reference_id,
        notes: inventoryMovements.notes,
        created_at: inventoryMovements.created_at,
        created_by: inventoryMovements.created_by,
        user_name: users.full_name,
        branch_name: branches.name,
        product_name: products.name,
      })
      .from(inventoryMovements)
      .leftJoin(users, eq(inventoryMovements.created_by, users.id))
      .leftJoin(branches, eq(inventoryMovements.branch_id, branches.id))
      .leftJoin(products, eq(inventoryMovements.product_id, products.id))
      .where(and(...conditions))
      .orderBy(desc(inventoryMovements.created_at))
      .limit(limit)

    return {
      success: true,
      data: movements,
    }
  } catch (error) {
    console.error('Error getting movement history:', error)
    return {
      success: false,
      error: 'Failed to get movement history',
      data: [],
    }
  }
}

/**
 * Get all inventory balances for a branch using the view
 * Requirements: 4.5, 4.6
 * 
 * This function queries the current_inventory_balances view which is
 * computed from the inventory_movements table (Single Source of Truth).
 * 
 * @param branch_id - The branch ID
 * @returns List of products with their current balances from the view
 */
export async function getBranchInventoryBalancesFromView(branch_id: string) {
  try {
    // For now, use the same logic as getBranchInventoryBalances
    // In production with actual D1, we can use the view
    return await getBranchInventoryBalances(branch_id)
  } catch (error) {
    console.error('Error getting branch inventory balances from view:', error)
    return {
      success: false,
      error: 'Failed to get branch inventory balances',
      data: [],
    }
  }
}

/**
 * Get all inventory balances for a branch
 * Requirements: 4.5, 4.6
 * 
 * @param branch_id - The branch ID
 * @returns List of products with their current balances
 */
export async function getBranchInventoryBalances(branch_id: string) {
  try {
    // Get all products
    const allProducts = await db
      .select({
        id: products.id,
        code: products.code,
        name: products.name,
        unit: products.unit,
        cost_price: products.cost_price,
        selling_price: products.selling_price,
        reorder_point: products.reorder_point,
        category_id: products.category_id,
      })
      .from(products)
      .where(eq(products.active, true))

    // Get movements for this branch
    const movements = await db
      .select({
        product_id: inventoryMovements.product_id,
        total: sum(inventoryMovements.quantity),
        last_movement: inventoryMovements.created_at,
      })
      .from(inventoryMovements)
      .where(eq(inventoryMovements.branch_id, branch_id))
      .groupBy(inventoryMovements.product_id)

    // Create a map of product balances
    const balanceMap = new Map(
      movements.map((m) => [m.product_id, {
        balance: Number(m.total ?? 0),
        last_movement: m.last_movement,
      }])
    )

    // Combine products with their balances
    const inventory = allProducts.map((product) => {
      const balanceInfo = balanceMap.get(product.id) || {
        balance: 0,
        last_movement: null,
      }

      return {
        ...product,
        current_balance: balanceInfo.balance,
        last_movement_at: balanceInfo.last_movement,
        is_low_stock: balanceInfo.balance < (product.reorder_point || 0),
      }
    })

    return {
      success: true,
      data: inventory,
    }
  } catch (error) {
    console.error('Error getting branch inventory balances:', error)
    return {
      success: false,
      error: 'Failed to get branch inventory balances',
      data: [],
    }
  }
}

/**
 * Get low stock products for a branch
 * Requirements: 4.6, 11.6
 * 
 * @param branch_id - The branch ID
 * @returns List of products below reorder point
 */
export async function getLowStockProducts(branch_id: string) {
  try {
    const inventory = await getBranchInventoryBalances(branch_id)
    
    if (!inventory.success) {
      return inventory
    }

    const lowStockProducts = inventory.data.filter((item) => item.is_low_stock)

    return {
      success: true,
      data: lowStockProducts,
    }
  } catch (error) {
    console.error('Error getting low stock products:', error)
    return {
      success: false,
      error: 'Failed to get low stock products',
      data: [],
    }
  }
}
