import { Suspense } from 'react'
import { DocumentsContainer } from './documents-container'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { Plus } from 'lucide-react'
import Link from 'next/link'

export const metadata = {
  title: 'Documents | Inventory ERP',
  description: 'Manage transfer, return, and waste documents',
}

function DocumentsSkeleton() {
  return (
    <div className="space-y-4">
      {[...Array(5)].map((_, i) => (
        <Skeleton key={i} className="h-16 rounded-lg" />
      ))}
    </div>
  )
}

export default function DocumentsPage() {
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Documents</h1>
          <p className="text-muted-foreground">
            Manage transfer, return, and waste documents
          </p>
        </div>
        <Button asChild>
          <Link href="/dashboard/documents/new">
            <Plus className="mr-2 h-4 w-4" />
            New Document
          </Link>
        </Button>
      </div>

      <Suspense fallback={<DocumentsSkeleton />}>
        <DocumentsContainer />
      </Suspense>
    </div>
  )
}
