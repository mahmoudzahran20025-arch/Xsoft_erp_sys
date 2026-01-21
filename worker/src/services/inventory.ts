/**
 * Inventory Service
 * 
 * Business logic for inventory operations
 */

import { eq, and, sum, desc, gte, lte, count } from 'drizzle-orm';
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
 * List inventory items for a branch
 */
export async function list(_env: Env, branchId: string): Promise<InventoryItem[]> {
  const db = getDatabase();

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
export async function get(_env: Env, productId: string, branchId: string): Promise<InventoryItem | null> {
  const db = getDatabase();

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
export async function adjust(_env: Env, input: StockAdjustmentInput): Promise<InventoryMovement> {
  const db = getDatabase();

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

  return movements;
}

/**
 * Get inventory balances for a branch
 */
export async function getBranchInventoryBalances(_env: Env, branchId: string) {
  const db = getDatabase();

  const balances = await db
    .select({
      product_id: schema.inventoryMovements.product_id,
      current_balance: sum(schema.inventoryMovements.quantity),
    })
    .from(schema.inventoryMovements)
    .where(eq(schema.inventoryMovements.branch_id, branchId))
    .groupBy(schema.inventoryMovements.product_id)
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

  const productMap = new Map(products.map((product) => [product.id, product]));

  const data: BranchInventoryBalance[] = balances.map((balance) => {
    const product = productMap.get(balance.product_id);
    const currentBalance = Number(balance.current_balance ?? 0);

    return {
      product_id: balance.product_id,
      product_name: product?.name ?? 'Unknown',
      unit: product?.unit ?? '',
      reorder_point: product?.reorder_point ?? null,
      current_balance: currentBalance,
      is_low_stock: currentBalance < (product?.reorder_point ?? 0),
    };
  });

  return { success: true, data };
}

/**
 * Create inventory movement
 */
export async function createMovement(_env: Env, input: InventoryMovementInput): Promise<InventoryMovement> {
  const db = getDatabase();

  if (input.quantity === 0) {
    throw new Error('Quantity cannot be zero');
  }

  const products = await db
    .select()
    .from(schema.products)
    .where(eq(schema.products.id, input.product_id))
    .limit(1)
    .all();

  if (products.length === 0) {
    throw new Error('Product not found');
  }

  const branches = await db
    .select()
    .from(schema.branches)
    .where(eq(schema.branches.id, input.branch_id))
    .limit(1)
    .all();

  if (branches.length === 0) {
    throw new Error('Branch not found');
  }

  const users = await db
    .select()
    .from(schema.users)
    .where(eq(schema.users.id, input.created_by))
    .limit(1)
    .all();

  if (users.length === 0) {
    throw new Error('User not found');
  }

  const id = crypto.randomUUID();
  const newMovement: NewInventoryMovement = {
    id,
    product_id: input.product_id,
    branch_id: input.branch_id,
    movement_type: input.movement_type as NewInventoryMovement['movement_type'],
    quantity: input.quantity,
    reference_type: input.reference_type ?? null,
    reference_id: input.reference_id ?? null,
    created_by: input.created_by,
    notes: input.notes ?? null,
    created_at: new Date(),
  };

  await db.insert(schema.inventoryMovements).values(newMovement).run();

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
 * List movements with filters
 */
export async function listMovements(_env: Env, filters: MovementFilters = {}): Promise<MovementHistoryItem[]> {
  const db = getDatabase();
  const conditions = [] as any[];

  if (filters.product_id) conditions.push(eq(schema.inventoryMovements.product_id, filters.product_id));
  if (filters.branch_id) conditions.push(eq(schema.inventoryMovements.branch_id, filters.branch_id));
  if (filters.movement_type) conditions.push(eq(schema.inventoryMovements.movement_type, filters.movement_type as any));
  if (filters.date_from) conditions.push(gte(schema.inventoryMovements.created_at, filters.date_from));
  if (filters.date_to) conditions.push(lte(schema.inventoryMovements.created_at, filters.date_to));

  const limit = Math.max(1, Math.min(filters.limit ?? 50, 200));
  const page = Math.max(1, filters.page ?? 1);
  const offset = (page - 1) * limit;

  return db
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
    .where(conditions.length ? and(...conditions) : undefined)
    .orderBy(desc(schema.inventoryMovements.created_at))
    .limit(limit)
    .offset(offset)
    .all();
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
 * Get inventory statistics
 */
export async function getInventoryStats(_env: Env, branchId?: string): Promise<InventoryStats> {
  const db = getDatabase();

  const totalProductsResult = await db
    .select({ count: count() })
    .from(schema.products)
    .where(eq(schema.products.active, true))
    .get();

  const total_products = Number(totalProductsResult?.count ?? 0);

  const balanceConditions = [] as any[];
  if (branchId) balanceConditions.push(eq(schema.inventoryMovements.branch_id, branchId));

  const balances = await db
    .select({
      product_id: schema.inventoryMovements.product_id,
      balance: sum(schema.inventoryMovements.quantity),
    })
    .from(schema.inventoryMovements)
    .where(balanceConditions.length ? and(...balanceConditions) : undefined)
    .groupBy(schema.inventoryMovements.product_id)
    .all();

  const products = await db
    .select({
      id: schema.products.id,
      cost_price: schema.products.cost_price,
      reorder_point: schema.products.reorder_point,
    })
    .from(schema.products)
    .where(eq(schema.products.active, true))
    .all();

  const productMap = new Map(products.map((product) => [product.id, product]));

  let low_stock_products = 0;
  let out_of_stock_products = 0;
  let total_inventory_value = 0;

  for (const balance of balances) {
    const product = productMap.get(balance.product_id);
    if (!product) continue;
    const qty = Number(balance.balance ?? 0);
    const reorder = Number(product.reorder_point ?? 0);
    if (qty === 0) {
      out_of_stock_products++;
    } else if (qty < reorder) {
      low_stock_products++;
    }
    total_inventory_value += qty * Number(product.cost_price ?? 0);
  }

  const branchesCountResult = await db
    .select({ count: count() })
    .from(schema.branches)
    .get();

  const branches_count = Number(branchesCountResult?.count ?? 0);

  return {
    total_products,
    low_stock_products,
    out_of_stock_products,
    total_inventory_value,
    branches_count,
  };
}
