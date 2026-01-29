/**
 * Inventory Service
 * 
 * Business logic for inventory operations
 */

import { eq, and, desc, gte, lte, count } from 'drizzle-orm';
import { getDatabase, schema } from '../db';
import { Env } from '../types/env';
import type { InventoryMovement } from '../db/schema';
import { InventoryManager } from './inventory-manager';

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
 * Branch inventory balance summary
 */
export interface BranchInventoryBalance {
  product_id: string;
  product_name: string;
  unit: string;
  current_balance: number;
  reorder_point: number | null;
  is_low_stock: boolean;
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

export interface InventoryMovementInput {
  product_id: string;
  branch_id: string;
  movement_type: string;
  quantity: number;
  reference_type?: string | null;
  reference_id?: string | null;
  created_by: string;
  notes?: string | null;
}

export interface MovementFilters {
  product_id?: string;
  branch_id?: string;
  movement_type?: string;
  date_from?: Date;
  date_to?: Date;
  limit?: number;
  page?: number;
}

export interface CurrentInventoryFilters {
  branch_id: string;
  category_id?: string;
  low_stock?: boolean;
  page?: number;
  limit?: number;
}

export interface InventoryStats {
  total_products: number;
  low_stock_products: number;
  out_of_stock_products: number;
  total_inventory_value: number;
  branches_count: number;
}

/**
 * List inventory items for a branch - Optimized for O(1) lookup
 */
export async function list(_env: Env, branchId: string): Promise<InventoryItem[]> {
  const db = getDatabase();

  // 1. Get all active products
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
    .where(eq(schema.products.active, true))
    .all();

  // 2. Get snapshotted balances for this branch
  const balances = await db
    .select()
    .from(schema.inventoryBalances)
    .where(eq(schema.inventoryBalances.branch_id, branchId))
    .all();

  const balanceMap = new Map(balances.map(b => [b.product_id, b]));

  // 3. Combine
  return products.map(product => {
    const balance = balanceMap.get(product.id);
    const currentQty = Number(balance?.quantity ?? 0);

    return {
      ...product,
      current_balance: currentQty,
      last_movement_at: balance?.last_updated_at ? new Date(balance.last_updated_at) : null,
      is_low_stock: currentQty < (product.reorder_point || 0),
    };
  });
}

/**
 * Get inventory details for a specific product at a branch - Optimized
 */
export async function get(_env: Env, productId: string, branchId: string): Promise<InventoryItem | null> {
  const db = getDatabase();

  // Get product details
  const products = await db
    .select()
    .from(schema.products)
    .where(and(eq(schema.products.id, productId), eq(schema.products.active, true)))
    .limit(1)
    .all();

  if (products.length === 0) return null;
  const product = products[0];

  // Get snapshotted balance
  const balance = await db
    .select()
    .from(schema.inventoryBalances)
    .where(and(eq(schema.inventoryBalances.product_id, productId), eq(schema.inventoryBalances.branch_id, branchId)))
    .get();

  const currentQty = Number(balance?.quantity ?? 0);

  return {
    ...product,
    current_balance: currentQty,
    last_movement_at: balance?.last_updated_at ? new Date(balance.last_updated_at) : null,
    is_low_stock: currentQty < (product.reorder_point || 0),
  };
}

/**
 * Adjust stock levels (create an adjustment movement) - Refactored to use InventoryManager
 */
export async function adjust(_env: Env, input: StockAdjustmentInput): Promise<InventoryMovement> {
  const result = await InventoryManager.processBatch(
    [
      {
        product_id: input.product_id,
        branch_id: input.branch_id,
        movement_type: 'adjustment',
        quantity: input.quantity,
        notes: input.notes || null,
        created_by: input.created_by,
      },
    ],
    { eventType: 'audit', createdBy: input.created_by }
  );

  const db = getDatabase();
  const created = await db
    .select()
    .from(schema.inventoryMovements)
    .where(eq(schema.inventoryMovements.id, result.movements[0]))
    .get();

  if (!created) throw new Error('Failed to retrieve created movement');
  return created;
}

/**
 * Get movement history for a product
 */
export async function getMovements(
  _env: Env,
  productId: string,
  branchId?: string,
  limit: number = 50
): Promise<MovementHistoryItem[]> {
  const db = getDatabase();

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

  return movements.map(m => ({
    ...m,
    created_at: new Date(m.created_at)
  }));
}

/**
 * Get inventory balances for a branch - Optimized
 */
export async function getBranchInventoryBalances(_env: Env, branchId: string) {
  const db = getDatabase();

  const balances = await db
    .select({
      product_id: schema.inventoryBalances.product_id,
      current_balance: schema.inventoryBalances.quantity,
      last_updated_at: schema.inventoryBalances.last_updated_at,
    })
    .from(schema.inventoryBalances)
    .where(eq(schema.inventoryBalances.branch_id, branchId))
    .all();

  const products = await db
    .select({
      id: schema.products.id,
      name: schema.products.name,
      unit: schema.products.unit,
      reorder_point: schema.products.reorder_point,
    })
    .from(schema.products)
    .where(eq(schema.products.active, true))
    .all();

  const productMap = new Map(products.map((p) => [p.id, p]));

  const data: BranchInventoryBalance[] = balances.map((b) => {
    const p = productMap.get(b.product_id);
    const qty = Number(b.current_balance ?? 0);

    return {
      product_id: b.product_id,
      product_name: p?.name ?? 'Unknown',
      unit: p?.unit ?? '',
      reorder_point: p?.reorder_point ?? null,
      current_balance: qty,
      is_low_stock: qty < (p?.reorder_point ?? 0),
    };
  });

  return { success: true, data };
}

/**
 * Create inventory movement - Refactored to use InventoryManager
 */
export async function createMovement(_env: Env, input: InventoryMovementInput): Promise<InventoryMovement> {
  const result = await InventoryManager.processBatch(
    [
      {
        product_id: input.product_id,
        branch_id: input.branch_id,
        movement_type: input.movement_type as any,
        quantity: input.quantity,
        reference_type: input.reference_type ?? null,
        reference_id: input.reference_id ?? null,
        created_by: input.created_by,
        notes: input.notes ?? null,
      },
    ],
    { createdBy: input.created_by }
  );

  const db = getDatabase();
  const created = await db
    .select()
    .from(schema.inventoryMovements)
    .where(eq(schema.inventoryMovements.id, result.movements[0]))
    .get();

  if (!created) throw new Error('Failed to retrieve created movement');
  return created;
}

/**
 * List movements with filters
 */
export async function listMovements(_env: Env, filters: MovementFilters = {}): Promise<MovementHistoryItem[]> {
  const db = getDatabase();
  const conditions = [] as any[];

  if (filters.product_id) conditions.push(eq(schema.inventoryMovements.product_id, filters.product_id));
  if (filters.branch_id) conditions.push(eq(schema.inventoryMovements.branch_id, filters.branch_id));
  if (filters.movement_type) conditions.push(eq(schema.inventoryMovements.movement_type, filters.movement_type as any));
  if (filters.date_from) conditions.push(gte(schema.inventoryMovements.created_at, filters.date_from.toISOString()));
  if (filters.date_to) conditions.push(lte(schema.inventoryMovements.created_at, filters.date_to.toISOString()));

  const limit = Math.max(1, Math.min(filters.limit ?? 50, 200));
  const page = Math.max(1, filters.page ?? 1);
  const offset = (page - 1) * limit;

  // T004 Fix: Assign to variable to map Date properly
  const result = await db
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
    .limit(limit)
    .offset(offset)
    .all();

  return result.map(r => ({
    ...r,
    created_at: new Date(r.created_at)
  }));
}

/**
 * Get current inventory with filters
 */
export async function getCurrentInventory(_env: Env, filters: CurrentInventoryFilters) {
  const db = getDatabase();
  const inventory = await list(_env, filters.branch_id);

  const branch = await db
    .select({ name: schema.branches.name })
    .from(schema.branches)
    .where(eq(schema.branches.id, filters.branch_id))
    .get();

  const categories = await db
    .select({ id: schema.categories.id, name: schema.categories.name })
    .from(schema.categories)
    .all();
  const categoryMap = new Map(categories.map((category) => [category.id, category.name]));

  let filtered = inventory;
  if (filters.category_id) {
    filtered = filtered.filter((item) => item.category_id === filters.category_id);
  }
  if (filters.low_stock === true) {
    filtered = filtered.filter((item) => item.is_low_stock);
  }

  const total = filtered.length;
  const limit = Math.max(1, Math.min(filters.limit ?? 50, 200));
  const page = Math.max(1, filters.page ?? 1);
  const offset = (page - 1) * limit;

  const data = filtered.slice(offset, offset + limit).map((item) => {
    const reorderPoint = Number(item.reorder_point ?? 0);
    const isOutOfStock = item.current_balance === 0;
    const isLow = item.current_balance > 0 && item.current_balance <= reorderPoint;
    const isOverstocked = reorderPoint > 0 && item.current_balance > reorderPoint * 2;
    const status = isOutOfStock ? 'out' : isLow ? 'low' : isOverstocked ? 'overstocked' : 'optimal';

    return {
      product_id: item.id,
      product_name: item.name,
      product_code: item.code,
      category_id: item.category_id,
      category_name: item.category_id ? categoryMap.get(item.category_id) ?? null : null,
      branch_id: filters.branch_id,
      branch_name: branch?.name ?? null,
      current_quantity: item.current_balance,
      min_quantity: reorderPoint,
      max_quantity: reorderPoint ? reorderPoint * 2 : null,
      status,
      last_movement_date: item.last_movement_at,
      cost_price: item.cost_price,
    };
  });

  const total_stock_value = filtered.reduce((sum, item) => sum + item.current_balance * Number(item.cost_price ?? 0), 0);
  const low_stock_items = filtered.filter((item) => item.is_low_stock && item.current_balance > 0).length;
  const out_of_stock_items = filtered.filter((item) => item.current_balance === 0).length;
  const overstocked_items = filtered.filter((item) => {
    const reorderPoint = Number(item.reorder_point ?? 0);
    return reorderPoint > 0 && item.current_balance > reorderPoint * 2;
  }).length;

  return {
    data,
    meta: {
      page,
      limit,
      total,
      pages: Math.ceil(total / limit),
      filters: {
        branch_id: filters.branch_id,
        category_id: filters.category_id,
        low_stock: filters.low_stock,
      },
    },
    aggregations: {
      total_products: total,
      total_stock_value,
      low_stock_items,
      out_of_stock_items,
      overstocked_items,
    },
  };
}

/**
 * Get inventory statistics - Optimized
 */
export async function getInventoryStats(_env: Env, branchId?: string): Promise<InventoryStats> {
  const db = getDatabase();

  // 1. Total active products
  const totalProductsResult = await db
    .select({ count: count() })
    .from(schema.products)
    .where(eq(schema.products.active, true))
    .get();

  // 2. Aggregate from inventory_balances
  const conditions = [] as any[];
  if (branchId) conditions.push(eq(schema.inventoryBalances.branch_id, branchId));

  const balances = await db
    .select({
      product_id: schema.inventoryBalances.product_id,
      quantity: schema.inventoryBalances.quantity,
    })
    .from(schema.inventoryBalances)
    .where(conditions.length ? and(...conditions) : undefined)
    .all();

  // 3. Get products metadata for thresholds/values
  const products = await db
    .select({
      id: schema.products.id,
      cost_price: schema.products.cost_price,
      reorder_point: schema.products.reorder_point,
    })
    .from(schema.products)
    .where(eq(schema.products.active, true))
    .all();

  const productMap = new Map(products.map((p) => [p.id, p]));

  let low_stock_products = 0;
  let out_of_stock_products = 0;
  let total_inventory_value = 0;

  balances.forEach((b) => {
    const p = productMap.get(b.product_id);
    if (!p) return;
    const qty = Number(b.quantity ?? 0);
    const reorder = Number(p.reorder_point ?? 0);

    if (qty === 0) out_of_stock_products++;
    else if (qty < reorder) low_stock_products++;

    total_inventory_value += qty * Number(p.cost_price ?? 0);
  });

  const branchesCountResult = await db.select({ count: count() }).from(schema.branches).get();

  return {
    total_products: Number(totalProductsResult?.count ?? 0),
    low_stock_products,
    out_of_stock_products,
    total_inventory_value,
    branches_count: Number(branchesCountResult?.count ?? 0),
  };
}
/**
 * Get daily incoming quantities (purchase + transfer_in) per product
 */
export async function getDailyIncoming(_env: Env, branchId: string, date: Date): Promise<Record<string, number>> {
  const db = getDatabase();
  const startOfDay = new Date(date);
  startOfDay.setHours(0, 0, 0, 0);
  const endOfDay = new Date(date);
  endOfDay.setHours(23, 59, 59, 999);

  const movements = await db
    .select({
      product_id: schema.inventoryMovements.product_id,
      quantity: schema.inventoryMovements.quantity,
      type: schema.inventoryMovements.movement_type,
    })
    .from(schema.inventoryMovements)
    .where(and(
      eq(schema.inventoryMovements.branch_id, branchId),
      gte(schema.inventoryMovements.created_at, startOfDay.toISOString()),
      lte(schema.inventoryMovements.created_at, endOfDay.toISOString())
    ))
    .all();

  const incomingMap: Record<string, number> = {};

  for (const m of movements) {
    if (m.type === 'purchase' || m.type === 'transfer_in') {
      incomingMap[m.product_id] = (incomingMap[m.product_id] || 0) + Number(m.quantity);
    }
  }

  return incomingMap;
}
