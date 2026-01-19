/**
 * Product Service
 * 
 * Business logic for product operations
 */

import { eq, and, desc, sql } from 'drizzle-orm';
import { getDatabase, schema } from '../db';
import { Env } from '../types/env';
import type { Product, NewProduct } from '../db/schema';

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
export async function list(env: Env, options: PaginationOptions = {}): Promise<PaginatedResult<Product>> {
  const db = getDatabase(env);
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
 * Get a single product by ID
 */
export async function get(env: Env, id: string): Promise<Product | null> {
  const db = getDatabase(env);
  const products = await db
    .select()
    .from(schema.products)
    .where(eq(schema.products.id, id))
    .limit(1)
    .all();
  
  return products.length > 0 ? products[0] : null;
}

/**
 * Create a new product
 */
export async function create(env: Env, data: Omit<NewProduct, 'id' | 'created_at' | 'updated_at'>): Promise<Product> {
  const db = getDatabase(env);
  
  // Check if code already exists
  const existing = await db
    .select()
    .from(schema.products)
    .where(eq(schema.products.code, data.code))
    .limit(1)
    .all();
  
  if (existing.length > 0) {
    throw new Error('Product code already exists');
  }
  
  // Create new product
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
    active: data.active !== undefined ? data.active : true,
    created_at: new Date(),
    updated_at: new Date(),
  };
  
  await db.insert(schema.products).values(newProduct).run();
  
  // Return the created product
  const created = await get(env, id);
  if (!created) {
    throw new Error('Failed to create product');
  }
  
  return created;
}

/**
 * Update an existing product
 */
export async function update(
  env: Env,
  id: string,
  data: Partial<Omit<NewProduct, 'id' | 'created_at' | 'updated_at'>>
): Promise<Product> {
  const db = getDatabase(env);
  
  // Check if product exists
  const existing = await get(env, id);
  if (!existing) {
    throw new Error('Product not found');
  }
  
  // If updating code, check for duplicates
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
  
  // Update product
  const updateData: Partial<typeof schema.products.$inferInsert> = {
    ...data,
    updated_at: new Date(),
  };
  
  await db
    .update(schema.products)
    .set(updateData)
    .where(eq(schema.products.id, id))
    .run();
  
  // Return updated product
  const updated = await get(env, id);
  if (!updated) {
    throw new Error('Failed to update product');
  }
  
  return updated;
}

/**
 * Delete a product
 */
export async function deleteProduct(env: Env, id: string): Promise<void> {
  const db = getDatabase(env);
  
  // Check if product exists
  const existing = await get(env, id);
  if (!existing) {
    throw new Error('Product not found');
  }
  
  // Delete product
  await db
    .delete(schema.products)
    .where(eq(schema.products.id, id))
    .run();
}
