/**
 * Health Check Endpoint
 * Returns the health status of the application
 */

import { NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { users } from '@/db/schema'

export const runtime = 'edge'

export async function GET() {
  const startTime = Date.now()

  try {
    // Check database connectivity
    const dbHealthy = await checkDatabase()

    // Check environment variables
    const envHealthy = checkEnvironment()

    // Calculate response time
    const responseTime = Date.now() - startTime

    const health = {
      status: dbHealthy && envHealthy ? 'healthy' : 'unhealthy',
      timestamp: new Date().toISOString(),
      uptime: process.uptime ? process.uptime() : 0,
      responseTime: `${responseTime}ms`,
      checks: {
        database: dbHealthy ? 'ok' : 'error',
        environment: envHealthy ? 'ok' : 'error',
      },
      version: process.env.npm_package_version || '0.1.0',
      environment: process.env.NODE_ENV || 'development',
    }

    const statusCode = health.status === 'healthy' ? 200 : 503

    return NextResponse.json(health, { status: statusCode })
  } catch (error) {
    return NextResponse.json(
      {
        status: 'unhealthy',
        timestamp: new Date().toISOString(),
        error: error instanceof Error ? error.message : 'Unknown error',
      },
      { status: 503 }
    )
  }
}

/**
 * Check database connectivity
 */
async function checkDatabase(): Promise<boolean> {
  try {
    // Simple query to check database is accessible
    await db.select().from(users).limit(1)
    return true
  } catch (error) {
    console.error('Database health check failed:', error)
    return false
  }
}

/**
 * Check required environment variables
 */
function checkEnvironment(): boolean {
  const requiredVars = [
    'NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY',
    'CLERK_SECRET_KEY',
  ]

  return requiredVars.every((varName) => {
    const exists = !!process.env[varName]
    if (!exists) {
      console.error(`Missing required environment variable: ${varName}`)
    }
    return exists
  })
}
