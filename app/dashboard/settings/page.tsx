import { Suspense } from 'react'
import { auth } from '@clerk/nextjs/server'
import { redirect } from 'next/navigation'
import { db } from '@/lib/db'
import { users } from '@/db/schema'
import { eq } from 'drizzle-orm'
import { SettingsView } from './settings-view'

export const metadata = {
  title: 'Settings | Inventory ERP',
  description: 'Configure system settings',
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

  // Only Admin users can access settings
  if (user.role !== 'Admin') {
    redirect('/unauthorized')
  }

  return user
}

export default async function SettingsPage() {
  const user = await getUser()

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">System Settings</h1>
        <p className="text-muted-foreground">
          Configure system behavior and preferences
        </p>
      </div>

      <Suspense fallback={<div>Loading...</div>}>
        <SettingsView user={user} />
      </Suspense>
    </div>
  )
}
