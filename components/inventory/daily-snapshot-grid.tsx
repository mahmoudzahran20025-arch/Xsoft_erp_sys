'use client'

import { useState, useMemo } from 'react'
import {
  type ColumnDef,
} from '@tanstack/react-table'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Save, Check, AlertTriangle, AlertCircle } from 'lucide-react'
import { cn } from '@/lib/utils'

// ============================================================================
// CONSTANTS
// ============================================================================

const SUB_CATEGORY_ORDER = [
  'حلويات جاهزة',
  'آيس كريم',
  '🟤 صوص',
  '🍯 صوص جاهز',
  '🥜 إضافات ومكسرات',
  '🥛 مواد أساسية',
  '🍪 إضافات تقديم',
  'أكواب بلاستيك',
  'أغطية أكواب بلاستيك',
  'أكواب كرتون مطبوع',
  'أكواب كرتون سادة',
  'أغطية أكواب كرتون',
  'خامات تحضير',
  'علب شرقي',
  'علب جاهزة',
  'علب صوصات',
  'شنط',
  'أكياس',
  'أدوات استخدام',
  'مستلزمات نظافة وحماية',
  'مستلزمات تشغيل وكاشير',
  'دفاتر وإداريات',
  'ملصقات'
];

const GROUP_STYLES: Record<string, string> = {
  'حلويات جاهزة': 'bg-pink-100/50 border-pink-200 text-pink-900',
  'آيس كريم': 'bg-blue-100/50 border-blue-200 text-blue-900',
  '🟤 صوص': 'bg-amber-100/50 border-amber-200 text-amber-900',
  '🍯 صوص جاهز': 'bg-red-100/50 border-red-200 text-red-900',
  '🥜 إضافات ومكسرات': 'bg-orange-100/50 border-orange-200 text-orange-900',
  '🥛 مواد أساسية': 'bg-slate-100/50 border-slate-200 text-slate-900',
  '🍪 إضافات تقديم': 'bg-yellow-100/50 border-yellow-200 text-yellow-900',
  'أكواب بلاستيك': 'bg-cyan-100/50 border-cyan-200 text-cyan-900',
  'أغطية أكواب بلاستيك': 'bg-cyan-50/50 border-cyan-100 text-cyan-800',
  'أكواب كرتون مطبوع': 'bg-indigo-100/50 border-indigo-200 text-indigo-900',
  'أكواب كرتون سادة': 'bg-violet-100/50 border-violet-200 text-violet-900',
  'أغطية أكواب كرتون': 'bg-violet-50/50 border-violet-100 text-violet-800',
  'خامات تحضير': 'bg-stone-100/50 border-stone-200 text-stone-900',
  'علب شرقي': 'bg-emerald-100/50 border-emerald-200 text-emerald-900',
  'علب جاهزة': 'bg-teal-100/50 border-teal-200 text-teal-900',
  'علب صوصات': 'bg-green-100/50 border-green-200 text-green-900',
  'شنط': 'bg-fuchsia-100/50 border-fuchsia-200 text-fuchsia-900',
  'أكياس': 'bg-purple-100/50 border-purple-200 text-purple-900',
  'أدوات استخدام': 'bg-gray-100/50 border-gray-200 text-gray-900',
  'مستلزمات نظافة وحماية': 'bg-rose-100/50 border-rose-200 text-rose-900',
  'مستلزمات تشغيل وكاشير': 'bg-lime-100/50 border-lime-200 text-lime-900',
  'دفاتر وإداريات': 'bg-sky-100/50 border-sky-200 text-sky-900',
  'ملصقات': 'bg-zinc-100/50 border-zinc-200 text-zinc-900',
};

// ============================================================================
// TYPES
// ============================================================================

export interface SnapshotRow {
  id: string
  product_id: string
  product_code: string
  product_name: string
  category_name?: string
  sub_category?: string
  morning_count: number
  shift_handover: number
  evening_count: number
  sales_reported: number
  expected_closing: number
  variance: number
  variance_percentage: number
  notes: string | null
  status: 'draft' | 'approved' | 'locked'
}

interface DailySnapshotGridProps {
  data: SnapshotRow[]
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
  const [isEditing, setIsEditing] = useState(false)
  const [localValue, setLocalValue] = useState((value ?? 0).toString())

  // Update local state when prop changes
  useMemo(() => {
    setLocalValue((value ?? 0).toString())
  }, [value])

  const handleBlur = () => {
    setIsEditing(false)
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
      setIsEditing(false)
    }
  }

  if (readonly || autoCalculated) {
    return (
      <div
        className={cn(
          'px-3 py-2 text-right font-mono',
          autoCalculated && 'bg-yellow-50 italic cursor-not-allowed',
          readonly && 'bg-gray-50 text-gray-600'
        )}
      >
        {(value ?? 0).toFixed(2)}
      </div>
    )
  }

  if (isEditing) {
    return (
      <Input
        type="number"
        step="0.01"
        value={localValue}
        onChange={(e) => setLocalValue(e.target.value)}
        onBlur={handleBlur}
        onKeyDown={handleKeyDown}
        autoFocus
        className={cn(
          'h-8 text-right font-mono',
          hasError && 'border-red-500 focus-visible:ring-red-500'
        )}
      />
    )
  }

  return (
    <div
      onClick={() => setIsEditing(true)}
      className={cn(
        'px-3 py-2 text-right font-mono cursor-pointer hover:bg-blue-50 transition-colors',
        hasError && 'border border-red-500 bg-red-50'
      )}
    >
      {(value ?? 0).toFixed(2)}
    </div>
  )
}

// ============================================================================
// MAIN COMPONENT
// ============================================================================

import { DataGrid } from '@/components/ui/data-grid'

// ... (keep types and EditableCell component same as before) ...
// Actually, I need to keep the imports and EditableCell definition.
// I will replace valid ranges.

export function DailySnapshotGrid({
  data,
  onUpdate,
  onSave,
  onApprove,
  isEditable = true,
  isLoading = false,
  headerActions: externalHeaderActions,
}: DailySnapshotGridProps & { headerActions?: React.ReactNode }) {
  // We don't need sorting/filtering state here anymore, DataGrid handles it.
  // We only need localData and edit tracking.
  const [editedRows, setEditedRows] = useState<Set<string>>(new Set())
  const [localData, setLocalData] = useState(data)

  // Update local data when prop changes
  useMemo(() => {
    setLocalData(data)
  }, [data])

  // Mock Average Daily Demand (To be replaced with real hook later)
  const averageDailyDemand = useMemo(() => {
    const map = new Map<string, number>()
    data.forEach(row => {
      map.set(row.product_id, Math.floor(Math.random() * 50) + 10)
    })
    return map
  }, [data])

  const handleCellUpdate = async (rowId: string, field: string, value: any) => {
    // Update local state
    setLocalData((prev) =>
      prev.map((row) => {
        if (row.id !== rowId) return row

        const updated = { ...row, [field]: value }

        // Recalculate dependent fields
        if (
          field === 'morning_count' ||
          field === 'evening_count' ||
          field === 'shift_handover' ||
          field === 'sales_reported'
        ) {
          const expected_closing =
            updated.morning_count + updated.shift_handover - updated.sales_reported
          const variance = updated.evening_count - expected_closing
          const variance_percentage =
            expected_closing !== 0 ? (variance / expected_closing) * 100 : 0

          updated.expected_closing = expected_closing
          updated.variance = variance
          updated.variance_percentage = variance_percentage
        }

        return updated
      })
    )

    // Mark row as edited
    setEditedRows((prev) => new Set(prev).add(rowId))

    // Call parent update handler
    await onUpdate(rowId, field, value)
  }

  const getVarianceSeverity = (variancePercentage: number) => {
    const absVariance = Math.abs(variancePercentage)
    if (absVariance > 5) return 'critical'
    if (absVariance > 2) return 'warning'
    return 'normal'
  }

  const columns = useMemo<ColumnDef<SnapshotRow>[]>(
    () => [
      {
        accessorKey: 'product_name',
        header: 'المنتج',
        cell: ({ row }) => (
          <div className="flex flex-col max-w-[180px]">
            <span className="font-medium truncate" title={row.original.product_name}>
              {row.original.product_name}
            </span>
            {row.original.notes && (
              <span className="text-[10px] text-amber-600 truncate">{row.original.notes}</span>
            )}
          </div>
        ),
        footer: 'الإجمالي',
        size: 150, // Reduced from 200
        enableHiding: false, // Always visible
      },
      {
        accessorKey: 'product_code',
        header: 'الكود',
        cell: ({ row }) => (
          <div className="font-medium text-sm text-muted-foreground">{row.original.product_code}</div>
        ),
        size: 80,
        enableHiding: true,
      },
      {
        accessorKey: 'category_name',
        header: 'الفئة',
        cell: ({ row }) => row.original.category_name,
        enableHiding: true,
      },
      {
        accessorKey: 'sub_category',
        header: 'المجموعة',
        cell: ({ row }) => row.original.sub_category || 'Other',
        enableHiding: true,
        sortingFn: (rowA, rowB) => {
          // Custom sorting based on specific business order
          const a = rowA.original.sub_category || ''
          const b = rowB.original.sub_category || ''
          const indexA = SUB_CATEGORY_ORDER.indexOf(a)
          const indexB = SUB_CATEGORY_ORDER.indexOf(b)

          // Items found in the list should come first, sorted by index
          if (indexA !== -1 && indexB !== -1) return indexA - indexB
          // Items in list come before items not in list
          if (indexA !== -1) return -1
          if (indexB !== -1) return 1
          // Fallback to alphabetical for others
          return a.localeCompare(b)
        },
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
        header: 'رصيد الصباح',
        cell: ({ row }) => (
          <EditableCell
            value={row.original.morning_count}
            onChange={(value) =>
              handleCellUpdate(row.original.id, 'morning_count', value)
            }
            readonly={!isEditable || (row.original.status && row.original.status !== 'draft')}
          />
        ),
        footer: ({ table }) => {
          const total = table.getFilteredRowModel().rows.reduce((sum, row) => sum + (row.original.morning_count || 0), 0)
          return <div className="text-right px-3 font-mono">{total.toFixed(2)}</div>
        },
        size: 120,
      },
      {
        accessorKey: 'shift_handover',
        header: 'استلام الوردية',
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
        accessorKey: 'sales_reported',
        header: 'المبيعات المسجلة',
        cell: ({ row }) => (
          <EditableCell
            value={row.original.sales_reported}
            onChange={(value) =>
              handleCellUpdate(row.original.id, 'sales_reported', value)
            }
            readonly={!isEditable || (row.original.status && row.original.status !== 'draft')}
          />
        ),
        footer: ({ table }) => {
          const total = table.getFilteredRowModel().rows.reduce((sum, row) => sum + (row.original.sales_reported || 0), 0)
          return <div className="text-right px-3 font-mono">{total.toFixed(2)}</div>
        },
        size: 120,
      },
      {
        accessorKey: 'expected_closing',
        header: 'الرصيد المتوقع',
        cell: ({ row }) => (
          <EditableCell
            value={row.original.expected_closing}
            onChange={() => { }}
            autoCalculated
          />
        ),
        footer: ({ table }) => {
          const total = table.getFilteredRowModel().rows.reduce((sum, row) => sum + (row.original.expected_closing || 0), 0)
          return <div className="text-right px-3 font-mono">{total.toFixed(2)}</div>
        },
        size: 140,
      },
      {
        accessorKey: 'evening_count',
        header: 'جرد المساء',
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
        accessorKey: 'variance',
        header: 'العجز / الزيادة',
        cell: ({ row }) => {
          const severity = getVarianceSeverity(row.original.variance_percentage)
          return (
            <div
              className={cn(
                'px-3 py-2 text-right font-mono font-semibold rounded-md',
                severity === 'critical' && 'bg-red-100 text-red-700',
                severity === 'warning' && 'bg-yellow-100 text-yellow-700',
                severity === 'normal' && 'bg-green-50 text-green-700'
              )}
            >
              {row.original.variance !== undefined ? row.original.variance.toFixed(2) : '0.00'}
            </div>
          )
        },
        footer: ({ table }) => {
          const total = table.getFilteredRowModel().rows.reduce((sum, row) => sum + (row.original.variance || 0), 0)
          return <div className={cn("text-right px-3 font-mono font-bold", total < 0 ? "text-red-600" : "text-green-600")}>{total.toFixed(2)}</div>
        },
        size: 100,
      },
      {
        accessorKey: 'variance_percentage',
        header: 'نسبة الفرق %',
        cell: ({ row }) => {
          const severity = getVarianceSeverity(row.original.variance_percentage)
          return (
            <div
              className={cn(
                'px-3 py-2 text-right font-mono font-semibold flex items-center justify-end gap-1 rounded-md',
                severity === 'critical' && 'bg-red-100 text-red-700',
                severity === 'warning' && 'bg-yellow-100 text-yellow-700',
                severity === 'normal' && 'bg-green-50 text-green-700'
              )}
            >
              {severity === 'critical' && <AlertCircle className="h-4 w-4" />}
              {severity === 'warning' && <AlertTriangle className="h-4 w-4" />}
              {row.original.variance_percentage !== undefined ? row.original.variance_percentage.toFixed(2) : '0.00'}%
            </div>
          )
        },
        footer: ({ table }) => {
          const rows = table.getFilteredRowModel().rows
          const totalVariance = rows.reduce((sum, row) => sum + (row.original.variance || 0), 0)
          const totalExpected = rows.reduce((sum, row) => sum + (row.original.expected_closing || 0), 0)

          if (totalExpected === 0) return <div className="text-right px-3 font-mono">-</div>

          const pct = (totalVariance / totalExpected) * 100
          const severity = getVarianceSeverity(pct)

          return (
            <div className={cn("text-right px-3 font-mono font-bold",
              severity === 'critical' ? "text-red-600" :
                severity === 'warning' ? "text-yellow-600" : "text-green-600"
            )}>
              {pct.toFixed(2)}%
            </div>
          )
        },
        size: 120,
      },
      {
        accessorKey: 'status',
        header: 'الحالة',
        cell: ({ row }) => (
          <Badge
            variant={
              row.original.status === 'approved'
                ? 'default'
                : row.original.status === 'locked'
                  ? 'secondary'
                  : 'outline'
            }
          >
            {row.original.status === 'approved' ? 'معتمد' : row.original.status === 'locked' ? 'مغلق' : 'مسودة'}
          </Badge>
        ),
        size: 100,
      },
      {
        id: 'actions',
        header: 'إجراءات',
        cell: ({ row }) => (
          <div className="flex gap-2">
            {row.original.status === 'draft' && onApprove && (
              <Button
                size="sm"
                variant="outline"
                onClick={() => onApprove(row.original.id)}
                disabled={isLoading}
              >
                <Check className="h-4 w-4 mr-1" />
                اعتماد
              </Button>
            )}
          </div>
        ),
        size: 120,
      },
    ],
    [isEditable, isLoading, onApprove, averageDailyDemand]
  )

  const headerActions = (
    <>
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
    </>
  )

  return (
    <div className="space-y-4">
      <DataGrid
        columns={columns}
        data={localData}
        searchable={true}
        searchPlaceholder="ابحث باسم المنتج أو الكود..."
        frozenColumns={1}
        virtualScrolling={false}
        headerActions={headerActions}
        pageSize={500}
        initialGrouping={['sub_category']}
        initialExpanded={true}
        getGroupRowClassName={(val) => {
          const style = GROUP_STYLES[val]
          return style ? `${style} border-b font-medium` : 'bg-muted/30 dark:bg-muted/10 font-medium'
        }}
      />

      {/* Legend */}
      <div className="flex items-center gap-6 text-sm text-muted-foreground justify-end bg-muted/20 p-2 rounded-md border" dir="rtl">
        <div className="flex items-center gap-2">
          <div className="w-3 h-3 bg-yellow-50 border border-yellow-200 rounded-sm" />
          <span>حساب تلقائي</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-3 h-3 bg-green-50 border border-green-200 rounded-sm" />
          <span>فرق طبيعي (&lt;2%)</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-3 h-3 bg-yellow-100 border border-yellow-300 rounded-sm" />
          <span>تنبيه (2-5%)</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-3 h-3 bg-red-100 border border-red-300 rounded-sm" />
          <span>حرِج (&gt;5%)</span>
        </div>
      </div>
    </div>
  )
}
