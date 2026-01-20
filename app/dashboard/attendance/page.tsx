import { Suspense } from 'react'
import { redirect } from 'next/navigation'
import { getCurrentUser } from '@/lib/auth'
import { AttendanceView } from './attendance-view'

export const metadata = {
  title: 'Attendance | Inventory ERP',
  description: 'Track employee attendance and work hours',
}

async function getUser() {
  const user = await getCurrentUser()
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
