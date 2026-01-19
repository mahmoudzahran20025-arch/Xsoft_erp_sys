'use client'

/**
 * Global loading indicator
 * Requirements: 17.9
 */

import * as React from 'react'
import { cn } from '@/lib/utils'

interface LoadingIndicatorProps {
  show?: boolean
  message?: string
  fullScreen?: boolean
  overlay?: boolean
}

export function LoadingIndicator({
  show = false,
  message,
  fullScreen = false,
  overlay = true,
}: LoadingIndicatorProps) {
  if (!show) return null

  const content = (
    <div
      className={cn(
        'flex flex-col items-center justify-center gap-3',
        fullScreen && 'fixed inset-0 z-50',
        overlay && 'bg-background/80 backdrop-blur-sm'
      )}
      role="status"
      aria-live="polite"
      aria-label={message || 'Loading'}
    >
      <div className="loading-spinner" />
      {message && (
        <p className="text-sm text-muted-foreground">{message}</p>
      )}
    </div>
  )

  return content
}

/**
 * Loading dots animation
 */
export function LoadingDots({ className }: { className?: string }) {
  return (
    <div className={cn('loading-dots', className)} role="status" aria-label="Loading">
      <span />
      <span />
      <span />
    </div>
  )
}

/**
 * Loading spinner
 */
export function LoadingSpinner({
  size = 'default',
  className,
}: {
  size?: 'sm' | 'default' | 'lg'
  className?: string
}) {
  return (
    <div
      className={cn(
        'animate-spin rounded-full border-4 border-primary border-t-transparent',
        {
          'h-4 w-4 border-2': size === 'sm',
          'h-8 w-8': size === 'default',
          'h-12 w-12': size === 'lg',
        },
        className
      )}
      role="status"
      aria-label="Loading"
    >
      <span className="sr-only">Loading...</span>
    </div>
  )
}

/**
 * Loading bar (progress indicator)
 */
export function LoadingBar({
  progress,
  className,
}: {
  progress?: number
  className?: string
}) {
  return (
    <div
      className={cn('h-1 w-full bg-muted overflow-hidden', className)}
      role="progressbar"
      aria-valuenow={progress}
      aria-valuemin={0}
      aria-valuemax={100}
    >
      <div
        className={cn(
          'h-full bg-primary transition-all duration-300',
          progress === undefined && 'animate-pulse'
        )}
        style={{ width: progress !== undefined ? `${progress}%` : '100%' }}
      />
    </div>
  )
}

/**
 * Global loading provider
 */
interface LoadingContextValue {
  isLoading: boolean
  message: string | null
  showLoading: (message?: string) => void
  hideLoading: () => void
}

const LoadingContext = React.createContext<LoadingContextValue | undefined>(
  undefined
)

export function LoadingProvider({ children }: { children: React.ReactNode }) {
  const [isLoading, setIsLoading] = React.useState(false)
  const [message, setMessage] = React.useState<string | null>(null)

  const showLoading = React.useCallback((msg?: string) => {
    setIsLoading(true)
    setMessage(msg || null)
  }, [])

  const hideLoading = React.useCallback(() => {
    setIsLoading(false)
    setMessage(null)
  }, [])

  // Listen for custom loading events
  React.useEffect(() => {
    const handleShowLoading = (e: Event) => {
      const customEvent = e as CustomEvent
      showLoading(customEvent.detail?.message)
    }

    const handleHideLoading = () => {
      hideLoading()
    }

    window.addEventListener('show-loading', handleShowLoading)
    window.addEventListener('hide-loading', handleHideLoading)

    return () => {
      window.removeEventListener('show-loading', handleShowLoading)
      window.removeEventListener('hide-loading', handleHideLoading)
    }
  }, [showLoading, hideLoading])

  return (
    <LoadingContext.Provider
      value={{ isLoading, message, showLoading, hideLoading }}
    >
      {children}
      <LoadingIndicator show={isLoading} message={message || undefined} fullScreen />
    </LoadingContext.Provider>
  )
}

/**
 * Hook to access loading state
 */
export function useLoading() {
  const context = React.useContext(LoadingContext)
  if (!context) {
    throw new Error('useLoading must be used within LoadingProvider')
  }
  return context
}

/**
 * Hook to show loading for async operations
 */
export function useLoadingState() {
  const [isLoading, setIsLoading] = React.useState(false)

  const withLoading = React.useCallback(
    async <T,>(operation: () => Promise<T>): Promise<T> => {
      setIsLoading(true)
      try {
        return await operation()
      } finally {
        setIsLoading(false)
      }
    },
    []
  )

  return { isLoading, withLoading }
}
