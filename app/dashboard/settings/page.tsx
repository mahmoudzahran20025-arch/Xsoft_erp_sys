import { Suspense } from 'react'
import { SettingsContainer } from './settings-container'
import { Skeleton } from '@/components/ui/skeleton'

export const metadata = {
  title: 'Settings | Inventory ERP',
  description: 'Configure system settings',
}

function SettingsSkeleton() {
  return (
    <div className="space-y-4">
      <div className="grid gap-4 md:grid-cols-2">
        {[...Array(4)].map((_, i) => (
          <Skeleton key={i} className="h-32 rounded-lg" />
        ))}
      </div>
    </div>
  )
}

export default function SettingsPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">System Settings</h1>
        <p className="text-muted-foreground">
          Configure system behavior and preferences
        </p>
      </div>

      <Suspense fallback={<SettingsSkeleton />}>
        <SettingsContainer />
      </Suspense>
    </div>
  )
}
