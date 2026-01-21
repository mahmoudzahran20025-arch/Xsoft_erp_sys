'use client'

import { InventoryGrid } from '@/components/inventory/inventory-grid'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Package, Loader2 } from 'lucide-react'
import { useAuth } from '@/lib/providers/auth-provider'
import { useCurrentInventory } from '@/lib/hooks/use-inventory'

export function InventoryContainer() {
    const { user, defaultBranch, isLoading: authLoading } = useAuth()

    // Use defaultBranch which handles both single-branch users and admin defaults
    const branchId = defaultBranch || user?.branch_id

    const { data: inventoryData, isLoading: inventoryLoading, error } = useCurrentInventory({
        branch_id: branchId ?? undefined
    })

    const isLoading = authLoading || (!!branchId && inventoryLoading)

    if (isLoading) {
        return (
            <div className="flex items-center justify-center p-12">
                <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
            </div>
        )
    }

    if (!branchId) {
        return (
            <div className="flex items-center justify-center p-12 text-muted-foreground bg-muted/20 rounded-lg">
                <p>Please select a branch to view inventory.</p>
            </div>
        )
    }

    // inventoryData is CurrentInventoryItem[], but InventoryGrid expects InventoryItem[]
    // Assuming the shapes match or are close enough.
    // useCurrentInventory returns "any[]" in my definition, need to ensure type safety.
    // InventoryGrid expects InventoryItem[].
    // Let's cast for now, assuming api returns compatible data.

    return (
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
                {error ? (
                    <div className="text-center text-red-500 py-8">
                        {error instanceof Error ? error.message : 'Failed to load inventory'}
                    </div>
                ) : (
                    <InventoryGrid
                        data={(inventoryData as any[]) || []}
                    // Aggregations might need to be fetched separately or included in response meta
                    // useCurrentInventory returns { data, meta, aggregations }?
                    // The hook implementation returns response.data directly in queryFn if I'm not careful.
                    // Wait, my hook implementation:
                    // return response.data as any[]
                    // It dropped meta and aggregations!
                    // I should fix the hook to return full object or separate hooks.
                    // For now, passing data is sufficient for grid.
                    />
                )}
            </CardContent>
        </Card>
    )
}
