'use client'

import * as React from 'react'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Eye, FileText, Trash2, Search, Filter, Truck, DollarSign, Calendar, ArrowRight } from 'lucide-react'
import Link from 'next/link'
import type { Document } from '@/lib/actions/documents'
import { safeFormatDate } from '@/lib/utils/safe-date-format'

interface DocumentListProps {
  documents: Document[]
  branches?: any[]
  onDelete?: (id: string) => void
  defaultTab?: string
}

export function DocumentList({ documents, branches = [], onDelete, defaultTab = 'all' }: DocumentListProps) {
  const [activeTab, setActiveTab] = React.useState(defaultTab)
  const [search, setSearch] = React.useState('')
  const [statusFilter, setStatusFilter] = React.useState('all')

  // Helper: Resolve Branch Name
  const getBranchName = React.useCallback((id: string) => {
    if (id === 'FACTORY_DEFAULT') return 'Factory / Warehouse'
    const branch = branches.find(b => b.id === id)
    return branch ? branch.name : id
  }, [branches])

  // Helper: Resolve Supplier Name (using lazy lookup or passed prop if available - for now just ID/ref)
  // In a real app we'd join this data or fetch it. For now assuming ID is visible or we need to fetch.
  // Ideally, `documents` should contain expanded supplier name. 
  // Since we haven't updated the GET endpoint to join suppliers, we might show ID or Fetch.
  // Actually, let's keep it simple: Show "Ref #" and "Payment" columns always available but empty for logistics.


  // Filter Logic
  const filteredDocs = documents.filter(doc => {
    // 1. Tab Filter
    if (activeTab === 'logistics') {
      if (!['factory_request', 'transfer', 'waste', 'return', 'receipt'].includes(doc.document_type)) return false
    }
    if (activeTab === 'financial') {
      if (!['expense', 'invoice', 'shift_close'].includes(doc.document_type)) return false
    }

    // 2. Search
    if (search && !doc.document_number.toLowerCase().includes(search.toLowerCase())) return false

    // 3. Status
    if (statusFilter !== 'all' && doc.status !== statusFilter) return false

    return true
  })

  const getStatusBadge = (status: string) => {
    const variants: Record<string, { variant: "default" | "secondary" | "destructive" | "outline"; label: string; className?: string }> = {
      draft: { variant: 'secondary', label: 'Draft' },
      submitted: { variant: 'default', label: 'Submitted', className: 'bg-blue-50 text-blue-700 border-blue-200 hover:bg-blue-100' },
      approved: { variant: 'default', label: 'Approved', className: 'bg-indigo-50 text-indigo-700 border-indigo-200 hover:bg-indigo-100' },
      dispatched: { variant: 'default', label: 'Dispatched', className: 'bg-orange-50 text-orange-700 border-orange-200 hover:bg-orange-100' },
      received: { variant: 'default', label: 'Received', className: 'bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100' },
      closed: { variant: 'outline', label: 'Closed', className: 'border-slate-300 text-slate-500 bg-slate-50' },
      rejected: { variant: 'destructive', label: 'Rejected' },
      discrepancy: { variant: 'destructive', label: 'Discrepancy' },
    }
    const config = variants[status] || variants.draft
    return <Badge variant={config.variant} className={config.className}>{config.label}</Badge>
  }

  const getDocumentTypeLabel = (type: string) => {
    return type.split('_').map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' ')
  }

  // Identify Today's Operational Date
  const operationalToday = React.useMemo(() => {
    const d = new Date()
    if (d.getHours() < 7) d.setDate(d.getDate() - 1)
    return d.toISOString().split('T')[0]
  }, [])

  return (
    <div className="space-y-4">
      {/* 1. Tabs & Controls */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <Tabs value={activeTab} className="w-full md:w-auto" onValueChange={setActiveTab}>
          <TabsList className="bg-muted/30">
            <TabsTrigger value="all">All</TabsTrigger>
            <TabsTrigger value="logistics" className="gap-2"><Truck className="h-4 w-4" /> Logistics</TabsTrigger>
            <TabsTrigger value="financial" className="gap-2"><DollarSign className="h-4 w-4" /> Financial</TabsTrigger>
          </TabsList>
        </Tabs>

        <div className="flex gap-2 w-full md:w-auto items-center">
          <Badge variant="outline" className="hidden lg:flex items-center gap-1.5 py-1 px-3 border-dashed border-primary/50 text-primary bg-primary/5">
            <Calendar className="h-3 w-3" />
            Op Day: {operationalToday}
          </Badge>
          <div className="relative flex-1 md:w-48">
            <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search ID..."
              className="pl-8 h-9"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger className="w-[140px] h-9">
              <div className="flex items-center gap-2">
                <Filter className="h-3.5 w-3.5" />
                <SelectValue placeholder="Status" />
              </div>
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Status</SelectItem>
              <SelectItem value="draft">Draft</SelectItem>
              <SelectItem value="submitted">Submitted</SelectItem>
              <SelectItem value="approved">Approved</SelectItem>
              <SelectItem value="dispatched">Dispatched</SelectItem>
              <SelectItem value="closed">Closed</SelectItem>
              <SelectItem value="discrepancy">Discrepancy</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* 2. List View */}
      <div className="border rounded-xl overflow-hidden shadow-sm bg-white/50 backdrop-blur-sm">
        <Table>
          <TableHeader className="bg-muted/20">
            <TableRow>
              <TableHead className="w-[100px] text-xs font-bold uppercase tracking-wider">Doc #</TableHead>
              <TableHead className="text-xs font-bold uppercase tracking-wider">Type</TableHead>
              <TableHead className="text-xs font-bold uppercase tracking-wider">Route / Supplier</TableHead>
              {activeTab === 'financial' && <TableHead className="text-xs font-bold uppercase tracking-wider">Reference</TableHead>}
              {activeTab === 'financial' && <TableHead className="text-xs font-bold uppercase tracking-wider">Payment</TableHead>}
              {activeTab !== 'financial' && <TableHead className="text-xs font-bold uppercase tracking-wider">Authority</TableHead>}
              <TableHead className="text-xs font-bold uppercase tracking-wider">Amount</TableHead>
              <TableHead className="text-xs font-bold uppercase tracking-wider">Status</TableHead>
              <TableHead className="text-right text-xs font-bold uppercase tracking-wider">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filteredDocs.length === 0 ? (
              <TableRow>
                <TableCell colSpan={7} className="h-32 text-center">
                  <div className="flex flex-col items-center justify-center text-muted-foreground space-y-2">
                    <div className="h-12 w-12 rounded-full bg-muted/50 flex items-center justify-center">
                      <FileText className="h-6 w-6 opacity-40" />
                    </div>
                    <p className="text-sm font-medium">No documents found matching your filters.</p>
                  </div>
                </TableCell>
              </TableRow>
            ) : filteredDocs.map((document) => {
              const docDateStr = String(document.document_date).split('T')[0]
              const isToday = docDateStr === operationalToday

              return (
                <TableRow key={document.id} className={`hover:bg-primary/5 group transition-colors ${isToday ? 'bg-primary/5' : ''}`}>
                  <TableCell className="font-bold font-mono text-primary text-sm">
                    {document.document_number}
                  </TableCell>
                  <TableCell>
                    <div className="flex flex-col">
                      <span className="font-bold text-sm">
                        {getDocumentTypeLabel(document.document_type)}
                      </span>
                      <span className="text-[10px] text-muted-foreground uppercase tracking-tighter">
                        {safeFormatDate(document.document_date, 'MMM dd')}
                      </span>
                    </div>
                  </TableCell>
                  <TableCell className="text-sm">
                    <div className="flex flex-col gap-0.5">
                      {document.supplier_id ? (
                        <span className="font-semibold text-slate-700 flex items-center gap-1">
                          <Truck className="h-3 w-3 text-muted-foreground" /> Supplier
                        </span>
                      ) : (
                        <>
                          <span className="font-semibold text-slate-700">{getBranchName(document.branch_id)}</span>
                          {document.destination_branch_id && (
                            <span className="text-xs text-muted-foreground flex items-center gap-1">
                              <ArrowRight className="h-3 w-3" /> {getBranchName(document.destination_branch_id)}
                            </span>
                          )}
                        </>
                      )}
                    </div>
                  </TableCell>

                  {activeTab === 'financial' && (
                    <TableCell>
                      <span className="font-mono text-xs">{document.external_reference || '-'}</span>
                    </TableCell>
                  )}
                  {activeTab === 'financial' && (
                    <TableCell>
                      <Badge variant="outline" className="capitalize">{document.payment_method?.replace('_', ' ') || '-'}</Badge>
                    </TableCell>
                  )}

                  {activeTab !== 'financial' && (
                    <TableCell>
                      <Badge variant="outline" className={`font-mono text-[10px] uppercase px-1.5 h-5 ${document.current_authority === 'branch' ? 'border-orange-200 text-orange-700 bg-orange-50' :
                        document.current_authority === 'factory' ? 'border-blue-200 text-blue-700 bg-blue-50' : 'border-slate-200'
                        }`}>
                        {document.current_authority || '-'}
                      </Badge>
                    </TableCell>
                  )}

                  <TableCell>
                    <div className="font-medium text-sm">
                      {document.total_amount ? `EGP ${document.total_amount.toLocaleString()}` : '-'}
                    </div>
                  </TableCell>

                  <TableCell>
                    {getStatusBadge(document.status)}
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="flex items-center justify-end gap-1 opacity-0 group-hover:opacity-100 transition-all duration-300 transform translate-x-1 group-hover:translate-x-0">
                      <Button variant="ghost" size="icon" asChild className="h-8 w-8 rounded-full hover:bg-primary hover:text-white">
                        <Link href={`/dashboard/documents/${document.id}`}>
                          <Eye className="h-4 w-4" />
                        </Link>
                      </Button>
                      {document.status === 'draft' && onDelete && (
                        <Button variant="ghost" size="icon" className="h-8 w-8 rounded-full hover:bg-destructive/10 hover:text-destructive" onClick={() => onDelete(document.id)}>
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      )}
                    </div>
                  </TableCell>
                </TableRow>
              )
            })}
          </TableBody>
        </Table>
      </div>

      <div className="text-xs text-muted-foreground text-center">
        Showing {filteredDocs.length} of {documents.length} documents
      </div>
    </div>
  )
}
