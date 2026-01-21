import { Suspense } from 'react'
import { InventoryContainer } from './inventory-container'
import { Skeleton } from '@/components/ui/skeleton'

export const metadata = {
  title: 'Inventory | Inventory ERP',
  description: 'Real-time inventory balances calculated from movement history',
}

function InventorySkeleton() {
  return (
    <div className="space-y-4">
      <Skeleton className="h-12 w-64" />
      <div className="grid gap-4 md:grid-cols-3 lg:grid-cols-4">
        {[...Array(8)].map((_, i) => (
          <Skeleton key={i} className="h-32 rounded-lg" />
        ))}
      </div>
    </div>
  )
}

export default function InventoryPage() {
  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Inventory Management</h1>
          <p className="text-muted-foreground">
            Real-time inventory balances calculated from movement history
          </p>
        </div>
      </div>

      {/* Inventory Grid */}
      <Suspense fallback={<InventorySkeleton />}>
        <InventoryContainer />
      </Suspense>
    </div>
  )
}
