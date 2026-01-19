# Caching Strategy

This directory contains the caching implementation for the Inventory ERP System, addressing Requirements 17.4 and 17.5 for performance optimization.

## Overview

The system implements a three-tier caching strategy:

1. **Edge Caching** - Cloudflare Workers cache at the edge
2. **Client-Side Caching** - React Query for browser caching
3. **Server-Side Caching** - In-memory cache for database queries

## Components

### 1. React Query Provider (`query-provider.tsx`)

Client-side caching using TanStack React Query with optimized defaults:

- **Stale Time**: 5 minutes (data considered fresh)
- **GC Time**: 10 minutes (unused data kept in memory)
- **Refetch on Window Focus**: Enabled for real-time updates
- **Retry**: 1 attempt for failed requests

**Usage:**
```tsx
// Already wrapped in app/layout.tsx
import { QueryProvider } from '@/lib/providers/query-provider'
```

### 2. Query Keys (`query-keys.ts`)

Centralized query keys for consistent cache management:

```typescript
import { queryKeys } from '@/lib/cache/query-keys'

// Use in React Query hooks
const { data } = useQuery({
  queryKey: queryKeys.products.list({ category: 'food' }),
  queryFn: () => getProducts({ category: 'food' })
})
```

### 3. Cache Configuration (`cache-config.ts`)

Predefined cache durations based on data volatility:

- **Static**: 1 hour (rarely changing data)
- **Semi-Static**: 15 minutes (branches, categories, products)
- **Dynamic**: 5 minutes (inventory, sales)
- **Real-time**: 1 minute (notifications, active shifts)
- **Reports**: 10 minutes (analytics data)

**Usage:**
```typescript
import { getCacheConfig } from '@/lib/cache/cache-config'

const config = getCacheConfig('semiStatic')
// { staleTime: 900000, gcTime: 1800000 }
```

### 4. Database Cache (`db-cache.ts`)

Server-side in-memory cache for database query results:

```typescript
import { withCache, cacheKeys } from '@/lib/cache/db-cache'

// Wrap database queries with caching
const branches = await withCache(
  cacheKeys.branchList(),
  async () => db.select().from(branches),
  15 * 60 * 1000 // 15 minutes TTL
)
```

### 5. Custom Hook (`use-cached-query.ts`)

Simplified hook with predefined cache configurations:

```typescript
import { useCachedQuery } from '@/lib/hooks/use-cached-query'
import { queryKeys } from '@/lib/cache/query-keys'

function ProductList() {
  const { data, isLoading } = useCachedQuery(
    queryKeys.products.list(),
    () => getProducts(),
    'semiStatic' // Cache type
  )
}
```

## Cache Invalidation

### Client-Side (React Query)

```typescript
import { useQueryClient } from '@tanstack/react-query'
import { queryKeys } from '@/lib/cache/query-keys'

const queryClient = useQueryClient()

// Invalidate specific query
queryClient.invalidateQueries({ queryKey: queryKeys.products.all })

// Invalidate and refetch
queryClient.invalidateQueries({ 
  queryKey: queryKeys.products.list(),
  refetchType: 'active'
})
```

### Server-Side (Database Cache)

```typescript
import { dbCache } from '@/lib/cache/db-cache'

// Delete specific key
dbCache.delete('products:list')

// Delete by pattern
dbCache.deletePattern('products:')

// Clear all
dbCache.clear()
```

### Edge Cache (Cloudflare)

Edge caching is configured in `next.config.js` with cache headers:

```javascript
headers: [
  {
    key: 'Cache-Control',
    value: 'public, s-maxage=300, stale-while-revalidate=600',
  },
]
```

## Best Practices

### 1. Choose the Right Cache Type

- **Static**: System settings, configuration
- **Semi-Static**: Master data (branches, products, categories)
- **Dynamic**: Transactional data (inventory, sales)
- **Real-time**: User-specific data (notifications, active shifts)
- **Reports**: Aggregated analytics

### 2. Invalidate on Mutations

Always invalidate relevant caches after data mutations:

```typescript
// After creating a product
await createProduct(data)
queryClient.invalidateQueries({ queryKey: queryKeys.products.all })
dbCache.deletePattern('products:')
```

### 3. Use Optimistic Updates

For better UX, update the cache optimistically:

```typescript
const mutation = useMutation({
  mutationFn: updateProduct,
  onMutate: async (newProduct) => {
    // Cancel outgoing refetches
    await queryClient.cancelQueries({ queryKey: queryKeys.products.detail(id) })
    
    // Snapshot previous value
    const previous = queryClient.getQueryData(queryKeys.products.detail(id))
    
    // Optimistically update
    queryClient.setQueryData(queryKeys.products.detail(id), newProduct)
    
    return { previous }
  },
  onError: (err, newProduct, context) => {
    // Rollback on error
    queryClient.setQueryData(queryKeys.products.detail(id), context?.previous)
  },
})
```

### 4. Prefetch Data

Prefetch data for better perceived performance:

```typescript
const queryClient = useQueryClient()

// Prefetch on hover
const handleMouseEnter = () => {
  queryClient.prefetchQuery({
    queryKey: queryKeys.products.detail(id),
    queryFn: () => getProductById(id),
  })
}
```

## Performance Metrics

Expected improvements with caching:

- **Dashboard Load Time**: < 2 seconds (Requirement 17.1)
- **Grid Views**: < 3 seconds for 1000 rows (Requirement 17.2)
- **API Response Time**: 50-80% reduction for cached queries
- **Database Load**: 60-70% reduction in query volume

## Monitoring

Monitor cache effectiveness:

```typescript
import { dbCache } from '@/lib/cache/db-cache'

// Get cache statistics
const stats = dbCache.getStats()
console.log('Cache size:', stats.size)
console.log('Cached keys:', stats.keys)
```

## Future Enhancements

1. **Redis Integration**: Replace in-memory cache with Redis for distributed caching
2. **Cache Warming**: Pre-populate cache on application start
3. **Smart Invalidation**: Use database triggers for automatic cache invalidation
4. **Cache Analytics**: Track hit/miss rates and optimize TTLs
5. **Compression**: Compress large cached values to reduce memory usage
