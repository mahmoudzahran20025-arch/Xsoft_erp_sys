'use server'

import { api } from '@/lib/api-client'
import { auth } from '@clerk/nextjs/server'
import { revalidatePath } from 'next/cache'
import { shouldSkipAuth, DEV_MOCK_USER } from '@/lib/config'

// ============================================================================
// Types
// ============================================================================

export interface Product {
  id: string
  code: string
  name: string
  description?: string
  category_id: string
  unit: string
  cost_price: number
  selling_price: number
  reorder_point: number
  current_stock: number
  status: 'active' | 'inactive'
  created_at: string
  updated_at: string
}

export interface CreateProductData {
  code: string
  name: string
  description?: string
  category_id: string
  unit: string
  cost_price: number
  selling_price: number
  reorder_point: number
  status?: 'active' | 'inactive'
}

export interface UpdateProductData {
  code?: string
  name?: string
  description?: string
  category_id?: string
  unit?: string
  cost_price?: number
  selling_price?: number
  reorder_point?: number
  status?: 'active' | 'inactive'
}

export interface ProductFilters {
  search?: string
  category_id?: string
  status?: 'active' | 'inactive'
  low_stock?: boolean
  page?: number
  limit?: number
  branch_id?: string
}

// ============================================================================
// Auth Helper
// ============================================================================

async function getServerUserId(): Promise<string | null> {
  if (shouldSkipAuth()) {
    return DEV_MOCK_USER.clerk_id
  }
  const { userId } = await auth()
  return userId
}

// ============================================================================
// Product Functions
// ============================================================================

/**
 * Get all products with optional filters
 */
export async function getProducts(
  filters: ProductFilters = {}
): Promise<{ success: boolean; data?: Product[]; meta?: any; aggregations?: any; error?: string }> {
  try {
    const userId = await getServerUserId()
    if (!userId) {
      return { success: false, error: 'Unauthorized' }
    }

    const params = new URLSearchParams()
    if (filters.page) params.set('page', String(filters.page))
    if (filters.limit) params.set('limit', String(filters.limit))
    if (filters.category_id) params.set('category_id', filters.category_id)
    if (filters.branch_id) params.set('branch_id', filters.branch_id)
    const query = params.toString()

    const response = await api.get(`/api/products${query ? `?${query}` : ''}`)

    if (!response.success) {
      throw new Error(response.error?.message || 'Failed to fetch products')
    }

    return { success: true, data: response.data, meta: response.meta, aggregations: response.aggregations }
  } catch (error) {
    console.error('Error fetching products:', error)
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to fetch products',
    }
  }
}

/**
 * Get product by ID
 */
export async function getProductById(
  productId: string
): Promise<{ success: boolean; data?: Product; error?: string }> {
  try {
    const userId = await getServerUserId()
    if (!userId) {
      return { success: false, error: 'Unauthorized' }
    }

    const response = await api.get(`/api/products/${productId}`)

    if (!response.success) {
      throw new Error(response.error?.message || 'Failed to fetch product')
    }

    return { success: true, data: response.data }
  } catch (error) {
    console.error('Error fetching product:', error)
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to fetch product',
    }
  }
}

/**
 * Create new product
 */
export async function createProduct(
  data: CreateProductData
): Promise<{ success: boolean; data?: Product; error?: string }> {
  try {
    const userId = await getServerUserId()
    if (!userId) {
      return { success: false, error: 'Unauthorized' }
    }

    const response = await api.post('/api/products', data)

    if (!response.success) {
      throw new Error(response.error?.message || 'Failed to create product')
    }

    revalidatePath('/dashboard/products')

    return { success: true, data: response.data }
  } catch (error) {
    console.error('Error creating product:', error)
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to create product',
    }
  }
}

/**
 * Update product
 */
export async function updateProduct(
  productId: string,
  data: UpdateProductData
): Promise<{ success: boolean; data?: Product; error?: string }> {
  try {
    const userId = await getServerUserId()
    if (!userId) {
      return { success: false, error: 'Unauthorized' }
    }

    const response = await api.put(`/api/products/${productId}`, data)

    if (!response.success) {
      throw new Error(response.error?.message || 'Failed to update product')
    }

    revalidatePath('/dashboard/products')

    return { success: true, data: response.data }
  } catch (error) {
    console.error('Error updating product:', error)
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to update product',
    }
  }
}

/**
 * Delete product
 */
export async function deleteProduct(
  productId: string
): Promise<{ success: boolean; error?: string }> {
  try {
    const userId = await getServerUserId()
    if (!userId) {
      return { success: false, error: 'Unauthorized' }
    }

    const response = await api.delete(`/api/products/${productId}`)

    if (!response.success) {
      throw new Error(response.error?.message || 'Failed to delete product')
    }

    revalidatePath('/dashboard/products')

    return { success: true }
  } catch (error) {
    console.error('Error deleting product:', error)
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to delete product',
    }
  }
}

/**
 * Update product stock
 */
export async function updateProductStock(
  productId: string,
  quantity: number,
  type: 'add' | 'subtract',
  reason?: string
): Promise<{ success: boolean; error?: string }> {
  try {
    const userId = await getServerUserId()
    if (!userId) {
      return { success: false, error: 'Unauthorized' }
    }

    const response = await api.post(`/api/products/${productId}/stock`, {
      quantity,
      type,
      reason,
    })

    if (!response.success) {
      throw new Error(response.error?.message || 'Failed to update product stock')
    }

    revalidatePath('/dashboard/products')
    revalidatePath('/dashboard/inventory')

    return { success: true }
  } catch (error) {
    console.error('Error updating product stock:', error)
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to update product stock',
    }
  }
}
