/**
 * Inventory Service
 * 
 * Business logic for inventory operations
 */

import { eq, and, sum, desc } from 'drizzle-orm';
import { getDatabase, schema } from '../db';
import { Env } from '../types/env';
import type { InventoryMovement, NewInventoryMovement } from '../db/schema';

/**
 * Inventory item with current balance
 */
export interface InventoryItem {
  id: string;
  code: string;
  name: string;
  unit: string;
  cost_price: number;
  selling_price: number;
  reorder_point: number | null;
  category_id: string | null;
  current_balance: number;
  last_movement_at: Date | null;
  is_low_stock: boolean;
}

/**
 * Movement history item with related data
 */
export interface MovementHistoryItem {
  id: string;
  product_id: string;
  branch_id: string;
  movement_type: string;
  quantity: number;
  reference_type: string | null;
  reference_id: string | null;
  notes: string | null;
  created_at: Date;
  created_by: string;
  user_name: string | null;
  branch_name: string | null;
  product_name: string | null;
}

/**
 * Stock adjustment input
 */
export interface StockAdjustmentInput {
  product_id: string;
  branch_id: string;
  quantity: number;
  created_by: string;
  notes?: string;
}

/**
 * List inventory items for a branch
 */
export async function list(env: Env, branchId: string): Promise<InventoryItem[]> {
  const db = getDatabase(env);
  
  // Get all active products
  const allProducts = await db
    .select({
      id: schema.products.id,
      code: schema.products.code,
      name: schema.products.name,
      unit: schema.products.unit,
      cost_price: schema.products.cost_price,
      selling_price: schema.products.selling_price,
      reorder_point: schema.products.reorder_point,
      category_id: schema.products.category_id,
    })
    .from(schema.products)
    .where(eq(schema.products.active, true))
    .all();
  
  // Get movements for this branch
  const movements = await db
    .select({
      product_id: schema.inventoryMovements.product_id,
      total: sum(schema.inventoryMovements.quantity),
      last_movement: schema.inventoryMovements.created_at,
    })
    .from(schema.inventoryMovements)
    .where(eq(schema.inventoryMovements.branch_id, branchId))
    .groupBy(schema.inventoryMovements.product_id)
    .all();
  
  // Create a map of product balances
  const balanceMap = new Map(
    movements.map((m) => [m.product_id, {
      balance: Number(m.total ?? 0),
      last_movement: m.last_movement,
    }])
  );
  
  // Combine products with their balances
  const inventory: InventoryItem[] = allProducts.map((product) => {
    const balanceInfo = balanceMap.get(product.id) || {
      balance: 0,
      last_movement: null,
    };
    
    return {
      ...product,
      current_balance: balanceInfo.balance,
      last_movement_at: balanceInfo.last_movement,
      is_low_stock: balanceInfo.balance < (product.reorder_point || 0),
    };
  });
  
  return inventory;
}

/**
 * Get inventory details for a specific product at a branch
 */
export async function get(env: Env, productId: string, branchId: string): Promise<InventoryItem | null> {
  const db = getDatabase(env);
  
  // Get product details
  const products = await db
    .select({
      id: schema.products.id,
      code: schema.products.code,
      name: schema.products.name,
      unit: schema.products.unit,
      cost_price: schema.products.cost_price,
      selling_price: schema.products.selling_price,
      reorder_point: schema.products.reorder_point,
      category_id: schema.products.category_id,
    })
    .from(schema.products)
    .where(and(
      eq(schema.products.id, productId),
      eq(schema.products.active, true)
    ))
    .limit(1)
    .all();
  
  if (products.length === 0) {
    return null;
  }
  
  const product = products[0];
  
  // Get current balance
  const result = await db
    .select({
      total: sum(schema.inventoryMovements.quantity),
    })
    .from(schema.inventoryMovements)
    .where(
      and(
        eq(schema.inventoryMovements.product_id, productId),
        eq(schema.inventoryMovements.branch_id, branchId)
      )
    )
    .get();
  
  const balance = Number(result?.total ?? 0);
  
  // Get last movement date
  const lastMovement = await db
    .select({
      created_at: schema.inventoryMovements.created_at,
    })
    .from(schema.inventoryMovements)
    .where(
      and(
        eq(schema.inventoryMovements.product_id, productId),
        eq(schema.inventoryMovements.branch_id, branchId)
      )
    )
    .orderBy(desc(schema.inventoryMovements.created_at))
    .limit(1)
    .get();
  
  return {
    ...product,
    current_balance: balance,
    last_movement_at: lastMovement?.created_at || null,
    is_low_stock: balance < (product.reorder_point || 0),
  };
}

/**
 * Adjust stock levels (create an adjustment movement)
 */
export async function adjust(env: Env, input: StockAdjustmentInput): Promise<InventoryMovement> {
  const db = getDatabase(env);
  
  // Validate quantity is not zero
  if (input.quantity === 0) {
    throw new Error('Quantity cannot be zero');
  }
  
  // Verify product exists
  const products = await db
    .select()
    .from(schema.products)
    .where(eq(schema.products.id, input.product_id))
    .limit(1)
    .all();
  
  if (products.length === 0) {
    throw new Error('Product not found');
  }
  
  // Verify branch exists
  const branches = await db
    .select()
    .from(schema.branches)
    .where(eq(schema.branches.id, input.branch_id))
    .limit(1)
    .all();
  
  if (branches.length === 0) {
    throw new Error('Branch not found');
  }
  
  // Verify user exists
  const users = await db
    .select()
    .from(schema.users)
    .where(eq(schema.users.id, input.created_by))
    .limit(1)
    .all();
  
  if (users.length === 0) {
    throw new Error('User not found');
  }
  
  // Create the adjustment movement
  const id = crypto.randomUUID();
  const newMovement: NewInventoryMovement = {
    id,
    product_id: input.product_id,
    branch_id: input.branch_id,
    movement_type: 'adjustment',
    quantity: input.quantity,
    reference_type: null,
    reference_id: null,
    created_by: input.created_by,
    notes: input.notes || null,
    created_at: new Date(),
  };
  
  await db.insert(schema.inventoryMovements).values(newMovement).run();
  
  // Return the created movement
  const created = await db
    .select()
    .from(schema.inventoryMovements)
    .where(eq(schema.inventoryMovements.id, id))
    .limit(1)
    .get();
  
  if (!created) {
    throw new Error('Failed to create inventory movement');
  }
  
  return created;
}

/**
 * Get movement history for a product
 */
export async function getMovements(
  env: Env,
  productId: string,
  branchId?: string,
  limit: number = 50
): Promise<MovementHistoryItem[]> {
  const db = getDatabase(env);
  
  // Build where conditions
  const conditions = [eq(schema.inventoryMovements.product_id, productId)];
  
  if (branchId) {
    conditions.push(eq(schema.inventoryMovements.branch_id, branchId));
  }
  
  // Get movements with related data
  const movements = await db
    .select({
      id: schema.inventoryMovements.id,
      product_id: schema.inventoryMovements.product_id,
      branch_id: schema.inventoryMovements.branch_id,
      movement_type: schema.inventoryMovements.movement_type,
      quantity: schema.inventoryMovements.quantity,
      reference_type: schema.inventoryMovements.reference_type,
      reference_id: schema.inventoryMovements.reference_id,
      notes: schema.inventoryMovements.notes,
      created_at: schema.inventoryMovements.created_at,
      created_by: schema.inventoryMovements.created_by,
      user_name: schema.users.full_name,
      branch_name: schema.branches.name,
      product_name: schema.products.name,
    })
    .from(schema.inventoryMovements)
    .leftJoin(schema.users, eq(schema.inventoryMovements.created_by, schema.users.id))
    .leftJoin(schema.branches, eq(schema.inventoryMovements.branch_id, schema.branches.id))
    .leftJoin(schema.products, eq(schema.inventoryMovements.product_id, schema.products.id))
    .where(and(...conditions))
    .orderBy(desc(schema.inventoryMovements.created_at))
    .limit(limit)
    .all();
  
  return movements;
}
