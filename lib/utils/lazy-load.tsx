/**
 * Lazy loading utilities for code splitting
 * Requirements: 17.6
 */

import * as React from 'react'
import dynamic from 'next/dynamic'

/**
 * Loading fallback component
 */
export function LoadingFallback({ message = 'Loading...' }: { message?: string }) {
  return (
    <div className="flex h-64 items-center justify-center" role="status" aria-live="polite">
      <div className="flex flex-col items-center gap-2">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
        <p className="text-sm text-muted-foreground">{message}</p>
      </div>
    </div>
  )
}

/**
 * Error fallback component
 */
export function ErrorFallback({ error, reset }: { error: Error; reset?: () => void }) {
  return (
    <div className="flex h-64 items-center justify-center" role="alert">
      <div className="flex flex-col items-center gap-4 text-center">
        <div className="text-destructive">
          <svg
            className="h-12 w-12"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
            aria-hidden="true"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"
            />
          </svg>
        </div>
        <div>
          <h3 className="font-semibold">Failed to load component</h3>
          <p className="text-sm text-muted-foreground mt-1">{error.message}</p>
        </div>
        {reset && (
          <button
            onClick={reset}
            className="px-4 py-2 bg-primary text-primary-foreground rounded-md hover:bg-primary/90"
          >
            Try again
          </button>
        )}
      </div>
    </div>
  )
}

/**
 * Create a lazy-loaded component with custom loading and error states
 */
export function lazyLoad<T extends React.ComponentType<any>>(
  importFn: () => Promise<{ default: T }>,
  options?: {
    loading?: React.ComponentType
    error?: React.ComponentType<{ error: Error; reset?: () => void }>
  }
) {
  return dynamic(importFn, {
    loading: options?.loading ? options.loading : () => <LoadingFallback />,
    ssr: true, // Enable SSR for better SEO
  })
}

/**
 * Lazy load heavy components (charts, editors, etc.)
 */
export function lazyLoadHeavy<T extends React.ComponentType<any>>(
  importFn: () => Promise<{ default: T }>,
  loadingMessage?: string
) {
  return dynamic(importFn, {
    loading: () => <LoadingFallback message={loadingMessage || 'Loading component...'} />,
    ssr: false, // Disable SSR for heavy components
  })
}

/**
 * Preload a component for better perceived performance
 */
export function preloadComponent(importFn: () => Promise<any>) {
  // Trigger the import but don't wait for it
  importFn().catch(() => {
    // Silently fail - component will be loaded when actually needed
  })
}

/**
 * Lazy load with retry logic
 */
export function lazyLoadWithRetry<T extends React.ComponentType<any>>(
  importFn: () => Promise<{ default: T }>,
  retries: number = 3
) {
  return dynamic(
    () => {
      return new Promise<{ default: T }>((resolve, reject) => {
        let attempts = 0

        const attemptLoad = () => {
          importFn()
            .then(resolve)
            .catch((error) => {
              attempts++
              if (attempts < retries) {
                // Exponential backoff
                setTimeout(attemptLoad, Math.pow(2, attempts) * 1000)
              } else {
                reject(error)
              }
            })
        }

        attemptLoad()
      })
    },
    {
      loading: () => <LoadingFallback message="Loading..." />,
      ssr: true,
    }
  )
}

/**
 * Lazy load components based on viewport intersection
 * Useful for below-the-fold content
 */
export function LazyLoadOnView({
  children,
  fallback = <LoadingFallback />,
  rootMargin = '50px',
}: {
  children: React.ReactNode
  fallback?: React.ReactNode
  rootMargin?: string
}) {
  const [isInView, setIsInView] = React.useState(false)
  const ref = React.useRef<HTMLDivElement>(null)

  React.useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setIsInView(true)
          observer.disconnect()
        }
      },
      { rootMargin }
    )

    if (ref.current) {
      observer.observe(ref.current)
    }

    return () => observer.disconnect()
  }, [rootMargin])

  return <div ref={ref}>{isInView ? children : fallback}</div>
}

/**
 * Lazy load images with loading state
 */
export function LazyImage({
  src,
  alt,
  className,
  ...props
}: React.ImgHTMLAttributes<HTMLImageElement>) {
  const [isLoaded, setIsLoaded] = React.useState(false)
  const [error, setError] = React.useState(false)

  return (
    <div className="relative">
      {!isLoaded && !error && (
        <div className="absolute inset-0 flex items-center justify-center bg-muted">
          <div className="h-6 w-6 animate-spin rounded-full border-2 border-primary border-t-transparent" />
        </div>
      )}
      {error && (
        <div className="absolute inset-0 flex items-center justify-center bg-muted text-muted-foreground">
          <span className="text-sm">Failed to load</span>
        </div>
      )}
      <img
        src={src}
        alt={alt}
        className={className}
        onLoad={() => setIsLoaded(true)}
        onError={() => setError(true)}
        loading="lazy"
        {...props}
      />
    </div>
  )
}
