'use client'

import { DataGrid } from '@/components/ui/data-grid'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Download, RefreshCw } from 'lucide-react'
import type { ColumnDef } from '@tanstack/react-table'

// ============================================================================
// TYPES
// ============================================================================

interface Movement {
  id: string
  product_id: string
  branch_id: string
  movement_type: string
  quantity: number
  reference_type: string | null
  reference_id: string | null
  notes: string | null
  created_at: Date
  created_by: string
  user_name: string | null
  branch_name: string | null
  product_name: string | null
}

interface MovementHistoryProps {
  movements: Movement[]
  loading?: boolean
  onRefresh?: () => void
}

// ============================================================================
// HELPERS
// ============================================================================

const movementTypeColors: Record<string, string> = {
  purchase: 'bg-green-100 text-green-800',
  sale: 'bg-blue-100 text-blue-800',
  transfer_in: 'bg-purple-100 text-purple-800',
  transfer_out: 'bg-orange-100 text-orange-800',
  return: 'bg-cyan-100 text-cyan-800',
  waste: 'bg-red-100 text-red-800',
  adjustment: 'bg-yellow-100 text-yellow-800',
  opening_balance: 'bg-gray-100 text-gray-800',
}

const movementTypeLabels: Record<string, string> = {
  purchase: 'Purchase',
  sale: 'Sale',
  transfer_in: 'Transfer In',
  transfer_out: 'Transfer Out',
  return: 'Return',
  waste: 'Waste',
  adjustment: 'Adjustment',
  opening_balance: 'Opening Balance',
}

// ============================================================================
// COMPONENT
// ============================================================================

/**
 * Movement History Component
 * Requirements: 4.7, 4.8, 4.11
 * 
 * Displays audit trail of all inventory movements with:
 * - Movement type badges
 * - User and timestamp information
 * - Reference traceability
 */
export function MovementHistory({
  movements,
  loading = false,
  onRefresh,
}: MovementHistoryProps) {
  // Define columns
  const columns: ColumnDef<Movement>[] = [
    {
      accessorKey: 'created_at',
      header: 'DATE & TIME',
      cell: ({ row }) => (
        <div className="text-sm">
          {new Date(row.original.created_at).toLocaleString()}
        </div>
      ),
    },
    {
      accessorKey: 'product_name',
      header: 'PRODUCT',
      cell: ({ row }) => (
        <div className="font-medium">{row.original.product_name || 'Unknown'}</div>
      ),
    },
    {
      accessorKey: 'branch_name',
      header: 'BRANCH',
      cell: ({ row }) => (
        <div className="text-sm">{row.original.branch_name || 'Unknown'}</div>
      ),
    },
    {
      accessorKey: 'movement_type',
      header: 'TYPE',
      cell: ({ row }) => {
        const type = row.original.movement_type
        return (
          <Badge className={movementTypeColors[type] || 'bg-gray-100 text-gray-800'}>
            {movementTypeLabels[type] || type}
          </Badge>
        )
      },
    },
    {
      accessorKey: 'quantity',
      header: 'QUANTITY',
      cell: ({ row }) => {
        const quantity = row.original.quantity
        return (
          <div
            className={`text-right font-semibold ${
              quantity > 0 ? 'text-green-600' : 'text-red-600'
            }`}
          >
            {quantity > 0 ? '+' : ''}
            {quantity.toFixed(2)}
          </div>
        )
      },
    },
    {
      accessorKey: 'reference_type',
      header: 'REFERENCE',
      cell: ({ row }) => {
        const { reference_type, reference_id } = row.original
        if (!reference_type) return <div className="text-sm text-muted-foreground">-</div>
        return (
          <div className="text-sm">
            <div className="font-medium">{reference_type}</div>
            {reference_id && (
              <div className="text-xs text-muted-foreground">{reference_id}</div>
            )}
          </div>
        )
      },
    },
    {
      accessorKey: 'user_name',
      header: 'CREATED BY',
      cell: ({ row }) => (
        <div className="text-sm">{row.original.user_name || 'Unknown'}</div>
      ),
    },
    {
      accessorKey: 'notes',
      header: 'NOTES',
      cell: ({ row }) => (
        <div className="text-sm text-muted-foreground max-w-xs truncate">
          {row.original.notes || '-'}
        </div>
      ),
    },
  ]

  // Export to CSV
  const handleExport = () => {
    const headers = [
      'Date',
      'Product',
      'Branch',
      'Type',
      'Quantity',
      'Reference Type',
      'Reference ID',
      'Created By',
      'Notes',
    ]
    const rows = movements.map((movement) => [
      new Date(movement.created_at).toLocaleString(),
      movement.product_name || 'Unknown',
      movement.branch_name || 'Unknown',
      movementTypeLabels[movement.movement_type] || movement.movement_type,
      movement.quantity.toFixed(2),
      movement.reference_type || '',
      movement.reference_id || '',
      movement.user_name || 'Unknown',
      movement.notes || '',
    ])

    const csv = [headers, ...rows].map((row) => row.join(',')).join('\n')
    const blob = new Blob([csv], { type: 'text/csv' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `movement-history-${new Date().toISOString().split('T')[0]}.csv`
    a.click()
    URL.revokeObjectURL(url)
  }

  return (
    <div className="space-y-4">
      {/* Actions */}
      <div className="flex items-center justify-between">
        <div className="text-sm text-muted-foreground">
          Showing {movements.length} movement{movements.length !== 1 ? 's' : ''}
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={handleExport}>
            <Download className="mr-2 h-4 w-4" />
            Export
          </Button>
          {onRefresh && (
            <Button variant="outline" size="sm" onClick={onRefresh}>
              <RefreshCw className="mr-2 h-4 w-4" />
              Refresh
            </Button>
          )}
        </div>
      </div>

      {/* Data Grid */}
      <DataGrid
        data={movements}
        columns={columns}
        loading={loading}
        virtualScrolling={movements.length > 50}
      />
    </div>
  )
}
