import { Suspense } from 'react'
import { auth } from '@clerk/nextjs/server'
import { redirect } from 'next/navigation'
import { db } from '@/lib/db'
import { users } from '@/db/schema'
import { eq } from 'drizzle-orm'
import { AttendanceView } from './attendance-view'

export const metadata = {
  title: 'Attendance | Inventory ERP',
  description: 'Track employee attendance and work hours',
}

async function getUser() {
  const { userId } = await auth()
  if (!userId) {
    redirect('/sign-in')
  }

  const user = await db.query.users.findFirst({
    where: eq(users.clerk_id, userId),
  })

  if (!user) {
    redirect('/sign-in')
  }

  return user
}

export default async function AttendancePage() {
  const user = await getUser()

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Attendance</h1>
        <p className="text-muted-foreground">
          Track your attendance and work hours
        </p>
      </div>

      <Suspense fallback={<div>Loading...</div>}>
        <AttendanceView user={user} />
      </Suspense>
    </div>
  )
}
