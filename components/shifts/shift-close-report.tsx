'use client'

import { useState } from 'react'
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Separator } from '@/components/ui/separator'
import { Loader2, DollarSign, AlertTriangle, CheckCircle, Receipt, ArrowRight, CreditCard, Wallet, AlertOctagon } from 'lucide-react'
import { toast } from 'sonner'
import { CashDenominationInput } from './cash-denomination-input'
import { cn } from '@/lib/utils'

interface ShiftFinancials {
    total_sales: number
    total_expenses: number
    expected_cash: number
    net_cash: number
    documents: {
        expenses: any[]
        sales: any[]
        payouts?: any[]
    }
}

interface ShiftCloseReportProps {
    shift: any
    financials: ShiftFinancials
    onCloseShift: (data: any) => Promise<void>
    isPending?: boolean
}

export function ShiftCloseReport({ shift, financials, onCloseShift, isPending = false }: ShiftCloseReportProps) {
    const [actualCash, setActualCash] = useState<string>('')
    const [visaSales, setVisaSales] = useState<string>('')
    const [creditSales, setCreditSales] = useState<string>('')
    const [waffarhaSales, setWaffarhaSales] = useState<string>('')
    const [discrepancyReason, setDiscrepancyReason] = useState('')

    // Calculations
    const totalNonCash = (parseFloat(visaSales) || 0) + (parseFloat(creditSales) || 0) + (parseFloat(waffarhaSales) || 0)
    const netExpectedCash = financials.expected_cash - totalNonCash
    const actual = parseFloat(actualCash) || 0
    const variance = actual - netExpectedCash
    const hasVariance = Math.abs(variance) > 5
    const isShortage = variance < -5
    const isOverage = variance > 5

    const handleSubmit = () => {
        if (hasVariance && !discrepancyReason.trim()) {
            toast.error('Please provide a reason for the cash discrepancy.')
            return
        }
        onCloseShift({
            closing_balance: actual,
            visa_amount: parseFloat(visaSales) || 0,
            credit_amount: parseFloat(creditSales) || 0,
            waffarha_amount: parseFloat(waffarhaSales) || 0,
            discrepancy_reason: discrepancyReason,
            notes: hasVariance ? `Variance: ${variance.toFixed(2)}` : 'Balanced Close'
        })
    }

    return (
        <div className="relative max-w-5xl mx-auto">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">

                {/* LEFT COLUMN: INPUTS */}
                <div className="lg:col-span-7 space-y-6">
                    {/* 1. Cash Input */}
                    <Card className="border-l-4 border-l-primary shadow-sm">
                        <CardHeader>
                            <CardTitle className="text-lg flex items-center gap-2">
                                <Wallet className="w-5 h-5 text-primary" />
                                1. Cash Drawer Count
                            </CardTitle>
                            <CardDescription>Enter total physical cash found in the drawer.</CardDescription>
                        </CardHeader>
                        <CardContent>
                            <div className="bg-muted/10 p-6 rounded-xl flex flex-col items-center justify-center mb-4 border border-dashed border-primary/20">
                                <span className="text-sm text-muted-foreground mb-1 uppercase tracking-wider font-semibold">Total Cash</span>
                                <div className="text-4xl font-black text-primary font-mono tracking-tight">
                                    {actual.toLocaleString('en-US', { style: 'currency', currency: 'EGP' })}
                                </div>
                            </div>

                            <CashDenominationInput
                                value={parseFloat(actualCash) || 0}
                                onChange={(val) => setActualCash(val.toString())}
                            />
                        </CardContent>
                    </Card>

                    {/* 2. Non-Cash Input */}
                    <Card className="shadow-sm">
                        <CardHeader>
                            <CardTitle className="text-lg flex items-center gap-2">
                                <CreditCard className="w-5 h-5 text-blue-600" />
                                2. Non-Cash Transactions
                            </CardTitle>
                            <CardDescription>Enter totals from card terminals and apps.</CardDescription>
                        </CardHeader>
                        <CardContent>
                            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                                <div className="space-y-1.5">
                                    <label className="text-sm font-medium text-muted-foreground ml-1">Visa / MasterCard</label>
                                    <div className="relative">
                                        <Input
                                            type="number"
                                            step="0.5"
                                            placeholder="0.00"
                                            className="pl-8 font-mono bg-blue-50/30 border-blue-100 focus:border-blue-400 focus:ring-blue-400/20"
                                            value={visaSales}
                                            onChange={e => setVisaSales(e.target.value)}
                                        />
                                        <DollarSign className="w-4 h-4 text-blue-400 absolute left-2.5 top-2.5" />
                                    </div>
                                </div>
                                <div className="space-y-1.5">
                                    <label className="text-sm font-medium text-muted-foreground ml-1">Credit / Apps</label>
                                    <Input type="number" step="0.5" placeholder="0.00" className="font-mono" value={creditSales} onChange={e => setCreditSales(e.target.value)} />
                                </div>
                                <div className="space-y-1.5">
                                    <label className="text-sm font-medium text-muted-foreground ml-1">Waffarha</label>
                                    <Input type="number" step="0.5" placeholder="0.00" className="font-mono bg-purple-50/30 border-purple-100 focus:border-purple-400" value={waffarhaSales} onChange={e => setWaffarhaSales(e.target.value)} />
                                </div>
                            </div>
                        </CardContent>
                    </Card>
                </div>

                {/* RIGHT COLUMN: DIGITAL RECEIPT */}
                <div className="lg:col-span-5">
                    <Card className={cn(
                        "sticky top-6 shadow-xl border-t-[6px] overflow-hidden transition-colors duration-500",
                        hasVariance ? (isShortage ? "border-t-red-500 shadow-red-500/10" : "border-t-amber-500 shadow-amber-500/10") : "border-t-green-500 shadow-green-500/10"
                    )}>
                        <div className="bg-muted/50 p-6 border-b border-dashed flex justify-between items-start">
                            <div className="space-y-1">
                                <div className="text-sm font-bold tracking-wider uppercase text-muted-foreground">Shift Summary</div>
                                <div className="text-xs text-muted-foreground">ID: {shift.id.slice(0, 8)}</div>
                            </div>
                            <div className="bg-white p-2 rounded-md shadow-sm">
                                <Receipt className="w-6 h-6 text-foreground/70" />
                            </div>
                        </div>

                        <CardContent className="p-6 space-y-4 font-mono text-sm leading-relaxed">
                            {/* Breakdown */}
                            <div className="space-y-2">
                                <div className="flex justify-between">
                                    <span className="text-muted-foreground">Opening Float</span>
                                    <span>{shift.opening_balance.toFixed(2)}</span>
                                </div>
                                <div className="flex justify-between font-bold text-foreground">
                                    <span>Total Sales</span>
                                    <span>{financials.total_sales.toFixed(2)}</span>
                                </div>
                                <div className="flex justify-between text-red-600">
                                    <span>Expenses & Payouts</span>
                                    <span>-{(financials.total_expenses + (financials.documents.payouts?.reduce((a: any, b: any) => a + b.amount, 0) || 0)).toFixed(2)}</span>
                                </div>
                            </div>

                            <Separator className="border-dashed my-4 opacity-50" />

                            <div className="space-y-2">
                                <div className="flex justify-between items-center text-muted-foreground text-xs uppercase tracking-wider">
                                    <span>Non-Cash Deductions</span>
                                </div>
                                <div className="flex justify-between pl-2 border-l-2 border-blue-100">
                                    <span>Visa/Credit/Apps</span>
                                    <span>-{totalNonCash.toFixed(2)}</span>
                                </div>
                            </div>

                            <Separator className="bg-foreground py-[1px] my-4" />

                            {/* Totals */}
                            <div className="space-y-3">
                                <div className="flex justify-between items-center text-base">
                                    <span className="font-semibold text-muted-foreground">Expected Cash:</span>
                                    <span className="font-bold">{netExpectedCash.toFixed(2)}</span>
                                </div>
                                <div className="flex justify-between items-center text-lg bg-muted/30 p-2 -mx-2 rounded">
                                    <span className="font-bold flex items-center gap-2">
                                        <Wallet className="w-4 h-4" /> ACTUAL:
                                    </span>
                                    <span className={cn("font-black text-xl",
                                        hasVariance ? "text-foreground" : "text-green-600"
                                    )}>
                                        {actual.toFixed(2)}
                                    </span>
                                </div>
                            </div>

                            {/* Variance Result */}
                            {hasVariance ? (
                                <div className={cn(
                                    "mt-6 p-4 rounded-lg flex flex-col items-center gap-2 text-center animate-in zoom-in-50",
                                    isShortage ? "bg-red-50 text-red-700" : "bg-amber-50 text-amber-700"
                                )}>
                                    <div className="flex items-center gap-2 font-bold uppercase tracking-widest text-xs">
                                        {isShortage ? <AlertOctagon className="w-4 h-4" /> : <AlertTriangle className="w-4 h-4" />}
                                        {isShortage ? "Shortage" : "Overage"}
                                    </div>
                                    <div className="text-3xl font-black">
                                        {variance > 0 ? '+' : ''}{variance.toFixed(2)}
                                    </div>
                                    <p className="text-xs opacity-70 px-4">
                                        Justification is required to close this shift.
                                    </p>
                                </div>
                            ) : (
                                <div className="mt-6 bg-green-50 text-green-700 p-4 rounded-lg flex flex-col items-center justify-center gap-1 text-center animate-in zoom-in-50">
                                    <CheckCircle className="w-8 h-8 mb-1" />
                                    <span className="font-bold text-lg">PERFECT MATCH</span>
                                    <span className="text-xs opacity-80 uppercase tracking-widest">Balanced</span>
                                </div>
                            )}

                        </CardContent>

                        <CardFooter className="flex flex-col gap-3 pt-2 pb-6 px-6 bg-muted/10 border-t">
                            {hasVariance && (
                                <div className="w-full">
                                    <label className="text-xs font-semibold text-muted-foreground mb-1.5 block">Reason Required</label>
                                    <Input
                                        placeholder="e.g. 'Missing receipt', 'Tip jar mixup'..."
                                        value={discrepancyReason}
                                        onChange={(e) => setDiscrepancyReason(e.target.value)}
                                        className="bg-white border-red-200 focus:border-red-400 focus:ring-red-400/20 placeholder:text-red-300"
                                    />
                                </div>
                            )}

                            <Button
                                className={cn(
                                    "w-full h-12 text-lg font-bold shadow-lg transition-all hover:scale-[1.02]",
                                    hasVariance ? "bg-red-600 hover:bg-red-700 text-white shadow-red-500/20" : "bg-green-600 hover:bg-green-700 text-white shadow-green-500/20"
                                )}
                                onClick={handleSubmit}
                                disabled={isPending || (hasVariance && !discrepancyReason) || actual === 0}
                            >
                                {isPending ? <Loader2 className="mr-2 h-5 w-5 animate-spin" /> :
                                    hasVariance ? <span className="flex items-center">Confirm with Variance <ArrowRight className="ml-2 w-5 h-5" /></span> :
                                        <span className="flex items-center">Close Shift <CheckCircle className="ml-2 w-5 h-5" /></span>}
                            </Button>
                        </CardFooter>
                    </Card>
                </div>
            </div>
        </div>
    )
}
