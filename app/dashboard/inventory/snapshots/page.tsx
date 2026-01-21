import { Suspense } from 'react'
import { requireAuth } from '@/lib/auth'
import { redirect } from 'next/navigation'
import { DailySnapshotsView } from '@/components/inventory/daily-snapshots-view'

export const metadata = {
  title: 'Daily Inventory Snapshots | Inventory ERP',
  description: 'Manage daily physical inventory counts and variance tracking',
}

export default async function DailySnapshotsPage() {
  const userId = await requireAuth()

  if (!userId) {
    redirect('/sign-in')
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Daily Inventory Snapshots</h1>
        <p className="text-gray-600 mt-1">
          Record and track daily physical inventory counts with variance analysis
        </p>
      </div>

      <Suspense
        fallback={
          <div className="flex items-center justify-center py-12">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600" />
          </div>
        }
      >
        <DailySnapshotsView />
      </Suspense>
    </div>
  )
}
