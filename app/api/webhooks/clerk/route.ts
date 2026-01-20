import { NextResponse } from 'next/server'

export async function POST() {
  return NextResponse.json(
    { error: 'This endpoint has been removed. Use the Worker API instead.' },
    { status: 410 }
  )
}
