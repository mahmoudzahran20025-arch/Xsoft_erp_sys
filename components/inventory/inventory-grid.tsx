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
  product_id: string
  product_code: string
  product_name: string
  category_id: string | null
  category_name: string | null
  branch_id: string
  branch_name: string | null
  current_quantity: number
  min_quantity: number | null
  max_quantity: number | null
  status: 'optimal' | 'low' | 'overstocked' | 'out'
  last_movement_date: string | null
  cost_price: number
}

interface InventoryGridProps {
  data: InventoryItem[]
  aggregations?: {
    total_products?: number
    total_stock_value?: number
    low_stock_items?: number
    out_of_stock_items?: number
    overstocked_items?: number
  }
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
export function InventoryGrid({ data, aggregations, loading = false, onRefresh }: InventoryGridProps) {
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
          item.product_name.toLowerCase().includes(query) ||
          item.product_code.toLowerCase().includes(query)
      )
    }

    // Apply stock filter
    if (stockFilter === 'low') {
      filtered = filtered.filter((item) => item.status === 'low')
    } else if (stockFilter === 'in-stock') {
      filtered = filtered.filter((item) => item.status === 'optimal')
    }

    return filtered
  }, [data, searchQuery, stockFilter])

  // Define columns
  const columns: ColumnDef<InventoryItem>[] = useMemo(
    () => [
      {
        accessorKey: 'product_code',
        header: 'الكود',
        cell: ({ row }) => (
          <div className="font-medium">{row.original.product_code}</div>
        ),
      },
      {
        accessorKey: 'product_name',
        header: 'اسم المنتج',
        cell: ({ row }) => (
          <div className="flex items-center gap-2">
            <span className="font-medium">{row.original.product_name}</span>
            {row.original.status === 'low' && (
              <Badge variant="destructive" className="flex items-center gap-1">
                <AlertTriangle className="h-3 w-3" />
                مخزون منخفض
              </Badge>
            )}
          </div>
        ),
      },
      {
        accessorKey: 'current_quantity',
        header: 'الرصيد الحالي',
        cell: ({ row }) => (
          <div
            className={`text-right font-semibold ${row.original.status === 'low' ? 'text-red-600' : 'text-green-600'
              }`}
          >
            {row.original.current_quantity.toFixed(2)}
          </div>
        ),
      },
      {
        accessorKey: 'min_quantity',
        header: 'نقطة الطلب',
        cell: ({ row }) => (
          <div className="text-right text-muted-foreground">
            {(row.original.min_quantity ?? 0).toFixed(2)}
          </div>
        ),
      },
      {
        accessorKey: 'cost_price',
        header: 'سعر التكلفة',
        cell: ({ row }) => (
          <div className="text-right">
            {row.original.cost_price.toFixed(2)} ج.م
          </div>
        ),
      },
      {
        accessorKey: 'last_movement_date',
        header: 'آخر حركة',
        cell: ({ row }) => (
          <div className="text-sm text-muted-foreground">
            {row.original.last_movement_date
              ? new Date(row.original.last_movement_date).toLocaleDateString('ar-EG')
              : 'لا توجد حركات'}
          </div>
        ),
      },
    ],
    []
  )

  // Export to CSV
  const handleExport = () => {
    const headers = ['Code', 'Name', 'Balance', 'Min Quantity', 'Cost Price', 'Last Movement']
    const rows = filteredData.map((item) => [
      item.product_code,
      item.product_name,
      item.current_quantity.toFixed(2),
      (item.min_quantity || 0).toFixed(2),
      item.cost_price.toFixed(2),
      item.last_movement_date ? new Date(item.last_movement_date).toLocaleDateString() : 'No movements',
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
              <SelectItem value="all">كل المنتجات</SelectItem>
              <SelectItem value="low">مخزون منخفض</SelectItem>
              <SelectItem value="in-stock">متوفر</SelectItem>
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
        <div className="rounded-lg border bg-card p-4 text-right" dir="rtl">
          <div className="text-sm font-medium text-muted-foreground">إجمالي المنتجات</div>
          <div className="text-2xl font-bold">{aggregations?.total_products ?? filteredData.length}</div>
        </div>
        <div className="rounded-lg border bg-card p-4 text-right" dir="rtl">
          <div className="text-sm font-medium text-muted-foreground">أصناف منخفضة المخزون</div>
          <div className="text-2xl font-bold text-red-600">
            {aggregations?.low_stock_items ?? filteredData.filter((item) => item.status === 'low').length}
          </div>
        </div>
        <div className="rounded-lg border bg-card p-4 text-right" dir="rtl">
          <div className="text-sm font-medium text-muted-foreground">إجمالي قيمة المخزون</div>
          <div className="text-2xl font-bold">
            {(aggregations?.total_stock_value ??
              filteredData.reduce((sum, item) => sum + item.current_quantity * item.cost_price, 0)
            ).toLocaleString('ar-EG')} ج.م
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
