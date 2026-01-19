import { Suspense } from 'react'
import { auth } from '@clerk/nextjs/server'
import { redirect } from 'next/navigation'
import { getBranchInventoryBalances } from '@/lib/actions/inventory'
import { InventoryGrid } from '@/components/inventory/inventory-grid'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Package } from 'lucide-react'

/**
 * Inventory Page
 * Requirements: 14.1-14.12, 17.3, 23.1-23.12
 * 
 * Displays real-time inventory balances calculated from inventory movements
 * (Single Source of Truth principle)
 */
export default async function InventoryPage() {
  const { userId } = await auth()

  if (!userId) {
    redirect('/sign-in')
  }

  // TODO: Get user's branch from database
  // For now, using a placeholder branch ID
  const branchId = 'placeholder-branch-id'

  const inventoryResult = await getBranchInventoryBalances(branchId)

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
      <Card>
        <CardHeader>
          <div className="flex items-center gap-2">
            <Package className="h-5 w-5" />
            <CardTitle>Current Inventory</CardTitle>
          </div>
          <CardDescription>
            All balances are calculated from inventory movements (Single Source of Truth)
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Suspense fallback={<div>Loading inventory...</div>}>
            {inventoryResult.success ? (
              <InventoryGrid data={inventoryResult.data} />
            ) : (
              <div className="text-center text-muted-foreground py-8">
                {inventoryResult.error || 'Failed to load inventory'}
              </div>
            )}
          </Suspense>
        </CardContent>
      </Card>
    </div>
  )
}
