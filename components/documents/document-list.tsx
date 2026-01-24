'use client'

import * as React from 'react'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { format } from 'date-fns'
import { Eye, FileText, Trash2 } from 'lucide-react'
import Link from 'next/link'
import type { Document } from '@/lib/actions/documents'

interface DocumentListProps {
  documents: Document[]
  onDelete?: (id: string) => void
}

export function DocumentList({ documents, onDelete }: DocumentListProps) {
  const getStatusBadge = (status: string) => {
    const variants: Record<string, { variant: "default" | "secondary" | "destructive" | "outline"; label: string }> = {
      draft: { variant: 'secondary', label: 'Draft' },
      pending: { variant: 'outline', label: 'Pending' },
      approved: { variant: 'default', label: 'Approved' },
      posted: { variant: 'default', label: 'Posted' },
      rejected: { variant: 'destructive', label: 'Rejected' },
      archived: { variant: 'secondary', label: 'Archived' },
    }
    const config = variants[status] || variants.draft
    return <Badge variant={config.variant}>{config.label}</Badge>
  }

  const getDocumentTypeLabel = (type: string) => {
    const labels: Record<string, string> = {
      transfer: 'Transfer',
      return: 'Return',
      waste: 'Waste',
      invoice: 'Invoice',
      receipt: 'Receipt',
      factory_request: 'Factory Request',
    }
    return labels[type] || type
  }

  if (documents.length === 0) {
    return (
      <div className="text-center py-12 border-2 border-dashed rounded-lg">
        <FileText className="mx-auto h-12 w-12 text-muted-foreground mb-4" />
        <p className="text-lg font-medium mb-2">No documents found</p>
        <p className="text-muted-foreground mb-4">
          Create your first document to get started
        </p>
        <Button asChild>
          <Link href="/dashboard/documents/new">Create Document</Link>
        </Button>
      </div>
    )
  }

  return (
    <div className="border rounded-lg overflow-hidden">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>No.</TableHead>
            <TableHead>Type</TableHead>
            <TableHead>Branch</TableHead>
            <TableHead>Date</TableHead>
            <TableHead>Status</TableHead>
            <TableHead className="text-right">Total</TableHead>
            <TableHead className="text-right">Actions</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {documents.map((document) => (
            <TableRow key={document.id}>
              <TableCell className="font-medium">
                {document.document_number}
              </TableCell>
              <TableCell>
                {getDocumentTypeLabel(document.type)}
              </TableCell>
              <TableCell>
                {/* TODO: Add branch name resolution or join in action */}
                {document.title || document.branch_id}
              </TableCell>
              <TableCell>
                {format(new Date(document.document_date), 'PP')}
              </TableCell>
              <TableCell>
                {getStatusBadge(document.status)}
              </TableCell>
              <TableCell className="text-right">
                {document.total_amount.toFixed(2)}
              </TableCell>
              <TableCell className="text-right">
                <div className="flex items-center justify-end gap-2">
                  <Button
                    variant="ghost"
                    size="sm"
                    asChild
                  >
                    <Link href={`/dashboard/documents/${document.id}`}>
                      <Eye className="h-4 w-4" />
                    </Link>
                  </Button>
                  {document.status === 'draft' && onDelete && (
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => onDelete(document.id)}
                    >
                      <Trash2 className="h-4 w-4 text-destructive" />
                    </Button>
                  )}
                </div>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  )
}
