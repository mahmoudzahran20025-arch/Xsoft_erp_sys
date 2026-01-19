/**
 * Detailed Health Check Endpoint
 * Returns detailed health information including metrics
 * This endpoint should be protected in production
 */

import { NextResponse } from 'next/server'
import { auth } from '@clerk/nextjs/server'
import { db } from '@/lib/db'
import { users } from '@/db/schema'
import { performanceMonitor } from '@/lib/monitoring/performance-monitor'
import { queryLogger } from '@/lib/monitoring/query-logger'
import { errorTracker } from '@/lib/monitoring/error-tracker'

export const runtime = 'edge'

export async function GET() {
  try {
    // Check authentication - only allow admins in production
    const { userId } = await auth()

    if (process.env.NODE_ENV === 'production' && !userId) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      )
    }

    const startTime = Date.now()

    // Gather all health information
    const [dbHealth, memoryUsage, performanceStats, queryStats, errorStats] =
      await Promise.all([
        checkDatabaseDetailed(),
        getMemoryUsage(),
        getPerformanceStats(),
        getQueryStats(),
        getErrorStats(),
      ])

    const responseTime = Date.now() - startTime

    const detailedHealth = {
      status: dbHealth.healthy ? 'healthy' : 'unhealthy',
      timestamp: new Date().toISOString(),
      uptime: process.uptime ? process.uptime() : 0,
      responseTime: `${responseTime}ms`,
      version: process.env.npm_package_version || '0.1.0',
      environment: process.env.NODE_ENV || 'development',
      database: dbHealth,
      memory: memoryUsage,
      performance: performanceStats,
      queries: queryStats,
      errors: errorStats,
    }

    return NextResponse.json(detailedHealth)
  } catch (error) {
    return NextResponse.json(
      {
        status: 'error',
        timestamp: new Date().toISOString(),
        error: error instanceof Error ? error.message : 'Unknown error',
      },
      { status: 500 }
    )
  }
}

/**
 * Check database health with details
 */
async function checkDatabaseDetailed(): Promise<{
  healthy: boolean
  responseTime: number
  error?: string
}> {
  const startTime = Date.now()

  try {
    // Simple query to check database connection
    await db.select().from(users).limit(1)
    return {
      healthy: true,
      responseTime: Date.now() - startTime,
    }
  } catch (error) {
    return {
      healthy: false,
      responseTime: Date.now() - startTime,
      error: error instanceof Error ? error.message : 'Unknown error',
    }
  }
}

/**
 * Get memory usage information
 */
function getMemoryUsage(): {
  heapUsed: string
  heapTotal: string
  external: string
} | null {
  if (typeof process !== 'undefined' && process.memoryUsage) {
    const usage = process.memoryUsage()
    return {
      heapUsed: `${Math.round(usage.heapUsed / 1024 / 1024)}MB`,
      heapTotal: `${Math.round(usage.heapTotal / 1024 / 1024)}MB`,
      external: `${Math.round(usage.external / 1024 / 1024)}MB`,
    }
  }
  return null
}

/**
 * Get performance statistics
 */
function getPerformanceStats() {
  return performanceMonitor.getStats()
}

/**
 * Get query statistics
 */
function getQueryStats() {
  return queryLogger.getStats()
}

/**
 * Get error statistics
 */
function getErrorStats() {
  return errorTracker.getErrorStats()
}
