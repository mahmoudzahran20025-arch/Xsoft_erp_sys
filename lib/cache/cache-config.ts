/**
 * Cache configuration for different data types
 * Defines stale times and cache times based on data volatility
 */

export const cacheConfig = {
  // Static/rarely changing data - cache for 1 hour
  static: {
    staleTime: 60 * 60 * 1000, // 1 hour
    gcTime: 2 * 60 * 60 * 1000, // 2 hours
  },

  // Semi-static data (branches, categories, products) - cache for 15 minutes
  semiStatic: {
    staleTime: 15 * 60 * 1000, // 15 minutes
    gcTime: 30 * 60 * 1000, // 30 minutes
  },

  // Dynamic data (inventory, sales) - cache for 5 minutes
  dynamic: {
    staleTime: 5 * 60 * 1000, // 5 minutes
    gcTime: 10 * 60 * 1000, // 10 minutes
  },

  // Real-time data (notifications, active shifts) - cache for 1 minute
  realtime: {
    staleTime: 1 * 60 * 1000, // 1 minute
    gcTime: 2 * 60 * 1000, // 2 minutes
  },

  // Reports and analytics - cache for 10 minutes
  reports: {
    staleTime: 10 * 60 * 1000, // 10 minutes
    gcTime: 20 * 60 * 1000, // 20 minutes
  },
} as const

/**
 * Get cache configuration for a specific data type
 */
export function getCacheConfig(type: keyof typeof cacheConfig) {
  return cacheConfig[type]
}

/**
 * Cache tags for edge caching with Cloudflare Workers
 * These can be used to invalidate specific cache entries
 */
export const cacheTags = {
  branches: 'branches',
  products: 'products',
  categories: 'categories',
  inventory: 'inventory',
  snapshots: 'snapshots',
  documents: 'documents',
  sales: 'sales',
  shifts: 'shifts',
  attendance: 'attendance',
  tasks: 'tasks',
  notifications: 'notifications',
  auditLogs: 'audit-logs',
  reports: 'reports',
  settings: 'settings',
  users: 'users',
} as const

/**
 * Edge cache configuration for Cloudflare Workers
 * These headers control caching at the edge
 */
export function getEdgeCacheHeaders(
  tag: keyof typeof cacheTags,
  maxAge: number = 300 // 5 minutes default
) {
  return {
    'Cache-Control': `public, s-maxage=${maxAge}, stale-while-revalidate=${maxAge * 2}`,
    'Cache-Tag': cacheTags[tag],
  }
}
