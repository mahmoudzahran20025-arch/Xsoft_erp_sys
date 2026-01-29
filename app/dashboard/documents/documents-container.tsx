'use client'

import { DocumentList } from '@/components/documents/document-list'
import { useDocuments, useDeleteDocument } from '@/lib/hooks/use-documents'
import { Skeleton } from '@/components/ui/skeleton'

export function DocumentsContainer({ defaultTab = 'all' }: { defaultTab?: string }) {
    const { data: documents, isLoading } = useDocuments()
    const { mutate: deleteDocument } = useDeleteDocument()

    if (isLoading) {
        return (
            <div className="space-y-4">
                {[...Array(5)].map((_, i) => (
                    <Skeleton key={i} className="h-16 rounded-lg" />
                ))}
            </div>
        )
    }

    return (
        <DocumentList
            documents={documents || []}
            onDelete={deleteDocument}
            defaultTab={defaultTab}
        />
    )
}
