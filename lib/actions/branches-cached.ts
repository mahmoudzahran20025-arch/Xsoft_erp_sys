'use server'

import { db } from '@/lib/db'
import { branches, type Branch } from '@/db/schema'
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
      const allBranches = await db.select().from(branches).orderBy(branches.name)
      return allBranches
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
