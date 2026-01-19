'use server'

import { db } from '@/lib/db'
import { categories, type Category, type NewCategory } from '@/db/schema'
import { eq } from 'drizzle-orm'
import { auth } from '@clerk/nextjs/server'
import { revalidatePath } from 'next/cache'
import { z } from 'zod'

const categorySchema = z.object({
  name: z.string().min(1, 'Category name is required'),
  parent_id: z.string().optional().nullable(),
  active: z.boolean().default(true),
})

/**
 * Get all categories
 * Requirements: 3.7
 */
export async function getCategories(): Promise<Category[]> {
  const { userId } = await auth()
  if (!userId) {
    throw new Error('Unauthorized')
  }

  const allCategories = await db.select().from(categories).orderBy(categories.name)
  return allCategories
}

/**
 * Get active categories
 * Requirements: 3.7
 */
export async function getActiveCategories(): Promise<Category[]> {
  const { userId } = await auth()
  if (!userId) {
    throw new Error('Unauthorized')
  }

  const activeCategories = await db
    .select()
    .from(categories)
    .where(eq(categories.active, true))
    .orderBy(categories.name)

  return activeCategories
}

/**
 * Get a single category by ID
 * Requirements: 3.7
 */
export async function getCategoryById(id: string): Promise<Category | null> {
  const { userId } = await auth()
  if (!userId) {
    throw new Error('Unauthorized')
  }

  const result = await db.select().from(categories).where(eq(categories.id, id)).limit(1)
  return result[0] || null
}

/**
 * Get category hierarchy (tree structure)
 * Requirements: 3.7
 */
export async function getCategoryTree(): Promise<CategoryNode[]> {
  const { userId } = await auth()
  if (!userId) {
    throw new Error('Unauthorized')
  }

  const allCategories = await getCategories()

  // Build tree structure
  const categoryMap = new Map<string, CategoryNode>()
  const rootCategories: CategoryNode[] = []

  // First pass: create nodes
  allCategories.forEach((category) => {
    categoryMap.set(category.id, {
      ...category,
      children: [],
    })
  })

  // Second pass: build hierarchy
  allCategories.forEach((category) => {
    const node = categoryMap.get(category.id)!
    if (category.parent_id) {
      const parent = categoryMap.get(category.parent_id)
      if (parent) {
        parent.children.push(node)
      } else {
        rootCategories.push(node)
      }
    } else {
      rootCategories.push(node)
    }
  })

  return rootCategories
}

export interface CategoryNode extends Category {
  children: CategoryNode[]
}

/**
 * Create a new category
 * Requirements: 3.7
 */
export async function createCategory(data: {
  name: string
  parent_id?: string | null
  active?: boolean
}): Promise<{ success: boolean; data?: Category; error?: string }> {
  try {
    const { userId } = await auth()
    if (!userId) {
      return { success: false, error: 'Unauthorized' }
    }

    // Validate input
    const validated = categorySchema.parse(data)

    // If parent_id is provided, verify it exists
    if (validated.parent_id) {
      const parent = await getCategoryById(validated.parent_id)
      if (!parent) {
        return { success: false, error: 'Parent category not found' }
      }
    }

    // Create category
    const newCategory: NewCategory = {
      name: validated.name,
      parent_id: validated.parent_id || null,
      active: validated.active !== undefined ? validated.active : true,
    }

    const result = await db.insert(categories).values(newCategory).returning()

    revalidatePath('/dashboard/categories')
    revalidatePath('/dashboard/products')
    return { success: true, data: result[0] }
  } catch (error) {
    console.error('Error creating category:', error)
    if (error instanceof Error) {
      return { success: false, error: error.message }
    }
    return { success: false, error: 'Failed to create category' }
  }
}

/**
 * Update an existing category
 * Requirements: 3.7
 */
export async function updateCategory(
  id: string,
  data: {
    name?: string
    parent_id?: string | null
    active?: boolean
  }
): Promise<{ success: boolean; data?: Category; error?: string }> {
  try {
    const { userId } = await auth()
    if (!userId) {
      return { success: false, error: 'Unauthorized' }
    }

    // Check if category exists
    const existing = await getCategoryById(id)
    if (!existing) {
      return { success: false, error: 'Category not found' }
    }

    // Validate input
    const validated = categorySchema.partial().parse(data)

    // If parent_id is being updated, verify it exists and prevent circular reference
    if (validated.parent_id !== undefined) {
      if (validated.parent_id === id) {
        return { success: false, error: 'Category cannot be its own parent' }
      }

      if (validated.parent_id) {
        const parent = await getCategoryById(validated.parent_id)
        if (!parent) {
          return { success: false, error: 'Parent category not found' }
        }

        // Check for circular reference
        const isCircular = await checkCircularReference(id, validated.parent_id)
        if (isCircular) {
          return {
            success: false,
            error: 'Cannot create circular category reference',
          }
        }
      }
    }

    // Update category
    const result = await db
      .update(categories)
      .set({
        ...validated,
        updated_at: new Date(),
      })
      .where(eq(categories.id, id))
      .returning()

    revalidatePath('/dashboard/categories')
    revalidatePath('/dashboard/products')
    return { success: true, data: result[0] }
  } catch (error) {
    console.error('Error updating category:', error)
    if (error instanceof Error) {
      return { success: false, error: error.message }
    }
    return { success: false, error: 'Failed to update category' }
  }
}

/**
 * Delete a category
 * Requirements: 3.7
 */
export async function deleteCategory(
  id: string
): Promise<{ success: boolean; error?: string }> {
  try {
    const { userId } = await auth()
    if (!userId) {
      return { success: false, error: 'Unauthorized' }
    }

    // Check if category exists
    const existing = await getCategoryById(id)
    if (!existing) {
      return { success: false, error: 'Category not found' }
    }

    // Check for child categories
    const children = await db
      .select()
      .from(categories)
      .where(eq(categories.parent_id, id))

    if (children.length > 0) {
      return {
        success: false,
        error: 'Cannot delete category with subcategories',
      }
    }

    // Delete category
    await db.delete(categories).where(eq(categories.id, id))

    revalidatePath('/dashboard/categories')
    revalidatePath('/dashboard/products')
    return { success: true }
  } catch (error) {
    console.error('Error deleting category:', error)
    if (error instanceof Error) {
      return { success: false, error: error.message }
    }
    return { success: false, error: 'Failed to delete category' }
  }
}

/**
 * Check for circular reference in category hierarchy
 */
async function checkCircularReference(
  categoryId: string,
  newParentId: string
): Promise<boolean> {
  let currentId: string | null = newParentId

  while (currentId) {
    if (currentId === categoryId) {
      return true // Circular reference detected
    }

    const category = await getCategoryById(currentId)
    if (!category) {
      break
    }

    currentId = category.parent_id
  }

  return false
}
