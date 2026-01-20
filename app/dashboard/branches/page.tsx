import { Suspense } from 'react'
import { api } from '@/lib/api-client'
import { BranchList } from '@/components/branches/branch-list'
import { Button } from '@/components/ui/button'
import { Plus } from 'lucide-react'
import Link from 'next/link'

export default async function BranchesPage() {
  // Fetch branches from Worker API instead of Server Actions
  const response = await api.get('/api/branches')
  const branches = response.data || response.branches || []

  return (
    <div className="container mx-auto py-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Branch Management</h1>
          <p className="text-muted-foreground">
            Manage restaurant branches and locations
          </p>
        </div>
        <Link href="/dashboard/branches/new">
          <Button>
            <Plus className="mr-2 h-4 w-4" />
            Add Branch
          </Button>
        </Link>
      </div>

      <Suspense fallback={<div>Loading branches...</div>}>
        <BranchList branches={branches} />
      </Suspense>
    </div>
  )
}
