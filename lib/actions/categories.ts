'use server'

import { api } from '@/lib/api-client'
import { auth } from '@clerk/nextjs/server'
import { revalidatePath } from 'next/cache'
import { shouldSkipAuth, DEV_MOCK_USER } from '@/lib/config'

// Auth helper that respects dev mode bypass
async function getServerUserId(): Promise<string | null> {
  if (shouldSkipAuth()) {
    return DEV_MOCK_USER.clerk_id
  }
  const { userId } = await auth()
  return userId
}
import { z } from 'zod'

// ============================================================================
// Types
// ============================================================================

export interface Category {
  id: string
  name: string
  description?: string
  parent_id?: string
  status: 'active' | 'inactive'
  created_at: string
  updated_at: string
}

export interface CategoryNode {
  id: string
  name: string
  active: boolean
  children: CategoryNode[]
}

export interface CreateCategoryData {
  name: string
  description?: string
  parent_id?: string
  status?: 'active' | 'inactive'
}

export interface UpdateCategoryData {
  name?: string
  description?: string
  parent_id?: string
  status?: 'active' | 'inactive'
}

/**
 * Get category tree
 */
export async function getCategoryTree(): Promise<{ success: boolean; data?: CategoryNode[]; error?: string }> {
  try {
    const response = await api.get('/api/categories?hierarchical=true')

    if (!response.success) {
      throw new Error(response.error?.message || 'Failed to fetch category tree')
    }

    return { success: true, data: response.data }
  } catch (error) {
    console.error('Error fetching category tree:', error)
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to fetch category tree',
    }
  }
}

// ============================================================================
// Validation Schemas
// ============================================================================

const categorySchema = z.object({
  name: z.string().min(1, 'Category name is required'),
  description: z.string().optional(),
  parent_id: z.string().optional(),
  status: z.enum(['active', 'inactive']).optional(),
})

// ============================================================================
// Category Functions
// ============================================================================

/**
 * Get all categories
 */
export async function getCategories(
  includeInactive: boolean = false
): Promise<{ success: boolean; data?: Category[]; error?: string }> {
  try {
    const response = await api.get(`/api/categories${includeInactive ? '?include_inactive=true' : ''}`)

    if (!response.success) {
      throw new Error(response.error?.message || 'Failed to fetch categories')
    }

    return { success: true, data: response.data }
  } catch (error) {
    console.error('Error fetching categories:', error)
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to fetch categories',
    }
  }
}

/**
 * Get category by ID
 */
export async function getCategoryById(
  categoryId: string
): Promise<{ success: boolean; data?: Category; error?: string }> {
  try {
    const response = await api.get(`/api/categories/${categoryId}`)

    if (!response.success) {
      throw new Error(response.error?.message || 'Failed to fetch category')
    }

    return { success: true, data: response.data }
  } catch (error) {
    console.error('Error fetching category:', error)
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to fetch category',
    }
  }
}

/**
 * Create new category
 */
export async function createCategory(
  data: CreateCategoryData
): Promise<{ success: boolean; data?: Category; error?: string }> {
  try {
    const validatedData = categorySchema.parse(data)

    const response = await api.post('/api/categories', validatedData)

    if (!response.success) {
      throw new Error(response.error?.message || 'Failed to create category')
    }

    revalidatePath('/dashboard/categories')

    return { success: true, data: response.data }
  } catch (error) {
    console.error('Error creating category:', error)
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to create category',
    }
  }
}

/**
 * Update category
 */
export async function updateCategory(
  categoryId: string,
  data: UpdateCategoryData
): Promise<{ success: boolean; data?: Category; error?: string }> {
  try {
    const response = await api.put(`/api/categories/${categoryId}`, data)

    if (!response.success) {
      throw new Error(response.error?.message || 'Failed to update category')
    }

    revalidatePath('/dashboard/categories')

    return { success: true, data: response.data }
  } catch (error) {
    console.error('Error updating category:', error)
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to update category',
    }
  }
}

/**
 * Delete category
 */
export async function deleteCategory(
  categoryId: string
): Promise<{ success: boolean; error?: string }> {
  try {
    const response = await api.delete(`/api/categories/${categoryId}`)

    if (!response.success) {
      throw new Error(response.error?.message || 'Failed to delete category')
    }

    revalidatePath('/dashboard/categories')

    return { success: true }
  } catch (error) {
    console.error('Error deleting category:', error)
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to delete category',
    }
  }
}
