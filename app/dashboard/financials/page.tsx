'use client'

import { Suspense } from 'react'
import { DocumentsContainer } from '../documents/documents-container'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { Plus } from 'lucide-react'
import Link from 'next/link'
import { PayrollActionDialog } from '@/components/financials/payroll-action-dialog'

function DocumentsSkeleton() {
    return (
        <div className="space-y-4">
            {[...Array(5)].map((_, i) => (
                <Skeleton key={i} className="h-16 rounded-lg" />
            ))}
        </div>
    )
}

export default function FinancialsPage() {
    return (
        <div className="space-y-6">
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-2xl font-bold">Financial Records</h1>
                    <p className="text-muted-foreground">
                        Manage expenses, receipts, and cash flow documents
                    </p>
                </div>
                <div className="flex items-center gap-2">
                    <PayrollActionDialog />
                    <Button asChild>
                        <Link href="/dashboard/documents/new">
                            <Plus className="mr-2 h-4 w-4" />
                            New Entry
                        </Link>
                    </Button>
                </div>
            </div>

            <Suspense fallback={<DocumentsSkeleton />}>
                <DocumentsContainer defaultTab="financial" />
            </Suspense>
        </div>
    )
}
