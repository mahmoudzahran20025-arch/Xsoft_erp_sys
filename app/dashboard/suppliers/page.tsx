'use client'

import * as React from 'react'
import { Card, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { SuppliersList } from '@/components/suppliers/suppliers-list'
import { SupplierFormDialog } from '@/components/suppliers/supplier-form-dialog'

export default function SuppliersPage() {
    const [isDialogOpen, setIsDialogOpen] = React.useState(false)

    return (
        <div className="space-y-6">
            <div className="flex items-center justify-between space-y-2">
                <div>
                    <h2 className="text-3xl font-bold tracking-tight">Suppliers</h2>
                    <p className="text-muted-foreground">
                        Manage vendor relationships and contact information
                    </p>
                </div>
            </div>

            <SuppliersList onAddClick={() => setIsDialogOpen(true)} />

            <SupplierFormDialog
                open={isDialogOpen}
                onOpenChange={setIsDialogOpen}
            />
        </div>
    )
}
