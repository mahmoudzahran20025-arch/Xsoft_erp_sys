'use client'

import { DocumentWizard } from '@/components/documents/document-wizard'
import { useRouter } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { ArrowLeft } from 'lucide-react'
import Link from 'next/link'

export default function NewDocumentPage() {
  const router = useRouter()

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <Button variant="ghost" size="sm" asChild>
          <Link href="/dashboard/documents">
            <ArrowLeft className="mr-2 h-4 w-4" />
            Back
          </Link>
        </Button>
        <div>
          <h1 className="text-2xl font-bold">Create New Document</h1>
          <p className="text-muted-foreground">
            Follow the steps to create a new document
          </p>
        </div>
      </div>

      <DocumentWizard onCancel={() => router.push('/dashboard/documents')} />
    </div>
  )
}
