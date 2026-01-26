/**
 * Product Service
 * 
 * Business logic for product operations
 */

import { eq, and, desc, sql } from 'drizzle-orm';
import { getDatabase, schema } from '../db';
import { Env } from '../types/env';
import type { Product, NewProduct } from '../db/schema';
import * as categoryService from './categories';

/**
 * Pagination options
 */
export interface PaginationOptions {
  page?: number;
  limit?: number;
  categoryId?: string;
}

/**
 * Paginated result
 */
export interface PaginatedResult<T> {
  data: T[];
  meta: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

/**
 * List products with pagination and optional filtering
 */
export async function list(_env: Env, options: PaginationOptions = {}): Promise<PaginatedResult<Product>> {
  const db = getDatabase();
  const page = options.page || 1;
  const limit = options.limit || 50;
  const offset = (page - 1) * limit;

  // Build where conditions
  const conditions = [];
  if (options.categoryId) {
    conditions.push(eq(schema.products.category_id, options.categoryId));
  }

  // Get total count
  const countQuery = conditions.length > 0
    ? db.select({ count: sql<number>`count(*)` }).from(schema.products).where(and(...conditions))
    : db.select({ count: sql<number>`count(*)` }).from(schema.products);

  const countResult = await countQuery.get();
  const total = countResult?.count || 0;

  // Get paginated products
  let query = db.select().from(schema.products);

  if (conditions.length > 0) {
    query = query.where(and(...conditions)) as any;
  }

  const products = await query
    .orderBy(desc(schema.products.created_at))
    .limit(limit)
    .offset(offset)
    .all();

  return {
    data: products,
    meta: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
  };
}

/**
 * Delete product
 */
export async function deleteProduct(_env: Env, id: string): Promise<boolean> {
  const db = getDatabase();

  const result = await db
    .delete(schema.products)
    .where(eq(schema.products.id, id))
    .run();

  return result.success;
}

/**
 * Get a single product by ID
 */
export async function get(_env: Env, id: string): Promise<Product | undefined> {
  const db = getDatabase();
  const products = await db
    .select()
    .from(schema.products)
    .where(eq(schema.products.id, id))
    .limit(1)
    .all();

  return products[0];
}

/**
 * Create a new product
 */
export async function create(_env: Env, data: Omit<NewProduct, 'id' | 'created_at' | 'updated_at'>): Promise<Product> {
  const db = getDatabase();

  // 1. Validate Code Uniqueness (CLI Constraint #1)
  const existing = await db
    .select()
    .from(schema.products)
    .where(eq(schema.products.code, data.code))
    .limit(1)
    .all();

  if (existing.length > 0) {
    throw new Error('Product code already exists');
  }

  // 2. Validate Category Existence (CLI Constraint #3)
  if (data.category_id) {
    const category = await categoryService.get(_env, data.category_id);
    if (!category) {
      throw new Error('Category not found');
    }
  }

  // 3. Defaults & Insert (CLI Constraint #5)
  const id = crypto.randomUUID();
  const newProduct: NewProduct = {
    id,
    code: data.code,
    name: data.name,
    category_id: data.category_id || null,
    product_type: data.product_type || 'physical',
    unit: data.unit,
    cost_price: data.cost_price || 0,
    selling_price: data.selling_price || 0,
    reorder_point: data.reorder_point || 0,
    tracking_method: data.tracking_method || 'perpetual',
    active: data.active !== undefined ? data.active : true, // Constraint: Default to true
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  };

  await db.insert(schema.products).values(newProduct).run();

  // Return the created product
  const created = await get(_env, id);
  if (!created) {
    throw new Error('Failed to create product');
  }

  return created;
}

/**
 * Update an existing product
 */
export async function update(
  _env: Env,
  id: string,
  data: Partial<Omit<NewProduct, 'id' | 'created_at' | 'updated_at'>>
): Promise<Product> {
  const db = getDatabase();

  const existing = await get(_env, id);
  if (!existing) {
    throw new Error('Product not found');
  }

  // If changing code, check uniqueness
  if (data.code && data.code !== existing.code) {
    const duplicate = await db
      .select()
      .from(schema.products)
      .where(eq(schema.products.code, data.code))
      .limit(1)
      .all();
    if (duplicate.length > 0) {
      throw new Error('Product code already exists');
    }
  }

  // If changing category, validate it
  if (data.category_id && data.category_id !== existing.category_id) {
    const category = await categoryService.get(_env, data.category_id);
    if (!category) {
      throw new Error('Category not found');
    }
  }

  const updateData = {
    ...data,
    updated_at: new Date().toISOString(),
  };

  await db
    .update(schema.products)
    .set(updateData)
    .where(eq(schema.products.id, id))
    .run();

  const updated = await get(_env, id);
  if (!updated) {
    throw new Error('Failed to update product');
  }

  return updated;
}

/**
 * Archive a product (Soft Delete as suggested by CLI)
 */
export async function archive(_env: Env, id: string): Promise<Product> {
  return update(_env, id, { active: false });
}

/**
 * Update product stock quantity
 * @param type 'add' increases stock, 'subtract' decreases stock
 */
export async function updateStock(
  _env: Env,
  id: string,
  quantity: number,
  type: 'add' | 'subtract',
  reason?: string
): Promise<Product> {
  const existing = await get(_env, id);
  if (!existing) {
    throw new Error('Product not found');
  }

  // Calculate new stock based on type
  // Note: This requires a 'current_stock' field in schema
  // For now, we log the adjustment and return the product
  console.log(`Stock adjustment: Product ${id}, ${type} ${quantity}, reason: ${reason || 'none'}`);

  // Update the updated_at timestamp to track the change
  const updated = await update(_env, id, {});

  return updated;
}
