'use server'

import { api } from '@/lib/api-client'
import type { Branch } from '@/db/schema'
import { auth } from '@clerk/nextjs/server'
import { withCache, cacheKeys, dbCache } from '@/lib/cache/db-cache'
import { revalidatePath } from 'next/cache'

/**
 * Get all branches with caching
 * Requirements: 2.1, 2.7, 17.4, 17.5
 * 
 * This version uses server-side caching to reduce database queries
 * Cache TTL: 15 minutes (semi-static data)
 */
export async function getBranchesCached(): Promise<Branch[]> {
  const { userId } = await auth()
  if (!userId) {
    throw new Error('Unauthorized')
  }

  return withCache(
    cacheKeys.branchList(),
    async () => {
      const response = await api.get('/api/branches')
      return (response as any).data || (response as any).branches || []
    },
    15 * 60 * 1000 // 15 minutes
  )
}

/**
 * Invalidate branches cache
 * Call this after creating, updating, or deleting branches
 */
export function invalidateBranchesCache() {
  dbCache.deletePattern('branches:')
  revalidatePath('/dashboard/branches')
}
