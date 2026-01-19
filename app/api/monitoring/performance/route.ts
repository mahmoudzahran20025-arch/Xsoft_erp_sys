/**
 * Performance Monitoring Endpoint
 * Receives and stores performance metrics from the client
 */

import { NextRequest, NextResponse } from 'next/server'
import { performanceMonitor } from '@/lib/monitoring/performance-monitor'

export const runtime = 'edge'

export async function POST(request: NextRequest) {
  try {
    const metric = await request.json()

    // Validate metric structure
    if (!metric.name || typeof metric.duration !== 'number') {
      return NextResponse.json(
        { error: 'Invalid metric format' },
        { status: 400 }
      )
    }

    // Log slow operations
    if (metric.duration > 1000) {
      console.warn('Slow operation reported:', {
        name: metric.name,
        duration: metric.duration,
        metadata: metric.metadata,
      })
    }

    // In production, you might want to:
    // - Store in time-series database
    // - Send to analytics service
    // - Aggregate metrics for dashboards

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('Failed to process performance metric:', error)
    return NextResponse.json(
      { error: 'Failed to process metric' },
      { status: 500 }
    )
  }
}

export async function GET() {
  try {
    // Return performance stats (only in development or for authenticated admins)
    if (process.env.NODE_ENV !== 'production') {
      const stats = performanceMonitor.getStats()
      return NextResponse.json(stats)
    }

    return NextResponse.json(
      { error: 'Not available in production' },
      { status: 403 }
    )
  } catch (error) {
    return NextResponse.json(
      { error: 'Failed to retrieve performance stats' },
      { status: 500 }
    )
  }
}
