import { Suspense } from 'react'
import { redirect } from 'next/navigation'
import { getCurrentUser } from '@/lib/auth'
import { SettingsView } from './settings-view'

export const metadata = {
  title: 'Settings | Inventory ERP',
  description: 'Configure system settings',
}

async function getUser() {
  const user = await getCurrentUser()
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
