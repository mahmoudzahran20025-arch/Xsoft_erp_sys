/**
 * Database Query Logger
 * Log and monitor database queries for performance optimization
 */

import { performanceMonitor } from './performance-monitor'

export interface QueryLog {
  query: string
  params?: any[]
  duration: number
  timestamp: Date
  success: boolean
  error?: string
  rowCount?: number
  userId?: string
  action?: string
}

class QueryLogger {
  private logs: QueryLog[] = []
  private isEnabled: boolean
  private maxLogs: number = 1000

  constructor() {
    this.isEnabled =
      process.env.NODE_ENV === 'production' ||
      process.env.ENABLE_QUERY_LOGGING === 'true'
  }

  /**
   * Log a database query
   */
  logQuery(log: QueryLog): void {
    if (!this.isEnabled) return

    // Add to local logs
    this.logs.push(log)

    // Maintain max logs limit
    if (this.logs.length > this.maxLogs) {
      this.logs.shift()
    }

    // Track performance
    performanceMonitor.trackQuery(
      log.query,
      log.duration,
      log.success,
      log.rowCount
    )

    // Log slow queries
    if (log.duration > 500) {
      console.warn('Slow query detected:', {
        query: this.sanitizeQuery(log.query),
        duration: log.duration,
        rowCount: log.rowCount,
      })
    }

    // Log failed queries
    if (!log.success) {
      console.error('Query failed:', {
        query: this.sanitizeQuery(log.query),
        error: log.error,
      })
    }
  }

  /**
   * Wrap a database query with logging
   */
  async wrapQuery<T>(
    query: string,
    executor: () => Promise<T>,
    context?: { userId?: string; action?: string }
  ): Promise<T> {
    const startTime = performance.now()
    const timestamp = new Date()

    try {
      const result = await executor()
      const duration = performance.now() - startTime

      // Determine row count if result is an array
      const rowCount = Array.isArray(result) ? result.length : undefined

      this.logQuery({
        query,
        duration,
        timestamp,
        success: true,
        rowCount,
        userId: context?.userId,
        action: context?.action,
      })

      return result
    } catch (error) {
      const duration = performance.now() - startTime

      this.logQuery({
        query,
        duration,
        timestamp,
        success: false,
        error: error instanceof Error ? error.message : String(error),
        userId: context?.userId,
        action: context?.action,
      })

      throw error
    }
  }

  /**
   * Sanitize query to remove sensitive data
   */
  private sanitizeQuery(query: string): string {
    return query
      .replace(/VALUES\s*\([^)]+\)/gi, 'VALUES (...)')
      .replace(/'[^']*'/g, "'***'")
      .substring(0, 300)
  }

  /**
   * Get query statistics
   */
  getStats(): {
    total: number
    successful: number
    failed: number
    averageDuration: number
    slowQueries: QueryLog[]
    failedQueries: QueryLog[]
  } {
    const successful = this.logs.filter((log) => log.success).length
    const failed = this.logs.filter((log) => !log.success).length

    const totalDuration = this.logs.reduce((sum, log) => sum + log.duration, 0)
    const averageDuration =
      this.logs.length > 0 ? totalDuration / this.logs.length : 0

    const slowQueries = [...this.logs]
      .filter((log) => log.duration > 500)
      .sort((a, b) => b.duration - a.duration)
      .slice(0, 10)

    const failedQueries = this.logs
      .filter((log) => !log.success)
      .slice(-10)

    return {
      total: this.logs.length,
      successful,
      failed,
      averageDuration,
      slowQueries,
      failedQueries,
    }
  }

  /**
   * Get recent queries
   */
  getRecentQueries(limit: number = 20): QueryLog[] {
    return this.logs.slice(-limit)
  }

  /**
   * Clear query logs
   */
  clearLogs(): void {
    this.logs = []
  }

  /**
   * Export logs for analysis
   */
  exportLogs(): QueryLog[] {
    return [...this.logs]
  }
}

// Singleton instance
export const queryLogger = new QueryLogger()
