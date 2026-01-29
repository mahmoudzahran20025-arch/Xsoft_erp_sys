'use client'

import * as React from 'react'
import { useState, useEffect } from 'react'
import { Button } from '@/components/ui/button'
import {
    getDiscrepancies,
    resolveDiscrepancy,
    closeDocument,
    Document,
    updateDocumentItems,
    submitDocument,
    approveDocument,
    dispatchDocument,
    receiveDocument,
    updateDocumentStatus
} from '@/lib/actions/documents'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Input } from '@/components/ui/input'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { CheckCircle, XCircle, Save, Loader2, Send, Truck, PackageCheck, Printer, AlertTriangle } from 'lucide-react'
import { toast } from 'sonner'
import { useRouter } from 'next/navigation'
import { Badge } from '@/components/ui/badge'
import { safeFormatDate } from '@/lib/utils/safe-date-format'

/**
 * Modes for the UI based on Document Status
 */
type ReviewMode = 'draft' | 'review' | 'dispatch' | 'receive' | 'reconcile' | 'view'

interface DocumentApprovalReviewProps {
    document: Document
}

export function DocumentApprovalReview({ document }: DocumentApprovalReviewProps) {
    const router = useRouter()
    const [isPending, startTransition] = useState(false)
    const [items, setItems] = useState(document.items || [])
    const [hasChanges, setHasChanges] = useState(false)

    // Determine Mode
    const getMode = (): ReviewMode => {
        if (document.status === 'draft') return 'draft'
        if (document.status === 'submitted') return 'review' // Factory Approval
        if (document.status === 'approved') return 'dispatch' // Factory Dispatch
        if (document.status === 'dispatched') return 'receive' // Branch Receive
        if (document.status === 'discrepancy') return 'reconcile' // Ops Manager
        return 'view'
    }

    const [discrepancies, setDiscrepancies] = useState<any[]>([])

    // Load Discrepancies if needed
    useEffect(() => {
        if (document.status === 'discrepancy' || document.has_discrepancy) {
            getDiscrepancies(document.id).then(res => {
                if (res.success) setDiscrepancies(res.data || [])
            })
        }
    }, [document.id, document.status, document.has_discrepancy])

    const mode = getMode()
    const isLocked = document.status === 'locked' || document.status === 'closed'

    // Handle Input Changes based on Mode
    const handleQuantityChange = (itemId: string, val: string) => {
        if (mode === 'view') return
        const qty = parseFloat(val)
        if (isNaN(qty) || qty < 0) return

        setItems(prev => prev.map(item => {
            if (item.id !== itemId) return item

            // Edit specific field based on mode
            if (mode === 'draft') return { ...item, quantity: qty }
            if (mode === 'review') return { ...item, accepted_quantity: qty } // Default to requested if undefined logic handled in backend or init
            if (mode === 'dispatch') return { ...item, dispatched_quantity: qty }
            if (mode === 'receive') return { ...item, received_quantity: qty }

            return item
        }))
        setHasChanges(true)
    }

    // ACTIONS
    const handleAction = async (action: 'save' | 'submit' | 'approve' | 'dispatch' | 'receive' | 'reject' | 'close' | 'resolve', extra?: any) => {
        try {
            startTransition(true)
            let result: { success: boolean; error?: string } = { success: false }

            if (action === 'save' && mode === 'draft') {
                const payload = items.map(i => ({ id: i.id, quantity: i.quantity }))
                result = await updateDocumentItems(document.id, payload)
            }
            else if (action === 'submit') {
                result = await submitDocument(document.id)
            }
            else if (action === 'approve') {
                const payload = items.map(i => ({
                    id: i.id,
                    accepted_quantity: i.accepted_quantity ?? i.requested_quantity ?? i.quantity
                }))
                result = await approveDocument(document.id, payload)
            }
            else if (action === 'dispatch') {
                const payload = items.map(i => ({
                    id: i.id,
                    dispatched_quantity: i.dispatched_quantity ?? i.accepted_quantity ?? i.quantity
                }))
                result = await dispatchDocument(document.id, payload)
            }
            else if (action === 'receive') {
                const payload = items.map(i => ({
                    id: i.id,
                    received_quantity: i.received_quantity ?? i.dispatched_quantity ?? 0
                }))
                result = await receiveDocument(document.id, payload)
            }
            else if (action === 'reject') {
                result = await updateDocumentStatus(document.id, 'rejected')
            }
            else if (action === 'close') {
                result = await closeDocument(document.id)
            }
            else if (action === 'resolve' && extra) {
                result = await resolveDiscrepancy(extra.id, {
                    resolution_type: extra.type,
                    note: extra.note
                })
            }

            if (result.success) {
                if (action === 'approve') {
                    toast.success('Document Approved. Ready for Dispatch.')
                } else if (action === 'dispatch') {
                    toast.success('Items Dispatched from Inventory.')
                } else if (action === 'receive') {
                    toast.success('Items Received into Inventory.')
                } else {
                    toast.success(`Action ${action} successful`)
                }
                setHasChanges(false)
                router.refresh()
            } else {
                toast.error(result.error || 'Action failed')
            }
        } catch (e: any) {
            toast.error(e.message)
        } finally {
            startTransition(false)
        }
    }

    const print = () => window.print()

    // Helper to get value for display/edit
    const getValue = (item: any) => {
        if (mode === 'draft') return item.quantity
        if (mode === 'review') return item.accepted_quantity ?? item.requested_quantity ?? item.quantity
        if (mode === 'dispatch') return item.dispatched_quantity ?? item.accepted_quantity ?? item.quantity
        if (mode === 'receive') return item.received_quantity ?? item.dispatched_quantity ?? 0
        return item.received_quantity ?? item.quantity
    }

    return (
        <Card className="flex flex-col h-full shadow-sm overflow-hidden print:shadow-none print:border-none">
            <CardHeader className="bg-muted/10 pb-4 print:bg-transparent print:pb-0">
                <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                    <div>
                        <CardTitle className="text-lg flex items-center gap-2">
                            {document.document_type.toUpperCase()} #{document.document_number}
                            <Badge variant={mode === 'view' ? 'secondary' : 'default'} className="print:hidden">
                                {document.status}
                            </Badge>
                        </CardTitle>
                        <p className="text-sm text-muted-foreground mt-1">
                            {safeFormatDate(document.document_date, 'PPP')} • {document.branch_id} {document.destination_branch_id ? `→ ${document.destination_branch_id}` : ''}
                        </p>
                        {document.current_authority && (
                            <p className="text-xs font-mono text-primary mt-1 print:hidden">
                                Rolling Authority: {document.current_authority.toUpperCase()}
                            </p>
                        )}
                    </div>

                    <div className="flex gap-2 w-full md:w-auto print:hidden">
                        <Button variant="outline" size="sm" onClick={print}>
                            <Printer className="h-4 w-4 mr-2" />
                            Print
                        </Button>

                        {/* DRAFT MODE ACTIONS */}
                        {mode === 'draft' && (
                            <>
                                <Button variant="outline" size="sm" onClick={() => handleAction('save')} disabled={!hasChanges || isPending || isLocked}>
                                    {isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4 mr-2" />} Save
                                </Button>
                                <Button variant="default" size="sm" onClick={() => handleAction('submit')} disabled={hasChanges || isPending || isLocked}>
                                    {isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4 mr-2" />} Submit
                                </Button>
                            </>
                        )}

                        {/* REVIEW MODE ACTIONS (Factory) */}
                        {mode === 'review' && (
                            <>
                                <Button variant="destructive" size="sm" onClick={() => handleAction('reject')} disabled={isPending || isLocked}>
                                    {isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <XCircle className="h-4 w-4 mr-2" />} Reject
                                </Button>
                                <Button variant="default" size="sm" onClick={() => handleAction('approve')} disabled={isPending || isLocked}>
                                    {isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <CheckCircle className="h-4 w-4 mr-2" />} Approve
                                </Button>
                            </>
                        )}

                        {/* DISPATCH MODE ACTIONS (Factory) */}
                        {mode === 'dispatch' && (
                            <Button variant="default" size="sm" onClick={() => handleAction('dispatch')} disabled={isPending || isLocked} className="bg-blue-600 hover:bg-blue-700">
                                {isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Truck className="h-4 w-4 mr-2" />} Dispatch Items
                            </Button>
                        )}

                        {/* RECEIVE MODE ACTIONS (Branch) */}
                        {mode === 'receive' && (
                            <Button variant="default" size="sm" onClick={() => handleAction('receive')} disabled={isPending || isLocked} className="bg-green-600 hover:bg-green-700">
                                {isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <PackageCheck className="h-4 w-4 mr-2" />} Confirm Receipt
                            </Button>
                        )}

                        {/* RECONCILE MODE ACTIONS (Ops Manager) */}
                        {mode === 'reconcile' && (
                            <Button variant="default" size="sm" onClick={() => handleAction('close')} disabled={isPending || isLocked || discrepancies.some(d => !d.resolved)} className="bg-purple-600 hover:bg-purple-700">
                                {isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <PackageCheck className="h-4 w-4 mr-2" />} Finalize & Close
                            </Button>
                        )}
                    </div>
                </div>
            </CardHeader>

            <CardContent className="p-0 flex-1 overflow-auto relative print:overflow-visible">
                <Table>
                    <TableHeader className="bg-muted/90 print:bg-transparent">
                        <TableRow>
                            <TableHead className="w-[40%]">Product</TableHead>

                            {/* Smart Columns based on history */}
                            {(mode === 'review' || mode === 'dispatch' || mode === 'receive' || mode === 'view') && (
                                <TableHead className="text-center w-[12%] text-muted-foreground">Req</TableHead>
                            )}
                            {(mode === 'dispatch' || mode === 'receive' || mode === 'view') && (
                                <TableHead className="text-center w-[12%] text-blue-600">Appr</TableHead>
                            )}
                            {(mode === 'receive' || mode === 'view') && (
                                <TableHead className="text-center w-[12%] text-orange-600">Disp</TableHead>
                            )}

                            {/* ACTIVE EDIT COLUMN */}
                            <TableHead className="text-center w-[15%] font-bold text-primary bg-primary/5">
                                {mode === 'draft' && 'Quantity'}
                                {mode === 'review' && 'Approve Qty'}
                                {mode === 'dispatch' && 'Dispatch Qty'}
                                {mode === 'receive' && 'Received Qty'}
                                {mode === 'view' && 'Final Qty'}
                            </TableHead>

                            <TableHead className="text-right w-[15%]">Value</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {items.map((item) => (
                            <TableRow key={item.id}>
                                <TableCell>
                                    <div className="flex flex-col">
                                        <span className="font-medium">
                                            {item.product_name || item.product_id}
                                        </span>
                                        {item.notes && <span className="text-xs text-muted-foreground italic">{item.notes}</span>}
                                    </div>
                                </TableCell>

                                {/* Generic History Columns */}
                                {(mode === 'review' || mode === 'dispatch' || mode === 'receive' || mode === 'view') && (
                                    <TableCell className="text-center text-muted-foreground">{item.requested_quantity ?? '-'}</TableCell>
                                )}
                                {(mode === 'dispatch' || mode === 'receive' || mode === 'view') && (
                                    <TableCell className="text-center font-medium text-blue-600">{item.accepted_quantity ?? '-'}</TableCell>
                                )}
                                {(mode === 'receive' || mode === 'view') && (
                                    <TableCell className="text-center font-medium text-orange-600">{item.dispatched_quantity ?? '-'}</TableCell>
                                )}

                                {/* ACTIVE INPUT */}
                                <TableCell className="p-1 md:p-2 bg-primary/5">
                                    {mode !== 'view' && !isLocked ? (
                                        <Input
                                            type="number"
                                            min="0"
                                            step="0.01"
                                            className="h-9 text-center font-bold bg-background shadow-sm focus:ring-primary/20 print:border-none print:bg-transparent print:text-right"
                                            value={getValue(item)}
                                            onChange={(e) => handleQuantityChange(item.id, e.target.value)}
                                            disabled={isPending}
                                        />
                                    ) : (
                                        <div className="text-center font-bold">{item.received_quantity ?? item.quantity}</div>
                                    )}
                                </TableCell>

                                <TableCell className="text-right tabular-nums">
                                    {(getValue(item) * item.unit_price).toFixed(2)}
                                </TableCell>
                            </TableRow>
                        ))}
                    </TableBody>
                </Table>
            </CardContent>

            {/* Total Footer */}
            <div className="border-t p-4 bg-muted/20 sticky bottom-0 z-10 print:static print:bg-transparent">
                <div className="flex justify-between items-center text-sm md:text-base">
                    <span className="font-medium text-muted-foreground">Total Value:</span>
                    <span className="font-bold text-lg">
                        {items.reduce((acc, i) => acc + (getValue(i) * i.unit_price), 0).toFixed(2)}
                    </span>
                </div>
            </div>

            {/* Discrepancy Reconciliation Section */}
            {discrepancies.length > 0 && (
                <div className="p-4 bg-orange-50/50 border-t border-orange-100 print:hidden">
                    <h4 className="text-sm font-bold text-orange-800 flex items-center gap-2 mb-3">
                        <AlertTriangle className="h-4 w-4" /> Unresolved Discrepancies
                    </h4>
                    <div className="space-y-2">
                        {discrepancies.map(d => (
                            <div key={d.id} className="flex items-center justify-between bg-white p-3 rounded-lg border border-orange-200 shadow-sm">
                                <div>
                                    <div className="font-bold text-sm">{d.product_name}</div>
                                    <div className="text-xs text-muted-foreground font-mono">
                                        Expected: {d.expected_qty} • Actual: {d.actual_qty} • <span className="text-orange-600 font-bold">Diff: {d.difference_qty}</span>
                                    </div>
                                </div>
                                {d.resolved ? (
                                    <Badge variant="outline" className="bg-green-50 text-green-700 border-green-200">
                                        Resolved: {d.resolution_type.toUpperCase()}
                                    </Badge>
                                ) : mode === 'reconcile' ? (
                                    <div className="flex gap-2">
                                        <Button size="sm" variant="outline" onClick={() => handleAction('resolve', { id: d.id, type: 'ignore', note: 'Accepted shortfall' })}>Ignore</Button>
                                        <Button size="sm" variant="outline" className="text-orange-600 hover:bg-orange-50" onClick={() => handleAction('resolve', { id: d.id, type: 'waste', note: 'Marked as Waste' })}>Waste</Button>
                                        <Button size="sm" variant="outline" className="text-blue-600 hover:bg-blue-50" onClick={() => handleAction('resolve', { id: d.id, type: 'adjustment', note: 'Inventory Adjusted' })}>Adjust</Button>
                                    </div>
                                ) : (
                                    <Badge variant="outline" className="bg-orange-100 text-orange-700 border-orange-200">Pending Reconciliation</Badge>
                                )}
                            </div>
                        ))}
                    </div>
                </div>
            )}

            <style jsx global>{`
                @media print {
                    @page { size: auto; margin: 15mm; }
                    body { -webkit-print-color-adjust: exact; }
                }
            `}</style>
        </Card>
    )
}
