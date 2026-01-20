/**
 * Health Check Endpoint
 * Returns the health status of the application
 */

import { NextResponse } from 'next/server'

export async function GET() {
  return NextResponse.json(
    { error: 'This endpoint has been removed. Use the Worker API instead.' },
    { status: 410 }
  )
}
