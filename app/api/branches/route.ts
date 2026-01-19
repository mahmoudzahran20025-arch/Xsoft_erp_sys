import { NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { branches } from '@/db/schema'
import { eq } from 'drizzle-orm'

export async function GET() {
  try {
    const allBranches = await db
      .select()
      .from(branches)
      .where(eq(branches.status, 'active'))
      .orderBy(branches.name)

    return NextResponse.json({ branches: allBranches })
  } catch (error) {
    console.error('Error fetching branches:', error)
    return NextResponse.json(
      { error: 'Failed to fetch branches' },
      { status: 500 }
    )
  }
}
