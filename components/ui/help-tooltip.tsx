import { HelpCircle } from 'lucide-react'
import { AccessibleTooltip } from './accessible-tooltip'
import { cn } from '@/lib/utils'

/**
 * Help tooltip component with question mark icon
 * Requirements: 30.1, 30.2
 */
interface HelpTooltipProps {
  content: string
  className?: string
}

export function HelpTooltip({ content, className }: HelpTooltipProps) {
  return (
    <AccessibleTooltip content={content}>
      <button
        type="button"
        className={cn(
          'inline-flex items-center justify-center rounded-full',
          'text-muted-foreground hover:text-foreground',
          'transition-colors focus-visible:outline-none focus-visible:ring-2',
          'focus-visible:ring-ring focus-visible:ring-offset-2',
          'touch-manipulation',
          className
        )}
        aria-label="Help information"
      >
        <HelpCircle className="h-4 w-4" aria-hidden="true" />
      </button>
    </AccessibleTooltip>
  )
}

/**
 * Inline help text component
 * Requirements: 30.6
 */
interface InlineHelpProps {
  children: React.ReactNode
  className?: string
}

export function InlineHelp({ children, className }: InlineHelpProps) {
  return (
    <p
      className={cn(
        'text-sm text-muted-foreground mt-1',
        className
      )}
      role="note"
    >
      {children}
    </p>
  )
}
