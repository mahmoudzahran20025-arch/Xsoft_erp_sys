/**
 * Product Service
 * 
 * Business logic for product operations
 */

import { eq, and, desc, sql, or, like } from 'drizzle-orm';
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
  const total = countResult?.count ?? 0;
  
  // Get paginated results
  const productsQuery = conditions.length > 0
    ? db.select().from(schema.products).where(and(...conditions))
    : db.select().from(schema.products);
  
  const products = await productsQuery
    .limit(limit)
    .offset(offset)
    .orderBy(desc(schema.products.created_at));
  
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
 * Get product by ID
 */
export async function getById(_env: Env, id: string): Promise<Product | null> {
  const db = getDatabase();
  const product = await db
    .select()
    .from(schema.products)
    .where(eq(schema.products.id, id))
    .limit(1);
  
  return product[0] || null;
}

/**
 * Create new product
 */
export async function create(_env: Env, data: NewProduct): Promise<Product> {
  const db = getDatabase();
  
  const [product] = await db
    .insert(schema.products)
    .values(data)
    .returning();
  
  return product;
}

/**
 * Update existing product
 */
export async function update(_env: Env, id: string, data: Partial<NewProduct>): Promise<Product | null> {
  const db = getDatabase();
  
  const [product] = await db
    .update(schema.products)
    .set(data)
    .where(eq(schema.products.id, id))
    .returning();
  
  return product || null;
}

/**
 * Delete product
 */
export async function remove(_env: Env, id: string): Promise<boolean> {
  const db = getDatabase();
  
  const result = await db
    .delete(schema.products)
    .where(eq(schema.products.id, id))
    .run();
  
  return result.success;
}

/**
 * Get low stock products
 */
export async function getLowStock(_env: Env, branchId?: string): Promise<Product[]> {
  const db = getDatabase();

  const branchFilter = branchId
    ? sql`and ${schema.inventoryMovements.branch_id} = ${branchId}`
    : sql``

  return db
    .select()
    .from(schema.products)
    .where(sql`
      (select coalesce(sum(${schema.inventoryMovements.quantity}), 0)
       from ${schema.inventoryMovements}
       where ${schema.inventoryMovements.product_id} = ${schema.products.id}
       ${branchFilter}) <= ${schema.products.reorder_point}
    `)
    .orderBy(desc(schema.products.created_at));
}

/**
 * Get products by category
 */
export async function getByCategory(_env: Env, categoryId: string): Promise<Product[]> {
  const db = getDatabase();
  
  return await db
    .select()
    .from(schema.products)
    .where(eq(schema.products.category_id, categoryId))
    .orderBy(schema.products.name);
}

/**
 * Search products
 */
export async function search(_env: Env, searchTerm: string, limit: number = 10): Promise<Product[]> {
  const db = getDatabase();
  
  return await db
    .select()
    .from(schema.products)
    .where(
      or(
        like(schema.products.name, `%${searchTerm}%`),
        like(schema.products.code, `%${searchTerm}%`),
      )
    )
    .limit(limit)
    .orderBy(schema.products.name);
}

/**
 * Update stock levels
 */
export async function updateStock(_env: Env, id: string, _quantity: number, _type: 'add' | 'subtract'): Promise<Product | null> {
  const db = getDatabase();
  
  const [product] = await db
    .select()
    .from(schema.products)
    .where(eq(schema.products.id, id))
    .limit(1);
  
  if (!product) {
    return null;
  }

  return product;
}
