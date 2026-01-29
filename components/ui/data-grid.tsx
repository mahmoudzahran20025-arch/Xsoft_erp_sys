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
  getGroupedRowModel,
  getExpandedRowModel,
  GroupingState,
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
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'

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
  headerActions?: React.ReactNode
  initialGrouping?: string[]
  initialExpanded?: boolean
  getGroupRowClassName?: (groupValue: string) => string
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
  headerActions,
  initialGrouping = [],
  initialExpanded = true,
  getGroupRowClassName,
}: DataGridProps<TData, TValue>) {
  const [sorting, setSorting] = React.useState<SortingState>([])
  const [columnFilters, setColumnFilters] = React.useState<ColumnFiltersState>([])
  const [globalFilter, setGlobalFilter] = React.useState('')
  const [grouping, setGrouping] = React.useState<GroupingState>(initialGrouping)
  const [focusedCell, setFocusedCell] = React.useState<{ row: number; col: number } | null>(null)

  const table = useReactTable({
    data,
    columns,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    getPaginationRowModel: pagination ? getPaginationRowModel() : undefined,
    getGroupedRowModel: getGroupedRowModel(),
    getExpandedRowModel: getExpandedRowModel(),
    onSortingChange: setSorting,
    onColumnFiltersChange: setColumnFilters,
    onGlobalFilterChange: setGlobalFilter,
    onGroupingChange: setGrouping,
    state: {
      sorting,
      columnFilters,
      globalFilter,
      grouping,
    },
    initialState: {
      pagination: pagination ? { pageSize } : undefined,
      expanded: initialExpanded ? true : undefined,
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
      {/* Column Visibility and Search Row */}
      <div className="flex items-center justify-between gap-4">
        {searchable && (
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
        )}

        <div className="flex items-center gap-2">
          {headerActions}

          {/* Column Visibility Toggle */}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline" size="sm" className="ml-auto">
                Columns
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-[150px]">
              {table
                .getAllColumns()
                .filter((column) => typeof column.accessorFn !== 'undefined' && column.getCanHide())
                .map((column) => {
                  return (
                    <DropdownMenuCheckboxItem
                      key={column.id}
                      className="capitalize"
                      checked={column.getIsVisible()}
                      onCheckedChange={(value) => column.toggleVisibility(!!value)}
                    >
                      {column.id}
                    </DropdownMenuCheckboxItem>
                  )
                })}
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>

      <div
        ref={tableContainerRef}
        className={cn(
          'relative rounded-md border',
          virtualScrolling ? 'overflow-auto max-h-[600px]' : 'overflow-x-auto overflow-y-visible',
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
                      'text-sm font-medium uppercase transition-colors hover:bg-muted/50 cursor-pointer select-none',
                      index < frozenColumns && 'sticky z-20 bg-background shadow-[1px_0_0_0_hsl(var(--border))]'
                    )}
                    style={{
                      width: header.getSize(),
                      left: index < frozenColumns ? `${header.getStart()}px` : undefined,
                    }}
                    role="columnheader"
                    onClick={header.column.getToggleSortingHandler()}
                  >
                    <div className="flex items-center gap-1">
                      {header.isPlaceholder
                        ? null
                        : flexRender(
                          header.column.columnDef.header,
                          header.getContext()
                        )}
                      {{
                        asc: ' ▲',
                        desc: ' ▼',
                      }[header.column.getIsSorted() as string] ?? null}
                    </div>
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

                  // Group Header Row
                  if (row.getIsGrouped()) {
                    return (
                      <TableRow
                        key={row.id}
                        className="bg-muted/30 hover:bg-muted/40"
                        style={{
                          height: `${virtualRow.size}px`,
                          transform: `translateY(${virtualRow.start}px)`,
                        }}
                        role="row"
                        aria-rowindex={virtualRow.index + 1}
                      >
                        <TableCell
                          colSpan={columns.length}
                          className="font-medium text-foreground px-4 py-2"
                        >
                          <div
                            className="flex items-center gap-2 cursor-pointer select-none"
                            onClick={row.getToggleExpandedHandler()}
                          >
                            <span className="text-muted-foreground w-4">
                              {row.getIsExpanded() ? '▼' : '▶'}
                            </span>
                            {String(row.getGroupingValue())}
                            <span className="text-muted-foreground text-xs ml-2">
                              ({row.subRows.length})
                            </span>
                          </div>
                        </TableCell>
                      </TableRow>
                    )
                  }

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
                            index < frozenColumns && 'sticky z-10 bg-background shadow-[1px_0_0_0_hsl(var(--border))]',
                            focusedCell?.row === virtualRow.index && focusedCell?.col === index && 'ring-2 ring-primary inset-0 z-20'
                          )}
                          style={{
                            width: cell.column.getSize(),
                            left: index < frozenColumns ? `${cell.column.getStart()}px` : undefined,
                          }}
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
                  table.getRowModel().rows.map((row, rowIndex) => (
                    <TableRow
                      key={row.id}
                      data-state={row.getIsSelected() && 'selected'}
                      className={cn(row.getIsGrouped() ? (getGroupRowClassName ? getGroupRowClassName(String(row.getGroupingValue(row.groupingColumnId))) : 'bg-indigo-50/80 dark:bg-indigo-950/40 hover:bg-indigo-100/50') : '')}
                      role="row"
                      aria-rowindex={rowIndex + 1}
                    >
                      {row.getVisibleCells().map((cell, index) => (
                        <TableCell
                          key={cell.id}
                          className={cn(
                            index < frozenColumns && 'sticky z-10 bg-background shadow-[1px_0_0_0_hsl(var(--border))]',
                            focusedCell?.row === rowIndex && focusedCell?.col === index && 'ring-2 ring-primary inset-0 z-20'
                          )}
                          style={{
                            width: cell.column.getSize(),
                            left: index < frozenColumns ? `${cell.column.getStart()}px` : undefined,
                          }}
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
          <tfoot className="bg-muted/50 font-medium">
            {table.getFooterGroups().map((footerGroup) => (
              <TableRow key={footerGroup.id}>
                {footerGroup.headers.map((header) => (
                  <TableCell key={header.id} className="p-2 border-t">
                    {header.isPlaceholder
                      ? null
                      : flexRender(
                        header.column.columnDef.footer,
                        header.getContext()
                      )}
                  </TableCell>
                ))}
              </TableRow>
            ))}
          </tfoot>
        </Table>
      </div>

      {
        pagination && (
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
        )
      }
    </div >
  )
}
