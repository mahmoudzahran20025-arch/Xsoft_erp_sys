import { notFound } from 'next/navigation'
import { getDocumentById } from '@/lib/actions/documents'
import { Button } from '@/components/ui/button'
import { ArrowLeft } from 'lucide-react'
import Link from 'next/link'
import { DocumentApprovalReview } from '@/components/inventory/document-approval-review'
import { FinancialDocumentDetail } from '@/components/financials/financial-document-detail'

export default async function DocumentDetailPage({
  params,
}: {
  params: { id: string }
}) {
  const result = await getDocumentById(params.id)

  if (!result.success || !result.data) {
    notFound()
  }

  const document = result.data
  const isFinancial = ['expense', 'receipt', 'invoice'].includes(document.document_type)

  return (
    <div className="space-y-4 h-[calc(100vh-8rem)] flex flex-col">
      <div className="flex items-center gap-4 shrink-0 px-4 md:px-0">
        <Button variant="ghost" size="sm" asChild>
          <Link href={isFinancial ? "/dashboard/financials" : "/dashboard/documents"}>
            <ArrowLeft className="mr-2 h-4 w-4" />
            Back
          </Link>
        </Button>
        {!isFinancial && (
          <div>
            <h1 className="text-xl font-bold">{document.document_number}</h1>
          </div>
        )}
      </div>

      <div className="flex-1 min-h-0">
        {isFinancial ? (
          <FinancialDocumentDetail document={document} />
        ) : (
          <DocumentApprovalReview document={document} />
        )}
      </div>
    </div>
  )
}
