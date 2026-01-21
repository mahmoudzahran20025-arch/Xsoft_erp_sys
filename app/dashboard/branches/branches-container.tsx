'use client'

import { BranchList } from '@/components/branches/branch-list'
import { useBranches } from '@/lib/hooks/use-branches'
import { Loader2 } from 'lucide-react'

export function BranchesContainer() {
    const { data: branches, isLoading, error } = useBranches()

    if (isLoading) {
        return (
            <div className="flex items-center justify-center p-12">
                <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
            </div>
        )
    }

    if (error) {
        return (
            <div className="flex items-center justify-center p-12 text-red-500 bg-red-50 rounded-lg">
                <p>Failed to load branches. Please try again later.</p>
            </div>
        )
    }

    return <BranchList branches={branches || []} />
}
