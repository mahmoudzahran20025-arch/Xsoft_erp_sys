import { LucideIcon } from 'lucide-react'
import { Button } from './button'
import { cn } from '@/lib/utils'

/**
 * Empty state component
 * Requirements: 38.1-38.10
 */
interface EmptyStateProps {
  icon?: LucideIcon
  title: string
  description: string
  action?: {
    label: string
    onClick: () => void
  }
  tips?: string[]
  type?: 'no-data' | 'no-results' | 'error'
  className?: string
}

export function EmptyState({
  icon: Icon,
  title,
  description,
  action,
  tips,
  type = 'no-data',
  className,
}: EmptyStateProps) {
  return (
    <div
      className={cn(
        'flex flex-col items-center justify-center py-12 px-4 text-center',
        className
      )}
      role="status"
      aria-live="polite"
    >
      {Icon && (
        <div className="mb-4 rounded-full bg-muted p-4">
          <Icon className="h-12 w-12 text-muted-foreground" aria-hidden="true" />
        </div>
      )}
      
      <h3 className="text-lg font-semibold mb-2">{title}</h3>
      
      <p className="text-muted-foreground max-w-md mb-6">
        {description}
      </p>
      
      {action && (
        <Button onClick={action.onClick} className="mb-6">
          {action.label}
        </Button>
      )}
      
      {tips && tips.length > 0 && (
        <div className="max-w-md">
          <p className="text-sm font-medium text-muted-foreground mb-2">
            {type === 'no-results' ? 'Try:' : 'Tips:'}
          </p>
          <ul className="text-sm text-muted-foreground space-y-1">
            {tips.map((tip, index) => (
              <li key={index}>• {tip}</li>
            ))}
          </ul>
        </div>
      )}
    </div>
  )
}

/**
 * No results empty state with filter clear suggestion
 * Requirements: 38.7
 */
interface NoResultsStateProps {
  onClearFilters?: () => void
  searchTerm?: string
  className?: string
}

export function NoResultsState({
  onClearFilters,
  searchTerm,
  className,
}: NoResultsStateProps) {
  return (
    <EmptyState
      title="No results found"
      description={
        searchTerm
          ? `No results found for "${searchTerm}"`
          : 'No results match your current filters'
      }
      action={
        onClearFilters
          ? {
              label: 'Clear filters',
              onClick: onClearFilters,
            }
          : undefined
      }
      tips={[
        'Try different search terms',
        'Remove some filters',
        'Check your spelling',
      ]}
      type="no-results"
      className={className}
    />
  )
}
