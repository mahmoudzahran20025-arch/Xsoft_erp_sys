'use client'

import { useState, useMemo } from 'react'
import { DataGrid } from '@/components/ui/data-grid'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Search, Filter, Download, AlertTriangle } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import type { ColumnDef } from '@tanstack/react-table'

// ============================================================================
// TYPES
// ============================================================================

interface InventoryItem {
  id: string
  code: string
  name: string
  unit: string
  cost_price: number
  selling_price: number
  reorder_point: number | null
  category_id: string | null
  current_balance: number
  last_movement_at: Date | null
  is_low_stock: boolean
}

interface InventoryGridProps {
  data: InventoryItem[]
  loading?: boolean
  onRefresh?: () => void
}

// ============================================================================
// COMPONENT
// ============================================================================

/**
 * Inventory Grid Component
 * Requirements: 14.1-14.12, 17.3, 23.1-23.12
 * 
 * Displays real-time inventory with:
 * - Virtual scrolling for large datasets
 * - Search and filter functionality
 * - Low stock indicators
 * - Frozen headers
 */
export function InventoryGrid({ data, loading = false, onRefresh }: InventoryGridProps) {
  const [searchQuery, setSearchQuery] = useState('')
  const [stockFilter, setStockFilter] = useState<'all' | 'low' | 'in-stock'>('all')

  // Filter data based on search and filters
  const filteredData = useMemo(() => {
    let filtered = data

    // Apply search filter
    if (searchQuery) {
      const query = searchQuery.toLowerCase()
      filtered = filtered.filter(
        (item) =>
          item.name.toLowerCase().includes(query) ||
          item.code.toLowerCase().includes(query)
      )
    }

    // Apply stock filter
    if (stockFilter === 'low') {
      filtered = filtered.filter((item) => item.is_low_stock)
    } else if (stockFilter === 'in-stock') {
      filtered = filtered.filter((item) => !item.is_low_stock)
    }

    return filtered
  }, [data, searchQuery, stockFilter])

  // Define columns
  const columns: ColumnDef<InventoryItem>[] = useMemo(
    () => [
      {
        accessorKey: 'code',
        header: 'CODE',
        cell: ({ row }) => (
          <div className="font-medium">{row.original.code}</div>
        ),
      },
      {
        accessorKey: 'name',
        header: 'PRODUCT NAME',
        cell: ({ row }) => (
          <div className="flex items-center gap-2">
            <span className="font-medium">{row.original.name}</span>
            {row.original.is_low_stock && (
              <Badge variant="destructive" className="flex items-center gap-1">
                <AlertTriangle className="h-3 w-3" />
                Low Stock
              </Badge>
            )}
          </div>
        ),
      },
      {
        accessorKey: 'current_balance',
        header: 'CURRENT BALANCE',
        cell: ({ row }) => (
          <div
            className={`text-right font-semibold ${
              row.original.is_low_stock ? 'text-red-600' : 'text-green-600'
            }`}
          >
            {row.original.current_balance.toFixed(2)} {row.original.unit}
          </div>
        ),
      },
      {
        accessorKey: 'reorder_point',
        header: 'REORDER POINT',
        cell: ({ row }) => (
          <div className="text-right text-muted-foreground">
            {(row.original.reorder_point ?? 0).toFixed(2)} {row.original.unit}
          </div>
        ),
      },
      {
        accessorKey: 'cost_price',
        header: 'COST PRICE',
        cell: ({ row }) => (
          <div className="text-right">
            ${row.original.cost_price.toFixed(2)}
          </div>
        ),
      },
      {
        accessorKey: 'selling_price',
        header: 'SELLING PRICE',
        cell: ({ row }) => (
          <div className="text-right font-medium">
            ${row.original.selling_price.toFixed(2)}
          </div>
        ),
      },
      {
        accessorKey: 'last_movement_at',
        header: 'LAST MOVEMENT',
        cell: ({ row }) => (
          <div className="text-sm text-muted-foreground">
            {row.original.last_movement_at
              ? new Date(row.original.last_movement_at).toLocaleDateString()
              : 'No movements'}
          </div>
        ),
      },
    ],
    []
  )

  // Export to CSV
  const handleExport = () => {
    const headers = ['Code', 'Name', 'Balance', 'Unit', 'Reorder Point', 'Cost Price', 'Selling Price', 'Last Movement']
    const rows = filteredData.map((item) => [
      item.code,
      item.name,
      item.current_balance.toFixed(2),
      item.unit,
      (item.reorder_point || 0).toFixed(2),
      item.cost_price.toFixed(2),
      item.selling_price.toFixed(2),
      item.last_movement_at ? new Date(item.last_movement_at).toLocaleDateString() : 'No movements',
    ])

    const csv = [headers, ...rows].map((row) => row.join(',')).join('\n')
    const blob = new Blob([csv], { type: 'text/csv' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `inventory-${new Date().toISOString().split('T')[0]}.csv`
    a.click()
    URL.revokeObjectURL(url)
  }

  return (
    <div className="space-y-4">
      {/* Filters and Actions */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-1 items-center gap-2">
          <div className="relative flex-1 max-w-sm">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              placeholder="Search by name or code..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-9"
            />
          </div>

          <Select value={stockFilter} onValueChange={(value: any) => setStockFilter(value)}>
            <SelectTrigger className="w-[150px]">
              <Filter className="mr-2 h-4 w-4" />
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Products</SelectItem>
              <SelectItem value="low">Low Stock</SelectItem>
              <SelectItem value="in-stock">In Stock</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={handleExport}>
            <Download className="mr-2 h-4 w-4" />
            Export
          </Button>
          {onRefresh && (
            <Button variant="outline" size="sm" onClick={onRefresh}>
              Refresh
            </Button>
          )}
        </div>
      </div>

      {/* Stats */}
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-lg border bg-card p-4">
          <div className="text-sm font-medium text-muted-foreground">Total Products</div>
          <div className="text-2xl font-bold">{filteredData.length}</div>
        </div>
        <div className="rounded-lg border bg-card p-4">
          <div className="text-sm font-medium text-muted-foreground">Low Stock Items</div>
          <div className="text-2xl font-bold text-red-600">
            {filteredData.filter((item) => item.is_low_stock).length}
          </div>
        </div>
        <div className="rounded-lg border bg-card p-4">
          <div className="text-sm font-medium text-muted-foreground">Total Value</div>
          <div className="text-2xl font-bold">
            $
            {filteredData
              .reduce((sum, item) => sum + item.current_balance * item.cost_price, 0)
              .toFixed(2)}
          </div>
        </div>
      </div>

      {/* Data Grid */}
      <DataGrid
        data={filteredData}
        columns={columns}
        loading={loading}
        virtualScrolling={filteredData.length > 100}
        frozenColumns={1}
      />
    </div>
  )
}
