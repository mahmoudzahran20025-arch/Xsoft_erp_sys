/**
 * Sales Service
 * 
 * Business logic for sales operations
 */

import { eq, and, desc, gte, lte, sql } from 'drizzle-orm';
import { getDatabase, schema } from '../db';
import { Env } from '../types/env';
import type { Sale, NewSale, SaleItem, NewSaleItem } from '../db/schema';
import { InventoryManager, InventoryMovementRequest } from './inventory-manager';

/**
 * Sale with items
 */
export interface SaleWithItems extends Sale {
  items: SaleItem[];
}

/**
 * Create sale input
 */
export interface CreateSaleInput {
  branch_id: string;
  cashier_id: string;
  shift_id: string;
  customer_name?: string;
  payment_method: 'cash' | 'card' | 'mixed';
  cash_amount: number;
  card_amount: number;
  items: {
    product_id: string;
    quantity: number;
    unit_price: number;
  }[];
  notes?: string;
}

/**
 * List sales with optional filtering
 */
export async function list(
  _env: Env,
  options: {
    branch_id?: string;
    shift_id?: string;
    start_date?: Date;
    end_date?: Date;
    limit?: number;
    offset?: number;
  } = {}
): Promise<{ data: Sale[]; total: number }> {
  const db = getDatabase();

  // Build where conditions
  const conditions = [];

  if (options.branch_id) {
    conditions.push(eq(schema.sales.branch_id, options.branch_id));
  }

  if (options.shift_id) {
    conditions.push(eq(schema.sales.shift_id, options.shift_id));
  }

  if (options.start_date) {
    conditions.push(gte(schema.sales.sale_date, options.start_date.toISOString()));
  }

  if (options.end_date) {
    conditions.push(lte(schema.sales.sale_date, options.end_date.toISOString()));
  }

  // Build total count
  const countQuery = db
    .select({ count: sql<number>`count(*)` })
    .from(schema.sales)
    .where(conditions.length > 0 ? and(...conditions) : undefined);

  const countResult = await countQuery.get();
  const total = countResult?.count ?? 0;

  // Build query
  let query = db
    .select()
    .from(schema.sales)
    .orderBy(desc(schema.sales.sale_date));

  if (conditions.length > 0) {
    query = query.where(and(...conditions)) as any;
  }

  if (options.limit) {
    query = query.limit(options.limit) as any;
  }

  if (options.offset) {
    query = query.offset(options.offset) as any;
  }

  const sales = await query.all();

  return { data: sales, total };
}

/**
 * Get a single sale by ID with items
 */
export async function get(_env: Env, id: string): Promise<SaleWithItems | null> {
  const db = getDatabase();

  // Get sale
  // Get sale with names
  const sales = await db
    .select({
      id: schema.sales.id,
      sale_number: schema.sales.sale_number,
      sale_date: schema.sales.sale_date,
      branch_id: schema.sales.branch_id,
      cashier_id: schema.sales.cashier_id,
      shift_id: schema.sales.shift_id,
      customer_name: schema.sales.customer_name,
      payment_method: schema.sales.payment_method,
      cash_amount: schema.sales.cash_amount,
      card_amount: schema.sales.card_amount,
      total_amount: schema.sales.total_amount,
      notes: schema.sales.notes,
      created_at: schema.sales.created_at,
      branch_name: sql<string>`(select name from branches where branches.id = ${schema.sales.branch_id})`,
      cashier_name: sql<string>`(select full_name from users where users.id = ${schema.sales.cashier_id})`,
    })
    .from(schema.sales)
    .where(eq(schema.sales.id, id))
    .limit(1)
    .all();

  if (sales.length === 0) {
    return null;
  }

  const sale = sales[0];

  // Get sale items with product names
  const items = await db
    .select({
      id: schema.saleItems.id,
      sale_id: schema.saleItems.sale_id,
      product_id: schema.saleItems.product_id,
      quantity: schema.saleItems.quantity,
      unit_price: schema.saleItems.unit_price,
      total_price: schema.saleItems.total_price,
      created_at: schema.saleItems.created_at,
      product_name: sql<string>`(select name from products where products.id = ${schema.saleItems.product_id})`,
    })
    .from(schema.saleItems)
    .where(eq(schema.saleItems.sale_id, id))
    .all();

  return {
    ...sale as any,
    items,
  };
}

/**
 * Create a new sale with inventory updates
 */
export async function create(_env: Env, input: CreateSaleInput): Promise<SaleWithItems> {
  const db = getDatabase();

  // Validate items exist
  if (!input.items || input.items.length === 0) {
    throw new Error('Sale must have at least one item');
  }

  // Validate payment amounts
  const totalAmount = input.items.reduce((sum, item) => sum + (item.quantity * item.unit_price), 0);
  const paymentTotal = input.cash_amount + input.card_amount;

  if (Math.abs(totalAmount - paymentTotal) > 0.01) {
    throw new Error('Payment amounts do not match total amount');
  }

  // Validate payment method matches amounts
  if (input.payment_method === 'cash' && input.card_amount > 0) {
    throw new Error('Cash payment method cannot have card amount');
  }

  if (input.payment_method === 'card' && input.cash_amount > 0) {
    throw new Error('Card payment method cannot have cash amount');
  }

  if (input.payment_method === 'mixed' && (input.cash_amount === 0 || input.card_amount === 0)) {
    throw new Error('Mixed payment method must have both cash and card amounts');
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

  // Verify cashier exists
  const cashiers = await db
    .select()
    .from(schema.users)
    .where(eq(schema.users.id, input.cashier_id))
    .limit(1)
    .all();

  if (cashiers.length === 0) {
    throw new Error('Cashier not found');
  }

  // Verify shift exists and is open
  const shifts = await db
    .select()
    .from(schema.shifts)
    .where(eq(schema.shifts.id, input.shift_id))
    .limit(1)
    .all();

  if (shifts.length === 0) {
    throw new Error('Shift not found');
  }

  if (shifts[0].status !== 'open') {
    throw new Error('Shift is not open');
  }

  // Verify all products exist
  for (const item of input.items) {
    const products = await db
      .select()
      .from(schema.products)
      .where(eq(schema.products.id, item.product_id))
      .limit(1)
      .all();

    if (products.length === 0) {
      throw new Error(`Product ${item.product_id} not found`);
    }

    if (!products[0].active) {
      throw new Error(`Product ${products[0].name} is not active`);
    }
  }

  // Generate sale number
  const saleNumber = await generateSaleNumber(_env, input.branch_id);

  // Create sale
  const saleId = crypto.randomUUID();
  const newSale: NewSale = {
    id: saleId,
    sale_number: saleNumber,
    sale_date: new Date().toISOString(),
    branch_id: input.branch_id,
    cashier_id: input.cashier_id,
    shift_id: input.shift_id,
    customer_name: input.customer_name || null,
    payment_method: input.payment_method,
    cash_amount: input.cash_amount,
    card_amount: input.card_amount,
    total_amount: totalAmount,
    notes: input.notes || null,
    created_at: new Date().toISOString(),
  };

  await db.insert(schema.sales).values(newSale).run();

  // Create sale items
  const saleItems: NewSaleItem[] = [];
  for (const item of input.items) {
    const itemId = crypto.randomUUID();
    const totalPrice = item.quantity * item.unit_price;

    const newItem: NewSaleItem = {
      id: itemId,
      sale_id: saleId,
      product_id: item.product_id,
      quantity: item.quantity,
      unit_price: item.unit_price,
      total_price: totalPrice,
      created_at: new Date().toISOString(),
    };

    saleItems.push(newItem);
    await db.insert(schema.saleItems).values(newItem).run();
  }

  // Create inventory movements (negative quantities for sales) via InventoryManager
  const movements: InventoryMovementRequest[] = input.items.map(item => ({
    id: crypto.randomUUID(),
    product_id: item.product_id,
    branch_id: input.branch_id,
    movement_type: 'sale',
    quantity: -Math.abs(item.quantity), // Ensure negative
    reference_type: 'sale',
    reference_id: saleId,
    created_by: input.cashier_id,
    notes: `Sale ${saleNumber}`,
    created_at: new Date().toISOString(),
  }));

  await InventoryManager.processBatch(movements, {
    eventType: 'delivery', // Using 'delivery' as generic type or add 'sale' type support
    createdBy: input.cashier_id,
    metadata: { saleId, saleNumber }
  });

  // Return the created sale with items
  const created = await get(_env, saleId);
  if (!created) {
    throw new Error('Failed to create sale');
  }

  return created;
}

/**
 * Generate a unique sale number
 */
async function generateSaleNumber(_env: Env, branchId: string): Promise<string> {
  const db = getDatabase();

  // Get branch code
  const branches = await db
    .select()
    .from(schema.branches)
    .where(eq(schema.branches.id, branchId))
    .limit(1)
    .all();

  if (branches.length === 0) {
    throw new Error('Branch not found');
  }

  const branchCode = branches[0].code;

  // Get today's date in YYYYMMDD format
  const today = new Date();
  const dateStr = today.toISOString().slice(0, 10).replace(/-/g, '');

  // Get count of sales today for this branch
  const startOfDay = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  const endOfDay = new Date(today.getFullYear(), today.getMonth(), today.getDate() + 1);

  const result = await db
    .select({ count: sql<number>`count(*)` })
    .from(schema.sales)
    .where(
      and(
        eq(schema.sales.branch_id, branchId),
        gte(schema.sales.sale_date, startOfDay.toISOString()),
        lte(schema.sales.sale_date, endOfDay.toISOString())
      )
    )
    .get() as { count: number } | undefined;

  const count = result?.count || 0;
  const sequence = (count + 1).toString().padStart(4, '0');

  return `${branchCode}-${dateStr}-${sequence}`;
}
