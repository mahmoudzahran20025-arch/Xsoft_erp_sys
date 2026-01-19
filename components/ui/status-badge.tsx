import { cn } from '@/lib/utils'
import { Badge } from '@/components/ui/badge'

/**
 * Status badge component with conditional formatting
 * Requirements: 29.4, 29.7-29.10
 */

export type StatusBadgeVariant =
  | 'draft'
  | 'pending'
  | 'approved'
  | 'posted'
  | 'locked'
  | 'low-stock'
  | 'overdue'
  | 'open'
  | 'closed'
  | 'completed'
  | 'cancelled'

interface StatusBadgeProps {
  variant: StatusBadgeVariant
  children: React.ReactNode
  className?: string
}

const variantStyles: Record<StatusBadgeVariant, string> = {
  draft: 'badge-draft',
  pending: 'badge-pending',
  approved: 'badge-approved',
  posted: 'badge-posted',
  locked: 'badge-locked',
  'low-stock': 'badge-low-stock',
  overdue: 'badge-overdue',
  open: 'badge-pending',
  closed: 'badge-approved',
  completed: 'badge-approved',
  cancelled: 'badge-draft',
}

export function StatusBadge({ variant, children, className }: StatusBadgeProps) {
  return (
    <Badge
      variant="outline"
      className={cn(
        'font-medium',
        variantStyles[variant],
        className
      )}
    >
      {children}
    </Badge>
  )
}

/**
 * Variance badge with color coding based on percentage
 * Requirements: 29.1-29.3
 */
interface VarianceBadgeProps {
  variance: number
  variancePercentage: number
  className?: string
}

export function VarianceBadge({ variance, variancePercentage, className }: VarianceBadgeProps) {
  const absPercentage = Math.abs(variancePercentage)
  
  let variantClass = 'variance-good'
  if (absPercentage > 5) {
    variantClass = 'variance-critical'
  } else if (absPercentage > 2) {
    variantClass = 'variance-warning'
  }
  
  return (
    <Badge
      variant="outline"
      className={cn(
        'font-medium',
        variantClass,
        className
      )}
    >
      {variance > 0 ? '+' : ''}{variance.toFixed(2)} ({variancePercentage.toFixed(1)}%)
    </Badge>
  )
}
