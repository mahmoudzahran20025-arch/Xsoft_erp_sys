import { useQuery, UseQueryOptions } from '@tanstack/react-query'
import { getCacheConfig } from '@/lib/cache/cache-config'

/**
 * Custom hook for queries with predefined cache configuration
 */
export function useCachedQuery<TData, TError = Error>(
  queryKey: readonly unknown[],
  queryFn: () => Promise<TData>,
  cacheType: 'static' | 'semiStatic' | 'dynamic' | 'realtime' | 'reports' = 'dynamic',
  options?: Omit<UseQueryOptions<TData, TError>, 'queryKey' | 'queryFn'>
) {
  const cacheConfig = getCacheConfig(cacheType)

  return useQuery<TData, TError>({
    queryKey,
    queryFn,
    staleTime: cacheConfig.staleTime,
    gcTime: cacheConfig.gcTime,
    ...options,
  })
}
