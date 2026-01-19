'use client'

import { useState, useMemo } from 'react'
import {
  useReactTable,
  getCoreRowModel,
  getSortedRowModel,
  getFilteredRowModel,
  flexRender,
  type ColumnDef,
  type SortingState,
  type ColumnFiltersState,
} from '@tanstack/react-table'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Search, Save, Check, AlertTriangle, AlertCircle } from 'lucide-react'
import { cn } from '@/lib/utils'

// ============================================================================
// TYPES
// ============================================================================

export interface SnapshotRow {
  id: string
  product_id: string
  product_code: string
  product_name: string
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
  const [localValue, setLocalValue] = useState(value.toString())

  const handleBlur = () => {
    setIsEditing(false)
    const numValue = parseFloat(localValue)
    if (!isNaN(numValue) && numValue !== value) {
      onChange(numValue)
    } else {
      setLocalValue(value.toString())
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
        {value.toFixed(2)}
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
      {value.toFixed(2)}
    </div>
  )
}

// ============================================================================
// MAIN COMPONENT
// ============================================================================

export function DailySnapshotGrid({
  data,
  onUpdate,
  onSave,
  onApprove,
  isEditable = true,
  isLoading = false,
}: DailySnapshotGridProps) {
  const [sorting, setSorting] = useState<SortingState>([])
  const [columnFilters, setColumnFilters] = useState<ColumnFiltersState>([])
  const [globalFilter, setGlobalFilter] = useState('')
  const [editedRows, setEditedRows] = useState<Set<string>>(new Set())

  // Track local edits
  const [localData, setLocalData] = useState(data)

  // Update local data when prop changes
  useMemo(() => {
    setLocalData(data)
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
        accessorKey: 'product_code',
        header: 'Code',
        cell: ({ row }) => (
          <div className="font-medium text-sm">{row.original.product_code}</div>
        ),
        size: 100,
      },
      {
        accessorKey: 'product_name',
        header: 'Product',
        cell: ({ row }) => (
          <div className="font-medium">{row.original.product_name}</div>
        ),
        size: 200,
      },
      {
        accessorKey: 'morning_count',
        header: 'Morning Count',
        cell: ({ row }) => (
          <EditableCell
            value={row.original.morning_count}
            onChange={(value) =>
              handleCellUpdate(row.original.id, 'morning_count', value)
            }
            readonly={!isEditable || row.original.status !== 'draft'}
          />
        ),
        size: 120,
      },
      {
        accessorKey: 'shift_handover',
        header: 'Shift Handover',
        cell: ({ row }) => (
          <EditableCell
            value={row.original.shift_handover}
            onChange={(value) =>
              handleCellUpdate(row.original.id, 'shift_handover', value)
            }
            readonly={!isEditable || row.original.status !== 'draft'}
          />
        ),
        size: 120,
      },
      {
        accessorKey: 'sales_reported',
        header: 'Sales Reported',
        cell: ({ row }) => (
          <EditableCell
            value={row.original.sales_reported}
            onChange={(value) =>
              handleCellUpdate(row.original.id, 'sales_reported', value)
            }
            readonly={!isEditable || row.original.status !== 'draft'}
          />
        ),
        size: 120,
      },
      {
        accessorKey: 'expected_closing',
        header: 'Expected Closing',
        cell: ({ row }) => (
          <EditableCell
            value={row.original.expected_closing}
            onChange={() => {}}
            autoCalculated
          />
        ),
        size: 140,
      },
      {
        accessorKey: 'evening_count',
        header: 'Evening Count',
        cell: ({ row }) => (
          <EditableCell
            value={row.original.evening_count}
            onChange={(value) =>
              handleCellUpdate(row.original.id, 'evening_count', value)
            }
            readonly={!isEditable || row.original.status !== 'draft'}
          />
        ),
        size: 120,
      },
      {
        accessorKey: 'variance',
        header: 'Variance',
        cell: ({ row }) => {
          const severity = getVarianceSeverity(row.original.variance_percentage)
          return (
            <div
              className={cn(
                'px-3 py-2 text-right font-mono font-semibold',
                severity === 'critical' && 'bg-red-100 text-red-700',
                severity === 'warning' && 'bg-yellow-100 text-yellow-700',
                severity === 'normal' && 'bg-green-50 text-green-700'
              )}
            >
              {row.original.variance.toFixed(2)}
            </div>
          )
        },
        size: 100,
      },
      {
        accessorKey: 'variance_percentage',
        header: 'Variance %',
        cell: ({ row }) => {
          const severity = getVarianceSeverity(row.original.variance_percentage)
          return (
            <div
              className={cn(
                'px-3 py-2 text-right font-mono font-semibold flex items-center justify-end gap-1',
                severity === 'critical' && 'bg-red-100 text-red-700',
                severity === 'warning' && 'bg-yellow-100 text-yellow-700',
                severity === 'normal' && 'bg-green-50 text-green-700'
              )}
            >
              {severity === 'critical' && <AlertCircle className="h-4 w-4" />}
              {severity === 'warning' && <AlertTriangle className="h-4 w-4" />}
              {row.original.variance_percentage.toFixed(2)}%
            </div>
          )
        },
        size: 120,
      },
      {
        accessorKey: 'status',
        header: 'Status',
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
            {row.original.status}
          </Badge>
        ),
        size: 100,
      },
      {
        id: 'actions',
        header: 'Actions',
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
                Approve
              </Button>
            )}
          </div>
        ),
        size: 120,
      },
    ],
    [isEditable, isLoading, onApprove]
  )

  const table = useReactTable({
    data: localData,
    columns,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    onSortingChange: setSorting,
    onColumnFiltersChange: setColumnFilters,
    onGlobalFilterChange: setGlobalFilter,
    state: {
      sorting,
      columnFilters,
      globalFilter,
    },
  })

  return (
    <div className="space-y-4">
      {/* Toolbar */}
      <div className="flex items-center justify-between gap-4">
        <div className="flex items-center gap-2 flex-1">
          <div className="relative flex-1 max-w-sm">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
            <Input
              placeholder="Search products..."
              value={globalFilter}
              onChange={(e) => setGlobalFilter(e.target.value)}
              className="pl-9"
            />
          </div>
        </div>

        <div className="flex items-center gap-2">
          {editedRows.size > 0 && (
            <span className="text-sm text-gray-600">
              {editedRows.size} unsaved change{editedRows.size > 1 ? 's' : ''}
            </span>
          )}
          <Button onClick={onSave} disabled={isLoading || editedRows.size === 0}>
            <Save className="h-4 w-4 mr-2" />
            Save Changes
          </Button>
        </div>
      </div>

      {/* Grid */}
      <div className="border rounded-lg overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full border-collapse">
            <thead className="bg-gray-50 sticky top-0 z-10">
              {table.getHeaderGroups().map((headerGroup) => (
                <tr key={headerGroup.id}>
                  {headerGroup.headers.map((header) => (
                    <th
                      key={header.id}
                      className="px-3 py-3 text-left text-xs font-medium text-gray-700 uppercase tracking-wider border-b"
                      style={{ width: header.getSize() }}
                    >
                      {header.isPlaceholder
                        ? null
                        : flexRender(
                            header.column.columnDef.header,
                            header.getContext()
                          )}
                    </th>
                  ))}
                </tr>
              ))}
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {table.getRowModel().rows.map((row) => (
                <tr
                  key={row.id}
                  className={cn(
                    'hover:bg-gray-50 transition-colors',
                    editedRows.has(row.original.id) && 'bg-blue-50'
                  )}
                >
                  {row.getVisibleCells().map((cell) => (
                    <td
                      key={cell.id}
                      className="border-b"
                      style={{ width: cell.column.getSize() }}
                    >
                      {flexRender(cell.column.columnDef.cell, cell.getContext())}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {table.getRowModel().rows.length === 0 && (
          <div className="text-center py-12 text-gray-500">
            No snapshots found. Create your first daily inventory snapshot.
          </div>
        )}
      </div>

      {/* Legend */}
      <div className="flex items-center gap-6 text-sm text-gray-600">
        <div className="flex items-center gap-2">
          <div className="w-4 h-4 bg-yellow-50 border border-yellow-200 rounded" />
          <span>Auto-calculated</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-4 h-4 bg-gray-50 border border-gray-200 rounded" />
          <span>Read-only</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-4 h-4 bg-green-50 border border-green-200 rounded" />
          <span>Normal variance (&lt;2%)</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-4 h-4 bg-yellow-100 border border-yellow-300 rounded" />
          <span>Warning (2-5%)</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-4 h-4 bg-red-100 border border-red-300 rounded" />
          <span>Critical (&gt;5%)</span>
        </div>
      </div>
    </div>
  )
}
