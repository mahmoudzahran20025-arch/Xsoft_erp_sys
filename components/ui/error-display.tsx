'use client'

/**
 * Error Display Component
 * 
 * User-friendly error message display with retry options
 */

import React from 'react'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { AlertTriangle, XCircle, AlertCircle, Info, RefreshCw } from 'lucide-react'

export type ErrorDisplayVariant = 'error' | 'warning' | 'info'

interface ErrorDisplayProps {
  title?: string
  message: string
  variant?: ErrorDisplayVariant
  errors?: Record<string, string>
  onRetry?: () => void
  onDismiss?: () => void
  showDetails?: boolean
  className?: string
}

const variantConfig = {
  error: {
    icon: XCircle,
    className: 'border-red-200 bg-red-50 text-red-900',
    iconClassName: 'text-red-500',
  },
  warning: {
    icon: AlertTriangle,
    className: 'border-yellow-200 bg-yellow-50 text-yellow-900',
    iconClassName: 'text-yellow-500',
  },
  info: {
    icon: Info,
    className: 'border-blue-200 bg-blue-50 text-blue-900',
    iconClassName: 'text-blue-500',
  },
}

export function ErrorDisplay({
  title,
  message,
  variant = 'error',
  errors,
  onRetry,
  onDismiss,
  showDetails = false,
  className = '',
}: ErrorDisplayProps) {
  const config = variantConfig[variant]
  const Icon = config.icon

  return (
    <Alert className={`${config.className} ${className}`}>
      <Icon className={`h-4 w-4 ${config.iconClassName}`} />
      <AlertTitle className="mb-2 font-semibold">
        {title || (variant === 'error' ? 'Error' : variant === 'warning' ? 'Warning' : 'Information')}
      </AlertTitle>
      <AlertDescription>
        <p className="mb-2">{message}</p>

        {/* Display validation errors */}
        {errors && Object.keys(errors).length > 0 && (
          <div className="mt-3 space-y-1">
            {Object.entries(errors).map(([field, error]) => (
              <div key={field} className="text-sm">
                <span className="font-medium">{field}:</span> {error}
              </div>
            ))}
          </div>
        )}

        {/* Action buttons */}
        {(onRetry || onDismiss) && (
          <div className="mt-4 flex gap-2">
            {onRetry && (
              <Button
                onClick={onRetry}
                variant="outline"
                size="sm"
                className="h-8"
              >
                <RefreshCw className="mr-2 h-3 w-3" />
                Try Again
              </Button>
            )}
            {onDismiss && (
              <Button
                onClick={onDismiss}
                variant="ghost"
                size="sm"
                className="h-8"
              >
                Dismiss
              </Button>
            )}
          </div>
        )}
      </AlertDescription>
    </Alert>
  )
}

/**
 * Inline field error display
 */
interface FieldErrorProps {
  error?: string
  className?: string
}

export function FieldError({ error, className = '' }: FieldErrorProps) {
  if (!error) return null

  return (
    <p className={`mt-1 text-sm text-red-600 ${className}`}>
      {error}
    </p>
  )
}

/**
 * Error summary for forms
 */
interface ErrorSummaryProps {
  errors: Record<string, string>
  title?: string
  className?: string
}

export function ErrorSummary({ errors, title = 'Please fix the following errors:', className = '' }: ErrorSummaryProps) {
  const errorCount = Object.keys(errors).length

  if (errorCount === 0) return null

  return (
    <Alert className={`border-red-200 bg-red-50 ${className}`}>
      <AlertTriangle className="h-4 w-4 text-red-500" />
      <AlertTitle className="text-red-900">{title}</AlertTitle>
      <AlertDescription>
        <ul className="mt-2 list-inside list-disc space-y-1 text-sm text-red-800">
          {Object.entries(errors).map(([field, error]) => (
            <li key={field}>
              <span className="font-medium">{field}:</span> {error}
            </li>
          ))}
        </ul>
      </AlertDescription>
    </Alert>
  )
}

/**
 * Network error display with retry
 */
interface NetworkErrorProps {
  onRetry: () => void
  className?: string
}

export function NetworkError({ onRetry, className = '' }: NetworkErrorProps) {
  return (
    <ErrorDisplay
      title="Connection Error"
      message="Unable to connect to the server. Please check your internet connection and try again."
      variant="error"
      onRetry={onRetry}
      className={className}
    />
  )
}

/**
 * Not found error display
 */
interface NotFoundErrorProps {
  resource: string
  onGoBack?: () => void
  className?: string
}

export function NotFoundError({ resource, onGoBack, className = '' }: NotFoundErrorProps) {
  return (
    <div className={`flex flex-col items-center justify-center py-12 ${className}`}>
      <AlertCircle className="h-16 w-16 text-gray-400" />
      <h2 className="mt-4 text-2xl font-semibold text-gray-900">{resource} Not Found</h2>
      <p className="mt-2 text-gray-600">The {resource.toLowerCase()} you're looking for doesn't exist.</p>
      {onGoBack && (
        <Button onClick={onGoBack} className="mt-6">
          Go Back
        </Button>
      )}
    </div>
  )
}

/**
 * Empty state display
 */
interface EmptyStateProps {
  title: string
  description: string
  action?: {
    label: string
    onClick: () => void
  }
  icon?: React.ReactNode
  className?: string
}

export function EmptyState({ title, description, action, icon, className = '' }: EmptyStateProps) {
  return (
    <div className={`flex flex-col items-center justify-center py-12 ${className}`}>
      {icon || <Info className="h-16 w-16 text-gray-400" />}
      <h2 className="mt-4 text-xl font-semibold text-gray-900">{title}</h2>
      <p className="mt-2 text-center text-gray-600">{description}</p>
      {action && (
        <Button onClick={action.onClick} className="mt-6">
          {action.label}
        </Button>
      )}
    </div>
  )
}
