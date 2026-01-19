import * as React from 'react'
import { CheckCircle2, XCircle, AlertCircle, Clock, Circle } from 'lucide-react'
import { cn } from '@/lib/utils'

/**
 * Status Indicator Component
 * Provides visual status indicators that don't rely solely on color
 * Requirements: 20.8 - Not rely solely on color to convey information
 */

export type StatusType = 'success' | 'error' | 'warning' | 'pending' | 'neutral'

interface StatusIndicatorProps {
  status: StatusType
  label: string
  showIcon?: boolean
  showLabel?: boolean
  size?: 'sm' | 'md' | 'lg'
  className?: string
}

const statusConfig = {
  success: {
    icon: CheckCircle2,
    color: 'text-green-600 dark:text-green-400',
    bgColor: 'bg-green-50 dark:bg-green-950',
    borderColor: 'border-green-200 dark:border-green-800',
    label: 'Success',
  },
  error: {
    icon: XCircle,
    color: 'text-red-600 dark:text-red-400',
    bgColor: 'bg-red-50 dark:bg-red-950',
    borderColor: 'border-red-200 dark:border-red-800',
    label: 'Error',
  },
  warning: {
    icon: AlertCircle,
    color: 'text-yellow-600 dark:text-yellow-400',
    bgColor: 'bg-yellow-50 dark:bg-yellow-950',
    borderColor: 'border-yellow-200 dark:border-yellow-800',
    label: 'Warning',
  },
  pending: {
    icon: Clock,
    color: 'text-blue-600 dark:text-blue-400',
    bgColor: 'bg-blue-50 dark:bg-blue-950',
    borderColor: 'border-blue-200 dark:border-blue-800',
    label: 'Pending',
  },
  neutral: {
    icon: Circle,
    color: 'text-gray-600 dark:text-gray-400',
    bgColor: 'bg-gray-50 dark:bg-gray-950',
    borderColor: 'border-gray-200 dark:border-gray-800',
    label: 'Neutral',
  },
}

const sizeConfig = {
  sm: {
    icon: 'h-3 w-3',
    text: 'text-xs',
    padding: 'px-2 py-0.5',
  },
  md: {
    icon: 'h-4 w-4',
    text: 'text-sm',
    padding: 'px-2.5 py-1',
  },
  lg: {
    icon: 'h-5 w-5',
    text: 'text-base',
    padding: 'px-3 py-1.5',
  },
}

export function StatusIndicator({
  status,
  label,
  showIcon = true,
  showLabel = true,
  size = 'md',
  className,
}: StatusIndicatorProps) {
  const config = statusConfig[status]
  const sizeStyles = sizeConfig[size]
  const Icon = config.icon

  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full border font-medium',
        config.color,
        config.bgColor,
        config.borderColor,
        sizeStyles.padding,
        sizeStyles.text,
        className
      )}
      role="status"
      aria-label={`${config.label}: ${label}`}
    >
      {showIcon && <Icon className={cn(sizeStyles.icon, 'flex-shrink-0')} aria-hidden="true" />}
      {showLabel && <span>{label}</span>}
    </span>
  )
}

/**
 * Variance Indicator Component
 * Shows variance with both color and visual indicators (arrows/icons)
 */
interface VarianceIndicatorProps {
  value: number
  threshold?: number
  criticalThreshold?: number
  format?: 'number' | 'percentage'
  className?: string
}

export function VarianceIndicator({
  value,
  threshold = 2,
  criticalThreshold = 5,
  format = 'percentage',
  className,
}: VarianceIndicatorProps) {
  const absValue = Math.abs(value)
  const isCritical = absValue > criticalThreshold
  const isWarning = absValue > threshold && absValue <= criticalThreshold
  const isNormal = absValue <= threshold

  const status: StatusType = isCritical ? 'error' : isWarning ? 'warning' : 'success'
  const formattedValue = format === 'percentage' ? `${value.toFixed(2)}%` : value.toFixed(2)

  return (
    <StatusIndicator
      status={status}
      label={formattedValue}
      showIcon={true}
      showLabel={true}
      className={className}
    />
  )
}
