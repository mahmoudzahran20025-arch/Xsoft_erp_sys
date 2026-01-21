import { notFound } from 'next/navigation'
import { getDocumentById, updateDocumentStatus } from '@/lib/actions/documents'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Badge } from '@/components/ui/badge'
import { ArrowLeft, CheckCircle, XCircle, Send } from 'lucide-react'
import Link from 'next/link'
import { safeFormatDate } from '@/lib/utils/safe-date-format'
import { revalidatePath } from 'next/cache'

async function handleApprove(documentId: string) {
  'use server'
  await updateDocumentStatus(documentId, 'approved')
  revalidatePath(`/dashboard/documents/${documentId}`)
}

async function handleReject(documentId: string) {
  'use server'
  await updateDocumentStatus(documentId, 'rejected')
  revalidatePath(`/dashboard/documents/${documentId}`)
}

async function handlePost(documentId: string) {
  'use server'
  await updateDocumentStatus(documentId, 'posted')
  revalidatePath(`/dashboard/documents/${documentId}`)
}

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

  const getStatusBadge = (status: string) => {
    const variants: Record<string, { variant: any; label: string }> = {
      draft: { variant: 'secondary', label: 'Draft' },
      pending: { variant: 'default', label: 'Pending' },
      approved: { variant: 'default', label: 'Approved' },
      posted: { variant: 'default', label: 'Posted' },
      locked: { variant: 'secondary', label: 'Locked' },
    }
    const config = variants[status] || variants.draft
    return <Badge variant={config.variant}>{config.label}</Badge>
  }

  const getDocumentTypeLabel = (type: string) => {
    const labels: Record<string, string> = {
      transfer: 'Transfer',
      return: 'Return',
      waste: 'Waste',
    }
    return labels[type] || type
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Button variant="ghost" size="sm" asChild>
            <Link href="/dashboard/documents">
              <ArrowLeft className="mr-2 h-4 w-4" />
              Back
            </Link>
          </Button>
          <div>
            <h1 className="text-2xl font-bold">{document.document_number}</h1>
            <p className="text-muted-foreground">
              {getDocumentTypeLabel(document.document_type)} Document
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          {document.status === 'pending' && (
            <>
              <form action={handleReject.bind(null, document.id)}>
                <Button type="submit" variant="outline">
                  <XCircle className="mr-2 h-4 w-4" />
                  Reject
                </Button>
              </form>
              <form action={handleApprove.bind(null, document.id)}>
                <Button type="submit">
                  <CheckCircle className="mr-2 h-4 w-4" />
                  Approve
                </Button>
              </form>
            </>
          )}
          {document.status === 'approved' && (
            <form action={handlePost.bind(null, document.id)}>
              <Button type="submit">
                <Send className="mr-2 h-4 w-4" />
                Post Document
              </Button>
            </form>
          )}
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Document Details</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div>
              <p className="text-sm font-medium text-muted-foreground">Document Number</p>
              <p className="text-base font-medium">{document.document_number}</p>
            </div>
            <div>
              <p className="text-sm font-medium text-muted-foreground">Type</p>
              <p className="text-base">{getDocumentTypeLabel(document.document_type)}</p>
            </div>
            <div>
              <p className="text-sm font-medium text-muted-foreground">Date</p>
              <p className="text-base">
                {safeFormatDate(document.document_date, 'PPP')}
              </p>
            </div>
            <div>
              <p className="text-sm font-medium text-muted-foreground">Status</p>
              {getStatusBadge(document.status)}
            </div>
          </div>

          {document.notes && (
            <div>
              <p className="text-sm font-medium text-muted-foreground">Notes</p>
              <p className="text-base whitespace-pre-wrap">{document.notes}</p>
            </div>
          )}

          {document.approved_by && document.approved_at && (
            <div>
              <p className="text-sm font-medium text-muted-foreground">Approved</p>
              <p className="text-base">
                {safeFormatDate(document.approved_at, 'PPP p')}
              </p>
            </div>
          )}

          {document.posted_at && (
            <div>
              <p className="text-sm font-medium text-muted-foreground">Posted</p>
              <p className="text-base">
                {safeFormatDate(document.posted_at, 'PPP p')}
              </p>
            </div>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Items ({document.items?.length ?? 0})</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="border rounded-lg overflow-hidden">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Product</TableHead>
                  <TableHead className="text-right">Quantity</TableHead>
                  <TableHead className="text-right">Unit Price</TableHead>
                  <TableHead className="text-right">Total</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {(document.items ?? []).map((item) => (
                  <TableRow key={item.id}>
                    <TableCell>
                      <div>
                        <p className="font-medium">{item.product_id}</p>
                        {item.notes && (
                          <p className="text-sm text-muted-foreground italic">
                            Note: {item.notes}
                          </p>
                        )}
                      </div>
                    </TableCell>
                    <TableCell className="text-right">{item.quantity}</TableCell>
                    <TableCell className="text-right">
                      {item.unit_price.toFixed(2)}
                    </TableCell>
                    <TableCell className="text-right font-medium">
                      {item.total_price.toFixed(2)}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>

          <div className="flex justify-end mt-4 pt-4 border-t">
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-8">
                <span className="text-base font-medium">Total Amount:</span>
                <span className="text-xl font-bold">
                  {document.total_amount.toFixed(2)}
                </span>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
