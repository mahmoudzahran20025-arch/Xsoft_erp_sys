/**
 * Conditional formatting utilities
 * Requirements: 29.1-29.10
 */

/**
 * Get variance cell styling based on percentage
 * Requirements: 29.1-29.3
 */
export function getVarianceCellStyle(variancePercentage: number): string {
  const absPercentage = Math.abs(variancePercentage)
  
  if (absPercentage > 5) {
    return 'variance-critical border-2'
  } else if (absPercentage > 2) {
    return 'variance-warning border'
  } else {
    return 'variance-good border'
  }
}

/**
 * Get cell type styling
 * Requirements: 29.6
 */
export function getCellTypeStyle(
  type: 'editable' | 'readonly' | 'auto-calculated'
): string {
  switch (type) {
    case 'auto-calculated':
      return 'cell-auto-calculated'
    case 'readonly':
      return 'cell-readonly'
    case 'editable':
      return 'cell-editable'
  }
}

/**
 * Get status badge variant
 * Requirements: 29.7-29.10
 */
export function getStatusBadgeVariant(
  status: string
): 'draft' | 'pending' | 'approved' | 'posted' | 'locked' | 'overdue' {
  const statusLower = status.toLowerCase()
  
  if (statusLower === 'draft') return 'draft'
  if (statusLower === 'pending' || statusLower === 'review') return 'pending'
  if (statusLower === 'approved') return 'approved'
  if (statusLower === 'posted') return 'posted'
  if (statusLower === 'locked') return 'locked'
  if (statusLower === 'overdue') return 'overdue'
  
  return 'draft'
}

/**
 * Check if notes are required for high variance
 * Requirements: 29.5
 */
export function isNotesRequiredForVariance(
  variance: number,
  threshold: number = 2
): boolean {
  return Math.abs(variance) > threshold
}

/**
 * Get animation class for validation errors
 * Requirements: 29.5
 */
export function getValidationErrorAnimation(hasError: boolean): string {
  return hasError ? 'animate-shake border-error' : ''
}

/**
 * Check if stock is low
 * Requirements: 29.4
 */
export function isLowStock(currentStock: number, reorderPoint: number): boolean {
  return currentStock < reorderPoint
}

/**
 * Get cash variance styling
 * Requirements: 29.9
 */
export function getCashVarianceStyle(variance: number, threshold: number = 10): string {
  if (Math.abs(variance) > threshold) {
    return 'text-error font-bold animate-highlight'
  }
  return ''
}
