/**
 * Simple in-memory cache for database query results
 * This provides server-side caching for frequently accessed data
 */

interface CacheEntry<T> {
  data: T
  timestamp: number
  ttl: number
}

class DatabaseCache {
  private cache: Map<string, CacheEntry<any>>
  private cleanupInterval: NodeJS.Timeout | null = null

  constructor() {
    this.cache = new Map()
    this.startCleanup()
  }

  /**
   * Get cached data if it exists and is not expired
   */
  get<T>(key: string): T | null {
    const entry = this.cache.get(key)
    if (!entry) return null

    const now = Date.now()
    if (now - entry.timestamp > entry.ttl) {
      this.cache.delete(key)
      return null
    }

    return entry.data as T
  }

  /**
   * Set data in cache with TTL (time to live) in milliseconds
   */
  set<T>(key: string, data: T, ttl: number = 5 * 60 * 1000): void {
    this.cache.set(key, {
      data,
      timestamp: Date.now(),
      ttl,
    })
  }

  /**
   * Delete a specific cache entry
   */
  delete(key: string): void {
    this.cache.delete(key)
  }

  /**
   * Delete all cache entries matching a pattern
   */
  deletePattern(pattern: string): void {
    const regex = new RegExp(pattern)
    for (const key of this.cache.keys()) {
      if (regex.test(key)) {
        this.cache.delete(key)
      }
    }
  }

  /**
   * Clear all cache entries
   */
  clear(): void {
    this.cache.clear()
  }

  /**
   * Get cache statistics
   */
  getStats() {
    return {
      size: this.cache.size,
      keys: Array.from(this.cache.keys()),
    }
  }

  /**
   * Start periodic cleanup of expired entries
   */
  private startCleanup(): void {
    // Clean up expired entries every 5 minutes
    this.cleanupInterval = setInterval(() => {
      const now = Date.now()
      for (const [key, entry] of this.cache.entries()) {
        if (now - entry.timestamp > entry.ttl) {
          this.cache.delete(key)
        }
      }
    }, 5 * 60 * 1000)
  }

  /**
   * Stop cleanup interval (useful for testing)
   */
  stopCleanup(): void {
    if (this.cleanupInterval) {
      clearInterval(this.cleanupInterval)
      this.cleanupInterval = null
    }
  }
}

// Singleton instance
export const dbCache = new DatabaseCache()

/**
 * Helper function to wrap database queries with caching
 */
export async function withCache<T>(
  key: string,
  queryFn: () => Promise<T>,
  ttl: number = 5 * 60 * 1000
): Promise<T> {
  // Try to get from cache first
  const cached = dbCache.get<T>(key)
  if (cached !== null) {
    return cached
  }

  // Execute query and cache result
  const result = await queryFn()
  dbCache.set(key, result, ttl)
  return result
}

/**
 * Cache key builders for common queries
 */
export const cacheKeys = {
  inventoryBalance: (productId: string, branchId: string) =>
    `inventory:balance:${productId}:${branchId}`,
  
  productList: (filters?: Record<string, any>) =>
    `products:list:${JSON.stringify(filters || {})}`,
  
  branchList: () => 'branches:list',
  
  categoryTree: () => 'categories:tree',
  
  currentInventoryBalances: (branchId?: string) =>
    `inventory:balances:${branchId || 'all'}`,
  
  salesReport: (filters: Record<string, any>) =>
    `reports:sales:${JSON.stringify(filters)}`,
  
  kpis: () => 'reports:kpis',
  
  settings: () => 'settings:all',
}
