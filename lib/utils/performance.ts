/**
 * Performance monitoring utilities
 * Requirements: 17.1, 17.2, 17.9
 */

/**
 * Measure component render time
 */
export function measureRenderTime(componentName: string) {
  if (typeof window === 'undefined') return

  const startMark = `${componentName}-render-start`
  const endMark = `${componentName}-render-end`
  const measureName = `${componentName}-render`

  performance.mark(startMark)

  return () => {
    performance.mark(endMark)
    performance.measure(measureName, startMark, endMark)

    const measure = performance.getEntriesByName(measureName)[0]
    if (measure && process.env.NODE_ENV === 'development') {
      console.log(`[Performance] ${componentName} rendered in ${measure.duration.toFixed(2)}ms`)
    }

    // Clean up marks
    performance.clearMarks(startMark)
    performance.clearMarks(endMark)
    performance.clearMeasures(measureName)
  }
}

/**
 * Measure async operation time
 */
export async function measureAsync<T>(
  operationName: string,
  operation: () => Promise<T>
): Promise<T> {
  const startTime = performance.now()

  try {
    const result = await operation()
    const duration = performance.now() - startTime

    if (process.env.NODE_ENV === 'development') {
      console.log(`[Performance] ${operationName} completed in ${duration.toFixed(2)}ms`)
    }

    return result
  } catch (error) {
    const duration = performance.now() - startTime
    if (process.env.NODE_ENV === 'development') {
      console.error(`[Performance] ${operationName} failed after ${duration.toFixed(2)}ms`)
    }
    throw error
  }
}

/**
 * Debounce function for performance optimization
 */
export function debounce<T extends (...args: any[]) => any>(
  func: T,
  wait: number
): (...args: Parameters<T>) => void {
  let timeout: NodeJS.Timeout | null = null

  return function executedFunction(...args: Parameters<T>) {
    const later = () => {
      timeout = null
      func(...args)
    }

    if (timeout) {
      clearTimeout(timeout)
    }
    timeout = setTimeout(later, wait)
  }
}

/**
 * Throttle function for performance optimization
 */
export function throttle<T extends (...args: any[]) => any>(
  func: T,
  limit: number
): (...args: Parameters<T>) => void {
  let inThrottle: boolean = false

  return function executedFunction(...args: Parameters<T>) {
    if (!inThrottle) {
      func(...args)
      inThrottle = true
      setTimeout(() => {
        inThrottle = false
      }, limit)
    }
  }
}

/**
 * Memoize expensive computations
 */
export function memoize<T extends (...args: any[]) => any>(
  func: T,
  resolver?: (...args: Parameters<T>) => string
): T {
  const cache = new Map<string, ReturnType<T>>()

  return ((...args: Parameters<T>) => {
    const key = resolver ? resolver(...args) : JSON.stringify(args)

    if (cache.has(key)) {
      return cache.get(key)!
    }

    const result = func(...args)
    cache.set(key, result)
    return result
  }) as T
}

/**
 * Get Web Vitals metrics
 */
export function reportWebVitals(metric: {
  id: string
  name: string
  value: number
  label: 'web-vital' | 'custom'
}) {
  if (process.env.NODE_ENV === 'development') {
    console.log(`[Web Vitals] ${metric.name}:`, metric.value)
  }

  // Send to analytics service in production
  if (process.env.NODE_ENV === 'production') {
    // TODO: Send to analytics service
    // Example: sendToAnalytics(metric)
  }
}

/**
 * Check if operation is taking too long and show loading indicator
 */
export function withLoadingIndicator<T>(
  operation: () => Promise<T>,
  threshold: number = 500
): Promise<T> {
  let showLoading = false
  let loadingTimeout: NodeJS.Timeout

  loadingTimeout = setTimeout(() => {
    showLoading = true
    // Trigger loading indicator
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('show-loading'))
    }
  }, threshold)

  return operation().finally(() => {
    clearTimeout(loadingTimeout)
    if (showLoading && typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('hide-loading'))
    }
  })
}

/**
 * Batch multiple operations to reduce re-renders
 */
export function batchUpdates<T>(
  operations: Array<() => T>
): T[] {
  const results: T[] = []

  // Use React's batching in React 18+
  if (typeof window !== 'undefined' && 'startTransition' in React) {
    React.startTransition(() => {
      for (const operation of operations) {
        results.push(operation())
      }
    })
  } else {
    // Fallback for older React versions
    for (const operation of operations) {
      results.push(operation())
    }
  }

  return results
}

/**
 * Lazy load data in chunks for better performance
 */
export async function loadInChunks<T>(
  items: T[],
  chunkSize: number = 50,
  onChunkLoaded?: (chunk: T[], index: number) => void
): Promise<T[]> {
  const chunks: T[][] = []

  for (let i = 0; i < items.length; i += chunkSize) {
    const chunk = items.slice(i, i + chunkSize)
    chunks.push(chunk)

    if (onChunkLoaded) {
      // Allow UI to update between chunks
      await new Promise((resolve) => setTimeout(resolve, 0))
      onChunkLoaded(chunk, Math.floor(i / chunkSize))
    }
  }

  return items
}

/**
 * Check if device has good performance capabilities
 */
export function hasGoodPerformance(): boolean {
  if (typeof window === 'undefined') return true

  // Check for hardware concurrency (CPU cores)
  const cores = navigator.hardwareConcurrency || 2
  if (cores < 4) return false

  // Check for device memory (if available)
  const memory = (navigator as any).deviceMemory
  if (memory && memory < 4) return false

  // Check for connection speed (if available)
  const connection = (navigator as any).connection
  if (connection) {
    const effectiveType = connection.effectiveType
    if (effectiveType === 'slow-2g' || effectiveType === '2g') {
      return false
    }
  }

  return true
}

/**
 * Optimize images based on device capabilities
 */
export function getOptimalImageSize(): 'small' | 'medium' | 'large' {
  if (typeof window === 'undefined') return 'medium'

  const width = window.innerWidth
  const dpr = window.devicePixelRatio || 1
  const hasGoodPerf = hasGoodPerformance()

  if (width < 640 || !hasGoodPerf) return 'small'
  if (width < 1024 || dpr < 2) return 'medium'
  return 'large'
}

// Import React for startTransition
import * as React from 'react'
