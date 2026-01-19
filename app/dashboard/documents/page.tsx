import { Suspense } from 'react'
import { Button } from '@/components/ui/button'
import { Plus } from 'lucide-react'
import Link from 'next/link'
import { getDocuments } from '@/lib/actions/documents'
import { DocumentList } from '@/components/documents/document-list'

export default async function DocumentsPage() {
  const result = await getDocuments()
  const documents = result.success ? result.data || [] : []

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

      <Suspense fallback={<div>Loading...</div>}>
        <DocumentList documents={documents} />
      </Suspense>
    </div>
  )
}
