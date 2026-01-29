'use client'

import { useState, useEffect } from 'react'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Button } from '@/components/ui/button'
import { Calculator, ChevronDown, ChevronUp, RefreshCcw, Banknote, Coins } from 'lucide-react'
import { cn } from '@/lib/utils'

interface CashDenominationInputProps {
    value: number
    onChange: (value: number) => void
}

const DENOMINATIONS = [
    { value: 200, label: '200 EGP', type: 'bill' },
    { value: 100, label: '100 EGP', type: 'bill' },
    { value: 50, label: '50 EGP', type: 'bill' },
    { value: 20, label: '20 EGP', type: 'bill' },
    { value: 10, label: '10 EGP', type: 'bill' },
    { value: 5, label: '5 EGP', type: 'coin' }, // Often bills but can be treated as small
    { value: 1, label: '1 EGP', type: 'coin' },
    { value: 0.5, label: '0.50 EGP', type: 'coin' },
]

export function CashDenominationInput({ value, onChange }: CashDenominationInputProps) {
    // Determine initial state: If value is 0, start closed. If value > 0, start open.
    const [isOpen, setIsOpen] = useState(false)
    const [counts, setCounts] = useState<Record<number, string>>({})

    // Auto-open if value is externally set to something (editing)
    useEffect(() => {
        if (value > 0 && Object.keys(counts).length === 0) {
            // We can't reverse engineer counts easily from a total without ambiguity.
            // So we just leave counts empty and let user use calculator if they want to OVERRIDE.
            // Or we could set a "Custom Amount" field? 
            // For now, let's just respect the manual calculator flow.
        }
    }, [value])

    const calculateTotal = (currentCounts: Record<number, string>) => {
        return DENOMINATIONS.reduce((sum, denom) => {
            const count = parseFloat(currentCounts[denom.value] || '0')
            return sum + (denom.value * count)
        }, 0)
    }

    const handleCountChange = (denomValue: number, countStr: string) => {
        const newCounts = { ...counts, [denomValue]: countStr }
        setCounts(newCounts)
        const total = calculateTotal(newCounts)
        onChange(total)
    }

    const clearAll = () => {
        setCounts({})
        onChange(0)
    }

    return (
        <div className={cn(
            "border rounded-xl transition-all duration-300 overflow-hidden",
            isOpen ? "bg-white shadow-lg border-primary/20 ring-1 ring-primary/10" : "bg-muted/20 border-transparent hover:bg-muted/30"
        )}>
            {/* Header / Toggle */}
            <div
                className="flex items-center justify-between p-4 cursor-pointer select-none"
                onClick={() => setIsOpen(!isOpen)}
            >
                <div className="flex items-center gap-3">
                    <div className={cn(
                        "p-2 rounded-full transition-colors",
                        isOpen ? "bg-primary/10 text-primary" : "bg-muted text-muted-foreground"
                    )}>
                        <Calculator className="w-5 h-5" />
                    </div>
                    <div>
                        <Label className="font-semibold cursor-pointer">Cash Calculator</Label>
                        <p className="text-xs text-muted-foreground">Count bills & coins</p>
                    </div>
                </div>

                <div className="flex items-center gap-3">
                    {value > 0 && !isOpen && (
                        <span className="font-mono font-bold text-primary bg-primary/5 px-2 py-1 rounded">
                            {value.toLocaleString()} EGP
                        </span>
                    )}
                    <Button variant="ghost" size="sm" className="w-8 h-8 p-0 rounded-full">
                        {isOpen ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
                    </Button>
                </div>
            </div>

            {/* Calculator Body */}
            {isOpen && (
                <div className="p-4 pt-0 animate-in slide-in-from-top-2 fade-in duration-200">
                    <div className="border-t my-2" />

                    <div className="grid grid-cols-2 md:grid-cols-4 gap-3 py-2">
                        {DENOMINATIONS.map((denom) => (
                            <div
                                key={denom.value}
                                className="group relative bg-muted/30 hover:bg-muted/50 rounded-lg p-2 transition-colors border border-transparent hover:border-black/5"
                            >
                                <div className="flex justify-between items-center mb-1.5">
                                    <Label className="text-xs font-semibold text-muted-foreground flex items-center gap-1">
                                        {denom.type === 'bill' ? <Banknote className="w-3 h-3" /> : <Coins className="w-3 h-3" />}
                                        {denom.label}
                                    </Label>
                                </div>
                                <div className="flex items-center gap-2">
                                    <Input
                                        type="number"
                                        min="0"
                                        placeholder="0"
                                        className="h-9 font-mono text-center bg-white shadow-sm border-muted-foreground/20 focus:border-primary"
                                        value={counts[denom.value] || ''}
                                        onChange={(e) => handleCountChange(denom.value, e.target.value)}
                                    />
                                </div>
                                {counts[denom.value] && parseFloat(counts[denom.value]) > 0 && (
                                    <div className="absolute -top-2 -right-1 bg-primary text-primary-foreground text-[10px] font-bold px-1.5 py-0.5 rounded-full shadow-sm">
                                        {(denom.value * parseFloat(counts[denom.value])).toLocaleString()}
                                    </div>
                                )}
                            </div>
                        ))}
                    </div>

                    <div className="flex justify-between items-center pt-4 mt-2 border-t bg-muted/10 -mx-4 -mb-4 p-4">
                        <Button
                            variant="ghost"
                            size="sm"
                            onClick={(e) => { e.stopPropagation(); clearAll(); }}
                            className="text-muted-foreground hover:text-red-500 hover:bg-red-50"
                        >
                            <RefreshCcw className="w-3 h-3 mr-2" /> Reset
                        </Button>
                        <div className="text-right">
                            <span className="text-sm text-muted-foreground mr-2">Total Count:</span>
                            <span className="text-xl font-bold font-mono text-primary">
                                {calculateTotal(counts).toLocaleString()} EGP
                            </span>
                        </div>
                    </div>
                </div>
            )}
        </div>
    )
}
