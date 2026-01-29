'use client'

import { Document } from '@/lib/actions/documents'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Printer, Calendar, Tag, CreditCard, User, FileText } from 'lucide-react'
import { safeFormatDate } from '@/lib/utils/safe-date-format'

interface FinancialDocumentDetailProps {
    document: Document
}

export function FinancialDocumentDetail({ document }: FinancialDocumentDetailProps) {
    const print = () => window.print()

    const isExpense = document.document_type === 'expense'
    const colorClass = isExpense ? 'text-red-600' : 'text-green-600'

    return (
        <Card className="max-w-3xl mx-auto shadow-md print:shadow-none print:border-none">
            <CardHeader className="border-b bg-muted/10 print:bg-transparent">
                <div className="flex justify-between items-start">
                    <div>
                        <div className="flex items-center gap-3">
                            <CardTitle className="text-2xl font-bold">
                                {document.document_type.toUpperCase()}
                            </CardTitle>
                            <Badge variant="outline" className="text-base px-3 py-0.5">
                                #{document.document_number}
                            </Badge>
                            <Badge className={document.status === 'approved' ? 'bg-green-600' : 'bg-gray-500'}>
                                {document.status.toUpperCase()}
                            </Badge>
                        </div>
                        <p className="text-muted-foreground mt-2 flex items-center gap-2">
                            <Calendar className="h-4 w-4" />
                            {safeFormatDate(document.document_date, 'PPP')}
                        </p>
                    </div>
                    <Button variant="outline" onClick={print} className="print:hidden">
                        <Printer className="h-4 w-4 mr-2" />
                        Print
                    </Button>
                </div>
            </CardHeader>

            <CardContent className="p-8 space-y-8">
                {/* Main Amount Display */}
                <div className="flex flex-col items-center justify-center p-8 bg-muted/10 rounded-xl border border-dashed print:border-solid">
                    <span className="text-muted-foreground text-sm uppercase tracking-wider font-semibold">Total Amount</span>
                    <div className={`text-5xl font-bold mt-2 flex items-start ${colorClass}`}>
                        <span className="text-2xl mt-2 mr-1">$</span>
                        {document.total_amount?.toLocaleString('en-US', { minimumFractionDigits: 2 })}
                    </div>
                </div>

                {/* Details Grid */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="space-y-1">
                        <label className="text-sm text-muted-foreground font-medium flex items-center gap-2">
                            <CreditCard className="h-4 w-4" /> Payment Method
                        </label>
                        <p className="text-lg font-medium capitalize">{document.payment_method || 'Cash'}</p>
                    </div>

                    <div className="space-y-1">
                        <label className="text-sm text-muted-foreground font-medium flex items-center gap-2">
                            <Tag className="h-4 w-4" /> Category
                        </label>
                        <p className="text-lg font-medium capitalize">{(document as any).category || 'General'}</p>
                    </div>

                    <div className="space-y-1">
                        <label className="text-sm text-muted-foreground font-medium flex items-center gap-2">
                            <User className="h-4 w-4" /> Recorded By
                        </label>
                        <p className="text-lg font-medium">{document.created_by}</p>
                    </div>

                    <div className="space-y-1">
                        <label className="text-sm text-muted-foreground font-medium flex items-center gap-2">
                            Branch Context
                        </label>
                        <p className="text-lg font-medium">{document.branch_id}</p>
                    </div>
                </div>

                {/* Notes Section */}
                <div className="bg-muted/10 p-4 rounded-lg">
                    <label className="text-sm text-muted-foreground font-medium flex items-center gap-2 mb-2">
                        <FileText className="h-4 w-4" /> Notes / Description
                    </label>
                    <p className="whitespace-pre-wrap text-base">
                        {document.notes || 'No notes provided.'}
                    </p>
                </div>

            </CardContent>

            <style jsx global>{`
                @media print {
                    @page { size: auto; margin: 20mm; }
                    body { -webkit-print-color-adjust: exact; }
                }
            `}</style>
        </Card>
    )
}
