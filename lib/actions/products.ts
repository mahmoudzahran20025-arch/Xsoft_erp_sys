'use server'

import { db } from '@/lib/db'
import {
  products,
  inventoryMovements,
  type Product,
  type NewProduct,
} from '@/db/schema'
import { productSchema } from '@/lib/validation/schemas'
import { eq, and, count, like, or, desc } from 'drizzle-orm'
import { auth } from '@clerk/nextjs/server'
import { revalidatePath } from 'next/cache'
import { createAuditLog } from './audit'

/**
 * Get all products with optional search and filters
 * Requirements: 3.1
 */
export async function getProducts(params?: {
  search?: string
  category_id?: string
  active?: boolean
}): Promise<Product[]> {
  const { userId } = await auth()
  if (!userId) {
    throw new Error('Unauthorized')
  }

  let query = db.select().from(products)

  // Apply filters
  const conditions = []
  
  if (params?.search) {
    conditions.push(
      or(
        like(products.name, `%${params.search}%`),
        like(products.code, `%${params.search}%`)
      )
    )
  }

  if (params?.category_id) {
    conditions.push(eq(products.category_id, params.category_id))
  }

  if (params?.active !== undefined) {
    conditions.push(eq(products.active, params.active))
  }

  if (conditions.length > 0) {
    query = query.where(and(...conditions)) as any
  }

  const allProducts = await query.orderBy(desc(products.created_at))
  return allProducts
}

/**
 * Get a single product by ID
 * Requirements: 3.1
 */
export async function getProductById(id: string): Promise<Product | null> {
  const { userId } = await auth()
  if (!userId) {
    throw new Error('Unauthorized')
  }

  const result = await db.select().from(products).where(eq(products.id, id)).limit(1)
  return result[0] || null
}

/**
 * Create a new product
 * Requirements: 3.1, 3.2, 3.3, 3.4, 3.5
 */
export async function createProduct(data: {
  code: string
  name: string
  category_id: string
  product_type?: 'physical' | 'service' | 'composite'
  unit: string
  cost_price: number
  selling_price: number
  reorder_point?: number
  tracking_method?: 'perpetual' | 'periodic'
  active?: boolean
}): Promise<{ success: boolean; data?: Product; error?: string }> {
  try {
    const { userId } = await auth()
    if (!userId) {
      return { success: false, error: 'Unauthorized' }
    }

    // Validate input
    const validated = productSchema.parse(data)

    // Check for unique code (Requirement 3.2)
    const existing = await db
      .select()
      .from(products)
      .where(eq(products.code, validated.code))
      .limit(1)

    if (existing.length > 0) {
      return { success: false, error: 'Product code already exists' }
    }

    // Create product with defaults (Requirements 3.3, 3.4, 3.5)
    const newProduct: NewProduct = {
      code: validated.code,
      name: validated.name,
      category_id: validated.category_id,
      product_type: validated.product_type || 'physical',
      unit: validated.unit,
      cost_price: validated.cost_price,
      selling_price: validated.selling_price,
      reorder_point: validated.reorder_point || 0,
      tracking_method: validated.tracking_method || 'perpetual',
      active: validated.active !== undefined ? validated.active : true,
    }

    const result = await db.insert(products).values(newProduct).returning()

    revalidatePath('/dashboard/products')
    return { success: true, data: result[0] }
  } catch (error) {
    console.error('Error creating product:', error)
    if (error instanceof Error) {
      return { success: false, error: error.message }
    }
    return { success: false, error: 'Failed to create product' }
  }
}

/**
 * Update an existing product
 * Requirements: 3.8 - Record price changes in audit log
 */
export async function updateProduct(
  id: string,
  data: Partial<{
    code: string
    name: string
    category_id: string
    product_type: 'physical' | 'service' | 'composite'
    unit: string
    cost_price: number
    selling_price: number
    reorder_point: number
    tracking_method: 'perpetual' | 'periodic'
    active: boolean
  }>
): Promise<{ success: boolean; data?: Product; error?: string }> {
  try {
    const { userId } = await auth()
    if (!userId) {
      return { success: false, error: 'Unauthorized' }
    }

    // Check if product exists
    const existing = await getProductById(id)
    if (!existing) {
      return { success: false, error: 'Product not found' }
    }

    // If code is being updated, check for uniqueness
    if (data.code && data.code !== existing.code) {
      const codeExists = await db
        .select()
        .from(products)
        .where(and(eq(products.code, data.code), eq(products.id, id)))
        .limit(1)

      if (codeExists.length > 0) {
        return { success: false, error: 'Product code already exists' }
      }
    }

    // Validate input
    const validated = productSchema.partial().parse(data)

    // Check if price changed for audit log (Requirement 3.8)
    const priceChanged =
      (validated.cost_price !== undefined &&
        validated.cost_price !== existing.cost_price) ||
      (validated.selling_price !== undefined &&
        validated.selling_price !== existing.selling_price)

    // Update product
    const result = await db
      .update(products)
      .set({
        ...validated,
        updated_at: new Date(),
      })
      .where(eq(products.id, id))
      .returning()

    // Create audit log for price changes (Requirement 3.8)
    if (priceChanged && userId) {
      await createAuditLog(
        userId,
        'update',
        'product',
        id,
        {
          old_value: {
            cost_price: existing.cost_price,
            selling_price: existing.selling_price,
          },
          new_value: {
            cost_price: validated.cost_price || existing.cost_price,
            selling_price: validated.selling_price || existing.selling_price,
          },
        }
      )
    }

    revalidatePath('/dashboard/products')
    return { success: true, data: result[0] }
  } catch (error) {
    console.error('Error updating product:', error)
    if (error instanceof Error) {
      return { success: false, error: error.message }
    }
    return { success: false, error: 'Failed to update product' }
  }
}

/**
 * Delete a product
 * Requirements: 3.9 - Prevent deletion of products with inventory movements
 */
export async function deleteProduct(
  id: string
): Promise<{ success: boolean; error?: string }> {
  try {
    const { userId } = await auth()
    if (!userId) {
      return { success: false, error: 'Unauthorized' }
    }

    // Check if product exists
    const existing = await getProductById(id)
    if (!existing) {
      return { success: false, error: 'Product not found' }
    }

    // Check for associated inventory movements (Requirement 3.9)
    const movementCount = await db
      .select({ count: count() })
      .from(inventoryMovements)
      .where(eq(inventoryMovements.product_id, id))

    if (movementCount[0].count > 0) {
      return {
        success: false,
        error: 'Cannot delete product with inventory movements',
      }
    }

    // Delete product
    await db.delete(products).where(eq(products.id, id))

    revalidatePath('/dashboard/products')
    return { success: true }
  } catch (error) {
    console.error('Error deleting product:', error)
    if (error instanceof Error) {
      return { success: false, error: error.message }
    }
    return { success: false, error: 'Failed to delete product' }
  }
}

/**
 * Get active products for selection
 */
export async function getActiveProducts(): Promise<Product[]> {
  const { userId } = await auth()
  if (!userId) {
    throw new Error('Unauthorized')
  }

  const activeProducts = await db
    .select()
    .from(products)
    .where(eq(products.active, true))
    .orderBy(products.name)

  return activeProducts
}

/**
 * Import products from CSV data
 * Requirements: 3.1
 */
export async function importProducts(
  csvData: Array<{
    code: string
    name: string
    category_id: string
    unit: string
    cost_price: number
    selling_price: number
    product_type?: 'physical' | 'service' | 'composite'
    reorder_point?: number
  }>
): Promise<{ success: boolean; imported: number; errors: string[] }> {
  try {
    const { userId } = await auth()
    if (!userId) {
      throw new Error('Unauthorized')
    }

    let imported = 0
    const errors: string[] = []

    for (const row of csvData) {
      try {
        const result = await createProduct(row)
        if (result.success) {
          imported++
        } else {
          errors.push(`${row.code}: ${result.error}`)
        }
      } catch (error) {
        errors.push(`${row.code}: ${error instanceof Error ? error.message : 'Unknown error'}`)
      }
    }

    revalidatePath('/dashboard/products')
    return { success: true, imported, errors }
  } catch (error) {
    console.error('Error importing products:', error)
    return {
      success: false,
      imported: 0,
      errors: [error instanceof Error ? error.message : 'Import failed'],
    }
  }
}
