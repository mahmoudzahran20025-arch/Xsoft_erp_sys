'use client'

import * as React from 'react'
import {
  ColumnDef,
  flexRender,
  getCoreRowModel,
  useReactTable,
  getSortedRowModel,
  SortingState,
  ColumnFiltersState,
  getFilteredRowModel,
  getPaginationRowModel,
} from '@tanstack/react-table'
import { useVirtualizer } from '@tanstack/react-virtual'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight, Search } from 'lucide-react'
import { cn } from '@/lib/utils'

interface DataGridProps<TData, TValue> {
  columns: ColumnDef<TData, TValue>[]
  data: TData[]
  onRowEdit?: (row: TData) => void
  onRowDelete?: (row: TData) => void
  virtualScrolling?: boolean
  frozenColumns?: number
  editable?: boolean
  loading?: boolean
  searchable?: boolean
  searchPlaceholder?: string
  pagination?: boolean
  pageSize?: number
}

export function DataGrid<TData, TValue>({
  columns,
  data,
  virtualScrolling = false,
  frozenColumns = 0,
  loading = false,
  searchable = false,
  searchPlaceholder = 'Search...',
  pagination = false,
  pageSize = 50,
}: DataGridProps<TData, TValue>) {
  const [sorting, setSorting] = React.useState<SortingState>([])
  const [columnFilters, setColumnFilters] = React.useState<ColumnFiltersState>([])
  const [globalFilter, setGlobalFilter] = React.useState('')
  const [focusedCell, setFocusedCell] = React.useState<{ row: number; col: number } | null>(null)

  const table = useReactTable({
    data,
    columns,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    getPaginationRowModel: pagination ? getPaginationRowModel() : undefined,
    onSortingChange: setSorting,
    onColumnFiltersChange: setColumnFilters,
    onGlobalFilterChange: setGlobalFilter,
    state: {
      sorting,
      columnFilters,
      globalFilter,
    },
    initialState: {
      pagination: pagination ? { pageSize } : undefined,
    },
  })

  const tableContainerRef = React.useRef<HTMLDivElement>(null)

  const { rows } = table.getRowModel()

  const rowVirtualizer = useVirtualizer({
    count: rows.length,
    getScrollElement: () => tableContainerRef.current,
    estimateSize: () => 50,
    overscan: 10,
    enabled: virtualScrolling && rows.length > 100,
  })

  const virtualRows = virtualScrolling && rows.length > 100 ? rowVirtualizer.getVirtualItems() : null

  // Keyboard navigation handler
  const handleKeyDown = React.useCallback(
    (event: React.KeyboardEvent) => {
      if (!focusedCell) return

      const { row, col } = focusedCell
      const maxRow = rows.length - 1
      const maxCol = columns.length - 1

      switch (event.key) {
        case 'ArrowUp':
          event.preventDefault()
          if (row > 0) {
            setFocusedCell({ row: row - 1, col })
          }
          break
        case 'ArrowDown':
          event.preventDefault()
          if (row < maxRow) {
            setFocusedCell({ row: row + 1, col })
          }
          break
        case 'ArrowLeft':
          event.preventDefault()
          if (col > 0) {
            setFocusedCell({ row, col: col - 1 })
          }
          break
        case 'ArrowRight':
          event.preventDefault()
          if (col < maxCol) {
            setFocusedCell({ row, col: col + 1 })
          }
          break
        case 'Home':
          event.preventDefault()
          if (event.ctrlKey) {
            setFocusedCell({ row: 0, col: 0 })
          } else {
            setFocusedCell({ row, col: 0 })
          }
          break
        case 'End':
          event.preventDefault()
          if (event.ctrlKey) {
            setFocusedCell({ row: maxRow, col: maxCol })
          } else {
            setFocusedCell({ row, col: maxCol })
          }
          break
      }
    },
    [focusedCell, rows.length, columns.length]
  )

  if (loading) {
    return (
      <div className="flex h-64 items-center justify-center" role="status" aria-live="polite">
        <div className="text-muted-foreground">Loading...</div>
      </div>
    )
  }

  return (
    <div className="space-y-4">
      {searchable && (
        <div className="flex items-center gap-2">
          <div className="relative flex-1 max-w-sm">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
            <Input
              placeholder={searchPlaceholder}
              value={globalFilter ?? ''}
              onChange={(e) => setGlobalFilter(e.target.value)}
              className="pl-9"
              aria-label="Search table"
            />
          </div>
        </div>
      )}

      <div
        ref={tableContainerRef}
        className={cn(
          'relative overflow-auto rounded-md border',
          virtualScrolling && rows.length > 100 && 'max-h-[600px]',
          // Enhanced mobile scrolling with smooth touch
          'touch-pan-x touch-pan-y smooth-scroll overscroll-contain',
          // Better mobile table display
          'w-full'
        )}
        style={{
          WebkitOverflowScrolling: 'touch',
        }}
        onKeyDown={handleKeyDown}
        tabIndex={0}
        role="grid"
        aria-label="Data table"
        aria-rowcount={rows.length}
        aria-colcount={columns.length}
      >
        <Table>
          <TableHeader className="sticky top-0 z-10 bg-background">
            {table.getHeaderGroups().map((headerGroup) => (
              <TableRow key={headerGroup.id} role="row">
                {headerGroup.headers.map((header, index) => (
                  <TableHead
                    key={header.id}
                    className={cn(
                      'text-sm font-medium uppercase',
                      index < frozenColumns && 'sticky left-0 z-20 bg-background'
                    )}
                    style={
                      index < frozenColumns
                        ? { left: `${index * 150}px` }
                        : undefined
                    }
                    role="columnheader"
                  >
                    {header.isPlaceholder
                      ? null
                      : flexRender(
                          header.column.columnDef.header,
                          header.getContext()
                        )}
                  </TableHead>
                ))}
              </TableRow>
            ))}
          </TableHeader>
          <TableBody>
            {virtualRows ? (
              <>
                {virtualRows.map((virtualRow) => {
                  const row = rows[virtualRow.index]
                  return (
                    <TableRow
                      key={row.id}
                      data-state={row.getIsSelected() && 'selected'}
                      style={{
                        height: `${virtualRow.size}px`,
                        transform: `translateY(${virtualRow.start}px)`,
                      }}
                      role="row"
                      aria-rowindex={virtualRow.index + 1}
                    >
                      {row.getVisibleCells().map((cell, index) => (
                        <TableCell
                          key={cell.id}
                          className={cn(
                            index < frozenColumns && 'sticky left-0 z-10 bg-background',
                            focusedCell?.row === virtualRow.index && focusedCell?.col === index && 'ring-2 ring-primary'
                          )}
                          style={
                            index < frozenColumns
                              ? { left: `${index * 150}px` }
                              : undefined
                          }
                          role="gridcell"
                          aria-colindex={index + 1}
                          tabIndex={focusedCell?.row === virtualRow.index && focusedCell?.col === index ? 0 : -1}
                          onClick={() => setFocusedCell({ row: virtualRow.index, col: index })}
                        >
                          {flexRender(cell.column.columnDef.cell, cell.getContext())}
                        </TableCell>
                      ))}
                    </TableRow>
                  )
                })}
              </>
            ) : (
              <>
                {rows.length === 0 ? (
                  <TableRow role="row">
                    <TableCell
                      colSpan={columns.length}
                      className="h-24 text-center"
                      role="gridcell"
                    >
                      No results.
                    </TableCell>
                  </TableRow>
                ) : (
                  rows.map((row, rowIndex) => (
                    <TableRow
                      key={row.id}
                      data-state={row.getIsSelected() && 'selected'}
                      role="row"
                      aria-rowindex={rowIndex + 1}
                    >
                      {row.getVisibleCells().map((cell, index) => (
                        <TableCell
                          key={cell.id}
                          className={cn(
                            index < frozenColumns && 'sticky left-0 z-10 bg-background',
                            focusedCell?.row === rowIndex && focusedCell?.col === index && 'ring-2 ring-primary'
                          )}
                          style={
                            index < frozenColumns
                              ? { left: `${index * 150}px` }
                              : undefined
                          }
                          role="gridcell"
                          aria-colindex={index + 1}
                          tabIndex={focusedCell?.row === rowIndex && focusedCell?.col === index ? 0 : -1}
                          onClick={() => setFocusedCell({ row: rowIndex, col: index })}
                        >
                          {flexRender(cell.column.columnDef.cell, cell.getContext())}
                        </TableCell>
                      ))}
                    </TableRow>
                  ))
                )}
              </>
            )}
          </TableBody>
        </Table>
      </div>

      {pagination && (
        <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="text-sm text-muted-foreground" role="status" aria-live="polite">
            Showing {table.getState().pagination.pageIndex * pageSize + 1} to{' '}
            {Math.min(
              (table.getState().pagination.pageIndex + 1) * pageSize,
              data.length
            )}{' '}
            of {data.length} results
          </div>
          <div className="flex items-center gap-2" role="navigation" aria-label="Pagination">
            <Button
              variant="outline"
              size="icon"
              onClick={() => table.setPageIndex(0)}
              disabled={!table.getCanPreviousPage()}
              className="h-9 w-9"
              aria-label="Go to first page"
            >
              <ChevronsLeft className="h-4 w-4" />
            </Button>
            <Button
              variant="outline"
              size="icon"
              onClick={() => table.previousPage()}
              disabled={!table.getCanPreviousPage()}
              className="h-9 w-9"
            >
              <ChevronLeft className="h-4 w-4" />
            </Button>
            <div className="text-sm min-w-[100px] text-center">
              Page {table.getState().pagination.pageIndex + 1} of{' '}
              {table.getPageCount()}
            </div>
            <Button
              variant="outline"
              size="icon"
              onClick={() => table.nextPage()}
              disabled={!table.getCanNextPage()}
              className="h-9 w-9"
            >
              <ChevronRight className="h-4 w-4" />
            </Button>
            <Button
              variant="outline"
              size="icon"
              onClick={() => table.setPageIndex(table.getPageCount() - 1)}
              disabled={!table.getCanNextPage()}
              className="h-9 w-9"
            >
              <ChevronsRight className="h-4 w-4" />
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}
