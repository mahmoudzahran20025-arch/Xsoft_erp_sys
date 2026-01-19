'use client'

import { useState } from 'react'
import { ChevronDown, ChevronRight } from 'lucide-react'
import { cn } from '@/lib/utils'

/**
 * Collapsible section component for progressive disclosure
 * Requirements: 40.1-40.10
 */
interface CollapsibleSectionProps {
  title: string
  children: React.ReactNode
  defaultOpen?: boolean
  className?: string
  onToggle?: (isOpen: boolean) => void
}

export function CollapsibleSection({
  title,
  children,
  defaultOpen = false,
  className,
  onToggle,
}: CollapsibleSectionProps) {
  const [isOpen, setIsOpen] = useState(defaultOpen)

  const handleToggle = () => {
    const newState = !isOpen
    setIsOpen(newState)
    onToggle?.(newState)
  }

  return (
    <div className={cn('border rounded-lg', className)}>
      <button
        type="button"
        onClick={handleToggle}
        className={cn(
          'w-full flex items-center justify-between p-4',
          'text-left font-medium',
          'hover:bg-accent transition-colors',
          'focus-visible:outline-none focus-visible:ring-2',
          'focus-visible:ring-ring focus-visible:ring-offset-2',
          'touch-manipulation'
        )}
        aria-expanded={isOpen}
        aria-controls={`collapsible-${title.replace(/\s+/g, '-').toLowerCase()}`}
      >
        <span>{title}</span>
        {isOpen ? (
          <ChevronDown className="h-5 w-5 text-muted-foreground" aria-hidden="true" />
        ) : (
          <ChevronRight className="h-5 w-5 text-muted-foreground" aria-hidden="true" />
        )}
      </button>
      
      {isOpen && (
        <div
          id={`collapsible-${title.replace(/\s+/g, '-').toLowerCase()}`}
          className="p-4 pt-0 animate-accordion-down"
        >
          {children}
        </div>
      )}
    </div>
  )
}

/**
 * Expandable row component for tables
 * Requirements: 40.3
 */
interface ExpandableRowProps {
  summary: React.ReactNode
  details: React.ReactNode
  defaultExpanded?: boolean
  className?: string
}

export function ExpandableRow({
  summary,
  details,
  defaultExpanded = false,
  className,
}: ExpandableRowProps) {
  const [isExpanded, setIsExpanded] = useState(defaultExpanded)

  return (
    <div className={cn('border-b', className)}>
      <button
        type="button"
        onClick={() => setIsExpanded(!isExpanded)}
        className={cn(
          'w-full flex items-center gap-2 p-3',
          'text-left hover:bg-accent transition-colors',
          'focus-visible:outline-none focus-visible:ring-2',
          'focus-visible:ring-ring focus-visible:ring-inset',
          'touch-manipulation'
        )}
        aria-expanded={isExpanded}
      >
        {isExpanded ? (
          <ChevronDown className="h-4 w-4 flex-shrink-0 text-muted-foreground" aria-hidden="true" />
        ) : (
          <ChevronRight className="h-4 w-4 flex-shrink-0 text-muted-foreground" aria-hidden="true" />
        )}
        <div className="flex-1">{summary}</div>
      </button>
      
      {isExpanded && (
        <div className="px-3 pb-3 pl-9 animate-accordion-down">
          {details}
        </div>
      )}
    </div>
  )
}

/**
 * Expand/Collapse all controls
 * Requirements: 40.8
 */
interface ExpandCollapseControlsProps {
  onExpandAll: () => void
  onCollapseAll: () => void
  className?: string
}

export function ExpandCollapseControls({
  onExpandAll,
  onCollapseAll,
  className,
}: ExpandCollapseControlsProps) {
  return (
    <div className={cn('flex gap-2', className)}>
      <button
        type="button"
        onClick={onExpandAll}
        className={cn(
          'text-sm text-primary hover:underline',
          'focus-visible:outline-none focus-visible:ring-2',
          'focus-visible:ring-ring focus-visible:ring-offset-2',
          'rounded px-2 py-1'
        )}
      >
        Expand all
      </button>
      <span className="text-muted-foreground">|</span>
      <button
        type="button"
        onClick={onCollapseAll}
        className={cn(
          'text-sm text-primary hover:underline',
          'focus-visible:outline-none focus-visible:ring-2',
          'focus-visible:ring-ring focus-visible:ring-offset-2',
          'rounded px-2 py-1'
        )}
      >
        Collapse all
      </button>
    </div>
  )
}
