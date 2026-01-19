/**
 * Pagination utilities for list views
 * Requirements: 17.6
 */

export interface PaginationParams {
  page: number
  pageSize: number
}

export interface PaginationResult<T> {
  data: T[]
  pagination: {
    page: number
    pageSize: number
    totalItems: number
    totalPages: number
    hasNextPage: boolean
    hasPreviousPage: boolean
  }
}

/**
 * Paginate an array of items
 */
export function paginate<T>(
  items: T[],
  page: number = 1,
  pageSize: number = 50
): PaginationResult<T> {
  const totalItems = items.length
  const totalPages = Math.ceil(totalItems / pageSize)
  const currentPage = Math.max(1, Math.min(page, totalPages))
  
  const startIndex = (currentPage - 1) * pageSize
  const endIndex = startIndex + pageSize
  
  const data = items.slice(startIndex, endIndex)
  
  return {
    data,
    pagination: {
      page: currentPage,
      pageSize,
      totalItems,
      totalPages,
      hasNextPage: currentPage < totalPages,
      hasPreviousPage: currentPage > 1,
    },
  }
}

/**
 * Calculate pagination metadata without slicing data
 */
export function getPaginationMetadata(
  totalItems: number,
  page: number = 1,
  pageSize: number = 50
) {
  const totalPages = Math.ceil(totalItems / pageSize)
  const currentPage = Math.max(1, Math.min(page, totalPages))
  
  return {
    page: currentPage,
    pageSize,
    totalItems,
    totalPages,
    hasNextPage: currentPage < totalPages,
    hasPreviousPage: currentPage > 1,
    startIndex: (currentPage - 1) * pageSize,
    endIndex: Math.min(currentPage * pageSize, totalItems),
  }
}

/**
 * Generate page numbers for pagination UI
 */
export function getPageNumbers(
  currentPage: number,
  totalPages: number,
  maxVisible: number = 5
): (number | 'ellipsis')[] {
  if (totalPages <= maxVisible) {
    return Array.from({ length: totalPages }, (_, i) => i + 1)
  }

  const pages: (number | 'ellipsis')[] = []
  const halfVisible = Math.floor(maxVisible / 2)

  // Always show first page
  pages.push(1)

  let startPage = Math.max(2, currentPage - halfVisible)
  let endPage = Math.min(totalPages - 1, currentPage + halfVisible)

  // Adjust if we're near the start
  if (currentPage <= halfVisible + 1) {
    endPage = maxVisible - 1
  }

  // Adjust if we're near the end
  if (currentPage >= totalPages - halfVisible) {
    startPage = totalPages - maxVisible + 2
  }

  // Add ellipsis after first page if needed
  if (startPage > 2) {
    pages.push('ellipsis')
  }

  // Add middle pages
  for (let i = startPage; i <= endPage; i++) {
    pages.push(i)
  }

  // Add ellipsis before last page if needed
  if (endPage < totalPages - 1) {
    pages.push('ellipsis')
  }

  // Always show last page
  if (totalPages > 1) {
    pages.push(totalPages)
  }

  return pages
}

/**
 * Parse pagination params from URL search params
 */
export function parsePaginationParams(
  searchParams: URLSearchParams,
  defaultPageSize: number = 50
): PaginationParams {
  const page = parseInt(searchParams.get('page') || '1', 10)
  const pageSize = parseInt(
    searchParams.get('pageSize') || String(defaultPageSize),
    10
  )

  return {
    page: Math.max(1, page),
    pageSize: Math.max(1, Math.min(pageSize, 100)), // Max 100 items per page
  }
}

/**
 * Build pagination query string
 */
export function buildPaginationQuery(params: PaginationParams): string {
  const searchParams = new URLSearchParams()
  searchParams.set('page', String(params.page))
  searchParams.set('pageSize', String(params.pageSize))
  return searchParams.toString()
}

/**
 * Hook-friendly pagination state
 */
export interface UsePaginationOptions {
  initialPage?: number
  initialPageSize?: number
  totalItems: number
}

export function usePaginationState({
  initialPage = 1,
  initialPageSize = 50,
  totalItems,
}: UsePaginationOptions) {
  const [page, setPage] = React.useState(initialPage)
  const [pageSize, setPageSize] = React.useState(initialPageSize)

  const metadata = getPaginationMetadata(totalItems, page, pageSize)

  const goToPage = (newPage: number) => {
    setPage(Math.max(1, Math.min(newPage, metadata.totalPages)))
  }

  const nextPage = () => {
    if (metadata.hasNextPage) {
      setPage(page + 1)
    }
  }

  const previousPage = () => {
    if (metadata.hasPreviousPage) {
      setPage(page - 1)
    }
  }

  const firstPage = () => {
    setPage(1)
  }

  const lastPage = () => {
    setPage(metadata.totalPages)
  }

  const changePageSize = (newPageSize: number) => {
    setPageSize(newPageSize)
    setPage(1) // Reset to first page when changing page size
  }

  return {
    ...metadata,
    goToPage,
    nextPage,
    previousPage,
    firstPage,
    lastPage,
    changePageSize,
  }
}

// Add React import for the hook
import * as React from 'react'
