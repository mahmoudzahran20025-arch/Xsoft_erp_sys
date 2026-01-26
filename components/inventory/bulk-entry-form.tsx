'use client'

import { useState } from 'react'
import { Plus, Trash2, Loader2, Package } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select'
import { Card, CardContent } from '@/components/ui/card'
import { createInventoryBatch } from '@/lib/actions/inventory'
import { toast } from 'sonner'

interface Product {
    id: string
    code: string
    name: string
}

interface BulkInventoryEntryFormProps {
    products: Product[]
    branchId: string
    onSuccess?: () => void
}

interface Entry {
    id: string
    productId: string
    quantity: number
    notes: string
}

export function BulkInventoryEntryForm({ products, branchId, onSuccess }: BulkInventoryEntryFormProps) {
    const [entries, setEntries] = useState<Entry[]>([
        { id: crypto.randomUUID(), productId: '', quantity: 0, notes: '' }
    ])
    const [isSubmitting, setIsSubmitting] = useState(false)
    const [type, setType] = useState<'delivery' | 'audit' | 'return'>('delivery')

    const addEntry = () => {
        setEntries([...entries, { id: crypto.randomUUID(), productId: '', quantity: 0, notes: '' }])
    }

    const removeEntry = (id: string) => {
        if (entries.length === 1) return
        setEntries(entries.filter(e => e.id !== id))
    }

    const updateEntry = (id: string, updates: Partial<Entry>) => {
        setEntries(entries.map(e => e.id === id ? { ...e, ...updates } : e))
    }

    const handleSubmit = async () => {
        const validEntries = entries.filter(e => e.productId && e.quantity !== 0)

        if (validEntries.length === 0) {
            toast.error('Please add at least one valid entry with product and quantity')
            return
        }

        setIsSubmitting(true)
        try {
            const result = await createInventoryBatch({
                type,
                movements: validEntries.map(e => ({
                    product_id: e.productId,
                    branch_id: branchId,
                    movement_type: type === 'delivery' ? 'purchase' : type === 'return' ? 'return' : 'adjustment',
                    quantity: e.quantity,
                    notes: e.notes
                }))
            })

            if (result.success) {
                toast.success(`Batch ${type} recorded successfully`)
                setEntries([{ id: crypto.randomUUID(), productId: '', quantity: 0, notes: '' }])
                onSuccess?.()
            } else {
                toast.error(result.error || 'Failed to process batch')
            }
        } catch (error) {
            toast.error('An unexpected error occurred')
        } finally {
            setIsSubmitting(false)
        }
    }

    return (
        <div className="space-y-4">
            <div className="flex items-center justify-between gap-4 py-2 border-b">
                <div className="flex items-center gap-2">
                    <Package className="h-5 w-5 text-muted-foreground" />
                    <h3 className="font-semibold">Bulk Entry Mode</h3>
                </div>
                <Select value={type} onValueChange={(v: any) => setType(v)}>
                    <SelectTrigger className="w-[180px]">
                        <SelectValue placeholder="Operation Type" />
                    </SelectTrigger>
                    <SelectContent>
                        <SelectItem value="delivery">Delivery (Purchase)</SelectItem>
                        <SelectItem value="audit">Audit Adjustment</SelectItem>
                        <SelectItem value="return">Customer Return</SelectItem>
                    </SelectContent>
                </Select>
            </div>

            <div className="space-y-3 max-h-[400px] overflow-y-auto pr-2">
                {entries.map((entry, index) => (
                    <div key={entry.id} className="flex items-start gap-3 p-3 bg-muted/30 rounded-lg border border-transparent hover:border-muted-foreground/20 transition-all">
                        <div className="flex-1 flex flex-col gap-2">
                            <Select
                                value={entry.productId}
                                onValueChange={(v) => updateEntry(entry.id, { productId: v })}
                            >
                                <SelectTrigger className="bg-background">
                                    <SelectValue placeholder="Select product..." />
                                </SelectTrigger>
                                <SelectContent>
                                    {products.map(p => (
                                        <SelectItem key={p.id} value={p.id}>{p.name} ({p.code})</SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                            <Input
                                placeholder="Internal notes (optional)"
                                value={entry.notes}
                                onChange={(e) => updateEntry(entry.id, { notes: e.target.value })}
                                className="h-8 text-xs bg-background"
                            />
                        </div>

                        <div className="w-32 flex flex-col gap-2">
                            <Input
                                type="number"
                                placeholder="Qty"
                                value={entry.quantity || ''}
                                onChange={(e) => updateEntry(entry.id, { quantity: Number(e.target.value) })}
                                className="bg-background"
                            />
                            <Button
                                variant="ghost"
                                size="icon"
                                onClick={() => removeEntry(entry.id)}
                                className="h-8 w-8 text-destructive hover:bg-destructive/10 self-end"
                                disabled={entries.length === 1}
                            >
                                <Trash2 className="h-4 w-4" />
                            </Button>
                        </div>
                    </div>
                ))}
            </div>

            <div className="flex items-center justify-between gap-4 pt-4 border-t">
                <Button variant="outline" size="sm" onClick={addEntry} className="gap-2">
                    <Plus className="h-4 w-4" /> Add Item
                </Button>

                <div className="flex gap-2">
                    <Button variant="ghost" size="sm" onClick={() => setEntries([{ id: crypto.randomUUID(), productId: '', quantity: 0, notes: '' }])}>
                        Clear All
                    </Button>
                    <Button size="sm" onClick={handleSubmit} disabled={isSubmitting} className="min-w-[120px]">
                        {isSubmitting ? (
                            <><Loader2 className="mr-2 h-4 w-4 animate-spin" /> Saving...</>
                        ) : (
                            'Process Batch'
                        )}
                    </Button>
                </div>
            </div>
        </div>
    )
}
