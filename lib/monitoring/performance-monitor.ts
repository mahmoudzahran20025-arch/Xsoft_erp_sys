/**
 * Performance Monitoring Service
 * Track and report performance metrics for optimization
 */

export interface PerformanceMetric {
  name: string
  duration: number
  timestamp: Date
  metadata?: Record<string, any>
}

export interface DatabaseQueryMetric {
  query: string
  duration: number
  timestamp: Date
  success: boolean
  rowCount?: number
}

class PerformanceMonitor {
  private metrics: PerformanceMetric[] = []
  private queryMetrics: DatabaseQueryMetric[] = []
  private isEnabled: boolean

  constructor() {
    this.isEnabled =
      process.env.ENABLE_PERFORMANCE_MONITORING === 'true' ||
      process.env.NODE_ENV === 'production'
  }

  /**
   * Start timing an operation
   */
  startTimer(name: string): () => void {
    if (!this.isEnabled) {
      return () => {} // No-op in development
    }

    const startTime = performance.now()

    return (metadata?: Record<string, any>) => {
      const duration = performance.now() - startTime
      this.recordMetric(name, duration, metadata)
    }
  }

  /**
   * Record a performance metric
   */
  recordMetric(
    name: string,
    duration: number,
    metadata?: Record<string, any>
  ): void {
    if (!this.isEnabled) return

    const metric: PerformanceMetric = {
      name,
      duration,
      timestamp: new Date(),
      metadata,
    }

    this.metrics.push(metric)

    // Log slow operations
    if (duration > 1000) {
      console.warn(`Slow operation detected: ${name} took ${duration}ms`)
    }

    // Send to monitoring service in production
    if (process.env.NODE_ENV === 'production') {
      this.sendToMonitoringService(metric)
    }
  }

  /**
   * Track database query performance
   */
  trackQuery(
    query: string,
    duration: number,
    success: boolean,
    rowCount?: number
  ): void {
    if (!this.isEnabled) return

    const metric: DatabaseQueryMetric = {
      query: this.sanitizeQuery(query),
      duration,
      timestamp: new Date(),
      success,
      rowCount,
    }

    this.queryMetrics.push(metric)

    // Log slow queries
    if (duration > 500) {
      console.warn(`Slow query detected: ${query} took ${duration}ms`)
    }
  }

  /**
   * Sanitize query to remove sensitive data
   */
  private sanitizeQuery(query: string): string {
    // Remove actual values, keep structure
    return query
      .replace(/VALUES\s*\([^)]+\)/gi, 'VALUES (...)')
      .replace(/'[^']*'/g, "'***'")
      .substring(0, 200) // Limit length
  }

  /**
   * Send metric to monitoring service
   */
  private async sendToMonitoringService(
    metric: PerformanceMetric
  ): Promise<void> {
    try {
      if (typeof fetch !== 'undefined') {
        await fetch('/api/monitoring/performance', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(metric),
        }).catch((err) => {
          console.error('Failed to send performance metric:', err)
        })
      }
    } catch (err) {
      console.error('Error in sendToMonitoringService:', err)
    }
  }

  /**
   * Get performance statistics
   */
  getStats(): {
    totalMetrics: number
    averageDuration: number
    slowestOperations: PerformanceMetric[]
    queryStats: {
      total: number
      averageDuration: number
      slowestQueries: DatabaseQueryMetric[]
    }
  } {
    const totalDuration = this.metrics.reduce(
      (sum, m) => sum + m.duration,
      0
    )
    const averageDuration =
      this.metrics.length > 0 ? totalDuration / this.metrics.length : 0

    const slowestOperations = [...this.metrics]
      .sort((a, b) => b.duration - a.duration)
      .slice(0, 10)

    const totalQueryDuration = this.queryMetrics.reduce(
      (sum, q) => sum + q.duration,
      0
    )
    const averageQueryDuration =
      this.queryMetrics.length > 0
        ? totalQueryDuration / this.queryMetrics.length
        : 0

    const slowestQueries = [...this.queryMetrics]
      .sort((a, b) => b.duration - a.duration)
      .slice(0, 10)

    return {
      totalMetrics: this.metrics.length,
      averageDuration,
      slowestOperations,
      queryStats: {
        total: this.queryMetrics.length,
        averageDuration: averageQueryDuration,
        slowestQueries,
      },
    }
  }

  /**
   * Clear all metrics
   */
  clearMetrics(): void {
    this.metrics = []
    this.queryMetrics = []
  }

  /**
   * Get recent metrics
   */
  getRecentMetrics(limit: number = 20): PerformanceMetric[] {
    return this.metrics.slice(-limit)
  }
}

// Singleton instance
export const performanceMonitor = new PerformanceMonitor()

/**
 * Decorator for tracking function performance
 */
export function trackPerformance(name?: string) {
  return function (
    target: any,
    propertyKey: string,
    descriptor: PropertyDescriptor
  ) {
    const originalMethod = descriptor.value
    const metricName = name || `${target.constructor.name}.${propertyKey}`

    descriptor.value = async function (...args: any[]) {
      const endTimer = performanceMonitor.startTimer(metricName)
      try {
        const result = await originalMethod.apply(this, args)
        endTimer({ success: true })
        return result
      } catch (error) {
        endTimer({ success: false, error: String(error) })
        throw error
      }
    }

    return descriptor
  }
}

/**
 * Helper to track async operations
 */
export async function trackAsync<T>(
  name: string,
  operation: () => Promise<T>,
  metadata?: Record<string, any>
): Promise<T> {
  const endTimer = performanceMonitor.startTimer(name)
  try {
    const result = await operation()
    endTimer({ ...metadata, success: true })
    return result
  } catch (error) {
    endTimer({ ...metadata, success: false, error: String(error) })
    throw error
  }
}
