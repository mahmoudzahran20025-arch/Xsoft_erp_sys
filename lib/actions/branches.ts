'use server'

import { api } from '@/lib/api-client'
import { auth } from '@clerk/nextjs/server'
import { revalidatePath } from 'next/cache'
import { shouldSkipAuth, DEV_MOCK_USER } from '@/lib/config'

// ============================================================================
// Types
// ============================================================================

export interface Branch {
  id: string
  code: string
  name: string
  status: 'active' | 'inactive'
  created_at: string
  updated_at: string
}

export interface CreateBranchData {
  code: string
  name: string
  status?: 'active' | 'inactive'
}

export interface UpdateBranchData {
  code?: string
  name?: string
  status?: 'active' | 'inactive'
}

// ============================================================================
// Auth Helper
// ============================================================================

/**
 * Get user ID respecting dev mode bypass
 */
async function getServerUserId(): Promise<string | null> {
  if (shouldSkipAuth()) {
    return DEV_MOCK_USER.clerk_id
  }
  const { userId } = await auth()
  return userId
}

// ============================================================================
// Branch Functions
// ============================================================================

/**
 * Get all branches
 */
export async function getBranches(): Promise<{ success: boolean; data?: Branch[]; error?: string }> {
  try {
    const userId = await getServerUserId()
    if (!userId) {
      return { success: false, error: 'Unauthorized' }
    }

    const response = await api.get('/api/branches')

    if (!response.success) {
      throw new Error(response.error?.message || 'Failed to fetch branches')
    }

    return { success: true, data: response.data }
  } catch (error) {
    console.error('Error fetching branches:', error)
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to fetch branches',
    }
  }
}

/**
 * Get branch by ID
 */
export async function getBranchById(
  branchId: string
): Promise<{ success: boolean; data?: Branch; error?: string }> {
  try {
    const userId = await getServerUserId()
    if (!userId) {
      return { success: false, error: 'Unauthorized' }
    }

    const response = await api.get(`/api/branches/${branchId}`)

    if (!response.success) {
      throw new Error(response.error?.message || 'Failed to fetch branch')
    }

    return { success: true, data: response.data }
  } catch (error) {
    console.error('Error fetching branch:', error)
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to fetch branch',
    }
  }
}

/**
 * Create new branch
 */
export async function createBranch(
  data: CreateBranchData
): Promise<{ success: boolean; data?: Branch; error?: string }> {
  try {
    const userId = await getServerUserId()
    if (!userId) {
      return { success: false, error: 'Unauthorized' }
    }

    const response = await api.post('/api/branches', data)

    if (!response.success) {
      throw new Error(response.error?.message || 'Failed to create branch')
    }

    revalidatePath('/dashboard/branches')

    return { success: true, data: response.data }
  } catch (error) {
    console.error('Error creating branch:', error)
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to create branch',
    }
  }
}

/**
 * Update branch
 */
export async function updateBranch(
  branchId: string,
  data: UpdateBranchData
): Promise<{ success: boolean; data?: Branch; error?: string }> {
  try {
    const userId = await getServerUserId()
    if (!userId) {
      return { success: false, error: 'Unauthorized' }
    }

    const response = await api.put(`/api/branches/${branchId}`, data)

    if (!response.success) {
      throw new Error(response.error?.message || 'Failed to update branch')
    }

    revalidatePath('/dashboard/branches')

    return { success: true, data: response.data }
  } catch (error) {
    console.error('Error updating branch:', error)
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to update branch',
    }
  }
}

/**
 * Delete branch
 */
export async function deleteBranch(
  branchId: string
): Promise<{ success: boolean; error?: string }> {
  try {
    const userId = await getServerUserId()
    if (!userId) {
      return { success: false, error: 'Unauthorized' }
    }

    const response = await api.delete(`/api/branches/${branchId}`)

    if (!response.success) {
      throw new Error(response.error?.message || 'Failed to delete branch')
    }

    revalidatePath('/dashboard/branches')

    return { success: true }
  } catch (error) {
    console.error('Error deleting branch:', error)
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to delete branch',
    }
  }
}
