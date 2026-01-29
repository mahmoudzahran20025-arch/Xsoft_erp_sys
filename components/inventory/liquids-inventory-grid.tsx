'use client'

import { useState, useMemo } from 'react'
import { type ColumnDef } from '@tanstack/react-table'
import { Input } from '@/components/ui/input'
import { Save } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { cn } from '@/lib/utils'
import { useDailyIncoming } from '@/lib/hooks/use-inventory'
import { DataGrid } from '@/components/ui/data-grid'

// ============================================================================
// TYPES
// ============================================================================

export interface SnapshotRow {
    id: string
    product_id: string
    product_code: string
    product_name: string
    category_name?: string
    morning_count: number
    shift_handover: number
    evening_count: number
    sales_reported: number
    expected_closing: number // Kept for interface compatibility
    variance: number
    variance_percentage: number
    notes: string | null
    status: 'draft' | 'approved' | 'locked'
}

interface LiquidsInventoryGridProps {
    data: SnapshotRow[]
    branchId: string
    date: Date
    onUpdate: (id: string, field: string, value: any) => Promise<void>
    onSave: () => Promise<void>
    onApprove?: (id: string) => Promise<void>
    isEditable?: boolean
    isLoading?: boolean
}

// ============================================================================
// EDITABLE CELL COMPONENT
// ============================================================================

interface EditableCellProps {
    value: number
    onChange: (value: number) => void
    readonly?: boolean
    autoCalculated?: boolean
    hasError?: boolean
}

function EditableCell({
    value,
    onChange,
    readonly = false,
    autoCalculated = false,
    hasError = false,
}: EditableCellProps) {
    // Direct edit without local state for smoother grid experience
    // or keep local state if performance is an issue. 
    // Given DataGrid usually handles this, let's keep it simple.
    // However, for number inputs, local state is often better to prevent cursor jumping.
    const [localValue, setLocalValue] = useState((value ?? 0).toString())

    // Update local state when prop changes
    useMemo(() => {
        setLocalValue((value ?? 0).toString())
    }, [value])

    const handleBlur = () => {
        const numValue = parseFloat(localValue)
        if (!isNaN(numValue) && numValue !== value) {
            onChange(numValue)
        } else {
            setLocalValue((value ?? 0).toString())
        }
    }

    const handleKeyDown = (e: React.KeyboardEvent) => {
        if (e.key === 'Enter') {
            handleBlur()
        } else if (e.key === 'Escape') {
            setLocalValue(value.toString())
            const target = e.currentTarget as HTMLElement
            target.blur()
        }
    }

    if (readonly || autoCalculated) {
        return (
            <div
                className={cn(
                    'px-3 py-2 text-right font-mono',
                    autoCalculated && 'bg-yellow-50 italic cursor-not-allowed text-stone-600',
                    readonly && 'bg-gray-50 text-gray-400'
                )}
            >
                {(value ?? 0).toFixed(2)}
            </div>
        )
    }

    // Always render input for "Excel-like" feel in the active grid
    return (
        <Input
            type="number"
            step="0.01"
            value={localValue}
            onChange={(e) => setLocalValue(e.target.value)}
            onBlur={handleBlur}
            onKeyDown={handleKeyDown}
            className={cn(
                'h-8 text-right font-mono border-transparent hover:border-input focus:border-primary bg-transparent',
                hasError && 'border-red-500 focus-visible:ring-red-500'
            )}
        />
    )
}
// Add useState import back since I removed it from top but reused Render implementation
// Removed extra import

// ============================================================================
// MAIN COMPONENT
// ============================================================================

export function LiquidsInventoryGrid({
    data,
    branchId,
    date,
    onUpdate,
    onSave,
    headerActions: externalHeaderActions,
    isEditable = true,
    isLoading = false,
    onApprove,
}: LiquidsInventoryGridProps & { headerActions?: React.ReactNode }) {
    // Fetch Daily Incoming
    const { data: incomingData } = useDailyIncoming(branchId, date)
    const [editedRows, setEditedRows] = useState<Set<string>>(new Set())

    // Mock Average Daily Demand (To be replaced with real hook later)
    // Map product_id -> avg value
    const averageDailyDemand = useMemo(() => {
        const map = new Map<string, number>()
        // Determine average based on history (Placeholder logic)
        // In real app, this would come from a useProductStats() hook
        data.forEach(row => {
            map.set(row.product_id, Math.floor(Math.random() * 20) + 5)
        })
        return map
    }, [data])

    const handleCellUpdate = async (rowId: string, field: string, value: any) => {
        // Optimistic update
        await onUpdate(rowId, field, value)
        setEditedRows((prev) => new Set(prev).add(rowId))
    }

    const columns = useMemo<ColumnDef<SnapshotRow>[]>(
        () => [
            {
                accessorKey: 'category_name',
                header: 'الفئة',
                cell: ({ row }) => row.original.category_name,
                enableHiding: true, // Allow hiding
            },
            {
                accessorKey: 'product_name',
                header: 'الصنف',
                cell: ({ row }) => (
                    <div className="flex flex-col">
                        <span className="font-medium">{row.original.product_name}</span>
                        <span className="text-[10px] text-muted-foreground">{row.original.product_code}</span>
                    </div>
                ),
                footer: 'الإجمالي',
                size: 200,
                enableSorting: true,
            },
            {
                id: 'avg_demand',
                header: 'متوسط الطلب',
                cell: ({ row }) => {
                    const avg = averageDailyDemand.get(row.original.product_id) || 0
                    return (
                        <div className="px-3 py-2 text-right font-mono text-xs text-muted-foreground bg-slate-50">
                            {avg.toFixed(1)}
                        </div>
                    )
                },
                size: 90,
            },
            {
                accessorKey: 'morning_count',
                header: 'رصيد الافتتاح',
                cell: ({ row }) => (
                    <div className="px-3 py-2 text-right font-mono bg-gray-50 text-gray-600">
                        {(row.original.morning_count ?? 0).toFixed(2)}
                    </div>
                ),
                footer: ({ table }) => {
                    const total = table.getFilteredRowModel().rows.reduce((sum, row) => sum + (row.original.morning_count || 0), 0)
                    return <div className="text-right px-3 font-mono">{total.toFixed(2)}</div>
                },
                size: 100,
            },
            {
                id: 'incoming',
                header: 'الوارد',
                cell: ({ row }) => {
                    const incoming = incomingData?.[row.original.product_id] ?? 0
                    return (
                        <div className="px-3 py-2 text-right font-mono bg-gray-50 text-gray-600">
                            {incoming.toFixed(2)}
                        </div>
                    )
                },
                footer: ({ table }) => {
                    const total = table.getFilteredRowModel().rows.reduce((sum, row) => sum + (incomingData?.[row.original.product_id] ?? 0), 0)
                    return <div className="text-right px-3 font-mono">{total.toFixed(2)}</div>
                },
                size: 100,
            },
            {
                accessorKey: 'shift_handover',
                header: 'الاستلام',
                cell: ({ row }) => (
                    <EditableCell
                        value={row.original.shift_handover}
                        onChange={(value) =>
                            handleCellUpdate(row.original.id, 'shift_handover', value)
                        }
                        readonly={!isEditable || (row.original.status && row.original.status !== 'draft')}
                    />
                ),
                footer: ({ table }) => {
                    const total = table.getFilteredRowModel().rows.reduce((sum, row) => sum + (row.original.shift_handover || 0), 0)
                    return <div className="text-right px-3 font-mono">{total.toFixed(2)}</div>
                },
                size: 120,
            },
            {
                accessorKey: 'evening_count',
                header: 'الإغلاق',
                cell: ({ row }) => (
                    <EditableCell
                        value={row.original.evening_count}
                        onChange={(value) =>
                            handleCellUpdate(row.original.id, 'evening_count', value)
                        }
                        readonly={!isEditable || (row.original.status && row.original.status !== 'draft')}
                    />
                ),
                footer: ({ table }) => {
                    const total = table.getFilteredRowModel().rows.reduce((sum, row) => sum + (row.original.evening_count || 0), 0)
                    return <div className="text-right px-3 font-mono">{total.toFixed(2)}</div>
                },
                size: 120,
            },
            {
                id: 'morning_consumption',
                header: 'استهلاك الصباح',
                cell: ({ row }) => {
                    const incoming = incomingData?.[row.original.product_id] ?? 0
                    const cons = (row.original.morning_count + incoming) - row.original.shift_handover
                    return (
                        <div className="px-3 py-2 text-right font-mono bg-yellow-50/50 text-gray-700">
                            {cons.toFixed(2)}
                        </div>
                    )
                },
                footer: ({ table }) => {
                    const total = table.getFilteredRowModel().rows.reduce((sum, row) => {
                        const incoming = incomingData?.[row.original.product_id] ?? 0
                        const cons = (row.original.morning_count + incoming) - row.original.shift_handover
                        return sum + cons
                    }, 0)
                    return <div className="text-right px-3 font-mono">{total.toFixed(2)}</div>
                },
                size: 130,
            },
            {
                id: 'evening_consumption',
                header: 'استهلاك المساء',
                cell: ({ row }) => {
                    const cons = row.original.shift_handover - row.original.evening_count
                    return (
                        <div className="px-3 py-2 text-right font-mono bg-yellow-50/50 text-gray-700">
                            {cons.toFixed(2)}
                        </div>
                    )
                },
                footer: ({ table }) => {
                    const total = table.getFilteredRowModel().rows.reduce((sum, row) => {
                        const cons = row.original.shift_handover - row.original.evening_count
                        return sum + cons
                    }, 0)
                    return <div className="text-right px-3 font-mono">{total.toFixed(2)}</div>
                },
                size: 130,
            },
            {
                id: 'total_consumption',
                header: 'إجمالي الاستهلاك',
                cell: ({ row }) => {
                    const incoming = incomingData?.[row.original.product_id] ?? 0
                    const total = (row.original.morning_count + incoming) - row.original.evening_count
                    return (
                        <div className="px-3 py-2 text-right font-mono font-bold bg-blue-50 text-blue-700">
                            {total.toFixed(2)}
                        </div>
                    )
                },
                footer: ({ table }) => {
                    const total = table.getFilteredRowModel().rows.reduce((sum, row) => {
                        const incoming = incomingData?.[row.original.product_id] ?? 0
                        const total = (row.original.morning_count + incoming) - row.original.evening_count
                        return sum + total
                    }, 0)
                    return <div className="text-right px-3 font-mono font-bold">{total.toFixed(2)}</div>
                },
                size: 130,
            },
            {
                accessorKey: 'status',
                header: 'الحالة',
                cell: ({ row }) => (
                    <Badge variant={row.original.status === 'approved' ? 'default' : 'outline'}>
                        {row.original.status === 'approved' ? 'معتمد' : 'مسودة'}
                    </Badge>
                ),
            },
        ],
        [isEditable, isLoading, incomingData, averageDailyDemand]
    )


    const headerActions = (
        <div className="flex items-center gap-2">
            {editedRows.size > 0 && (
                <span className="text-sm text-muted-foreground animate-pulse">
                    {editedRows.size} modifications pending...
                </span>
            )}

            {externalHeaderActions}

            <Button
                onClick={onSave}
                disabled={isLoading || editedRows.size === 0}
                size="sm"
                className={cn(editedRows.size > 0 && "bg-blue-600 hover:bg-blue-700 text-white")}
            >
                <Save className="h-4 w-4 mr-2" />
                حفظ التعديلات
            </Button>
        </div>
    )

    return (
        <DataGrid
            data={data}
            columns={columns}
            searchable
            searchPlaceholder="Search liquids..."
            loading={isLoading}
            frozenColumns={1}
            headerActions={headerActions}
            initialGrouping={['category_name']}
        />
    )
}
