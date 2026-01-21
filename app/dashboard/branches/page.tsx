import { Suspense } from 'react'
import { BranchList } from '@/components/branches/branch-list'
import { Skeleton } from '@/components/ui/skeleton'

export const metadata = {
  title: 'Branches | Inventory ERP',
  description: 'Manage branches and locations',
}

function BranchesSkeleton() {
  return (
    <div className="space-y-6">
      <Skeleton className="h-[200px] w-full" />
    </div>
  )
}

export default async function BranchesPage() {
  return (
    <div className="container mx-auto py-6 space-y-6">
      <div className="flex flex-col gap-2">
        <h1 className="text-2xl font-bold">Branch Management</h1>
        <p className="text-muted-foreground">
          Manage your organization's branches and locations
        </p>
      </div>

      <Suspense fallback={<BranchesSkeleton />}>
        <BranchList />
      </Suspense>
    </div>
  )
}
