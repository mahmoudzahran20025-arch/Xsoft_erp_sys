/**
 * Error Monitoring Endpoint
 * Receives and stores error reports from the client
 */

import { NextRequest, NextResponse } from 'next/server'
import { errorTracker } from '@/lib/monitoring/error-tracker'

export const runtime = 'edge'

export async function POST(request: NextRequest) {
  try {
    const errorReport = await request.json()

    // Validate error report structure
    if (!errorReport.message || !errorReport.timestamp) {
      return NextResponse.json(
        { error: 'Invalid error report format' },
        { status: 400 }
      )
    }

    // Log the error
    console.error('Client error reported:', {
      message: errorReport.message,
      severity: errorReport.severity,
      context: errorReport.context,
    })

    // In production, you might want to:
    // - Store in database for analysis
    // - Send to external monitoring service
    // - Trigger alerts for critical errors

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('Failed to process error report:', error)
    return NextResponse.json(
      { error: 'Failed to process error report' },
      { status: 500 }
    )
  }
}

export async function GET() {
  try {
    // Return recent errors (only in development or for authenticated admins)
    if (process.env.NODE_ENV !== 'production') {
      const stats = errorTracker.getErrorStats()
      return NextResponse.json(stats)
    }

    return NextResponse.json(
      { error: 'Not available in production' },
      { status: 403 }
    )
  } catch (error) {
    return NextResponse.json(
      { error: 'Failed to retrieve error stats' },
      { status: 500 }
    )
  }
}
