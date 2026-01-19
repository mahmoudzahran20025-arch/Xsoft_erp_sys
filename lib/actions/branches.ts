'use server'

import { db } from '@/lib/db'
import { branches, users, inventoryMovements, type Branch, type NewBranch } from '@/db/schema'
import { branchSchema } from '@/lib/validation/schemas'
import { eq, and, count } from 'drizzle-orm'
import { auth } from '@clerk/nextjs/server'
import { revalidatePath } from 'next/cache'

/**
 * Get all branches
 * Requirements: 2.1, 2.7
 */
export async function getBranches(): Promise<Branch[]> {
  const { userId } = await auth()
  if (!userId) {
    throw new Error('Unauthorized')
  }

  const allBranches = await db.select().from(branches).orderBy(branches.name)
  return allBranches
}

/**
 * Get a single branch by ID
 * Requirements: 2.1
 */
export async function getBranchById(id: string): Promise<Branch | null> {
  const { userId } = await auth()
  if (!userId) {
    throw new Error('Unauthorized')
  }

  const result = await db.select().from(branches).where(eq(branches.id, id)).limit(1)
  return result[0] || null
}

/**
 * Create a new branch
 * Requirements: 2.1, 2.2, 2.3, 2.4
 */
export async function createBranch(data: {
  code: string
  name: string
  status?: 'active' | 'inactive'
}): Promise<{ success: boolean; data?: Branch; error?: string }> {
  try {
    const { userId } = await auth()
    if (!userId) {
      return { success: false, error: 'Unauthorized' }
    }

    // Validate input
    const validated = branchSchema.parse(data)

    // Check for unique code (Requirement 2.2)
    const existing = await db
      .select()
      .from(branches)
      .where(eq(branches.code, validated.code))
      .limit(1)

    if (existing.length > 0) {
      return { success: false, error: 'Branch code already exists' }
    }

    // Create branch with default status 'active' (Requirement 2.4)
    const newBranch: NewBranch = {
      code: validated.code,
      name: validated.name,
      status: validated.status || 'active',
    }

    const result = await db.insert(branches).values(newBranch).returning()

    revalidatePath('/dashboard/branches')
    return { success: true, data: result[0] }
  } catch (error) {
    console.error('Error creating branch:', error)
    if (error instanceof Error) {
      return { success: false, error: error.message }
    }
    return { success: false, error: 'Failed to create branch' }
  }
}

/**
 * Update an existing branch
 * Requirements: 2.5
 */
export async function updateBranch(
  id: string,
  data: {
    code?: string
    name?: string
    status?: 'active' | 'inactive'
  }
): Promise<{ success: boolean; data?: Branch; error?: string }> {
  try {
    const { userId } = await auth()
    if (!userId) {
      return { success: false, error: 'Unauthorized' }
    }

    // Check if branch exists
    const existing = await getBranchById(id)
    if (!existing) {
      return { success: false, error: 'Branch not found' }
    }

    // If code is being updated, check for uniqueness
    if (data.code && data.code !== existing.code) {
      const codeExists = await db
        .select()
        .from(branches)
        .where(and(eq(branches.code, data.code), eq(branches.id, id)))
        .limit(1)

      if (codeExists.length > 0) {
        return { success: false, error: 'Branch code already exists' }
      }
    }

    // Validate input
    const validated = branchSchema.partial().parse(data)

    // Update branch
    const result = await db
      .update(branches)
      .set({
        ...validated,
        updated_at: new Date(),
      })
      .where(eq(branches.id, id))
      .returning()

    revalidatePath('/dashboard/branches')
    return { success: true, data: result[0] }
  } catch (error) {
    console.error('Error updating branch:', error)
    if (error instanceof Error) {
      return { success: false, error: error.message }
    }
    return { success: false, error: 'Failed to update branch' }
  }
}

/**
 * Delete a branch
 * Requirements: 2.6 - Prevent deletion of branches with associated data
 */
export async function deleteBranch(
  id: string
): Promise<{ success: boolean; error?: string }> {
  try {
    const { userId } = await auth()
    if (!userId) {
      return { success: false, error: 'Unauthorized' }
    }

    // Check if branch exists
    const existing = await getBranchById(id)
    if (!existing) {
      return { success: false, error: 'Branch not found' }
    }

    // Check for associated users
    const userCount = await db
      .select({ count: count() })
      .from(users)
      .where(eq(users.branch_id, id))

    if (userCount[0].count > 0) {
      return {
        success: false,
        error: 'Cannot delete branch with associated users',
      }
    }

    // Check for associated inventory movements
    const movementCount = await db
      .select({ count: count() })
      .from(inventoryMovements)
      .where(eq(inventoryMovements.branch_id, id))

    if (movementCount[0].count > 0) {
      return {
        success: false,
        error: 'Cannot delete branch with inventory movements',
      }
    }

    // Delete branch
    await db.delete(branches).where(eq(branches.id, id))

    revalidatePath('/dashboard/branches')
    return { success: true }
  } catch (error) {
    console.error('Error deleting branch:', error)
    if (error instanceof Error) {
      return { success: false, error: error.message }
    }
    return { success: false, error: 'Failed to delete branch' }
  }
}

/**
 * Get active branches for dropdown selection
 * Requirements: 2.3
 */
export async function getActiveBranches(): Promise<Branch[]> {
  const { userId } = await auth()
  if (!userId) {
    throw new Error('Unauthorized')
  }

  const activeBranches = await db
    .select()
    .from(branches)
    .where(eq(branches.status, 'active'))
    .orderBy(branches.name)

  return activeBranches
}
