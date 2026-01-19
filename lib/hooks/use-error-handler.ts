'use client'

/**
 * Error Handler Hook
 * 
 * React hook for handling errors in client components
 */

import { useState, useCallback } from 'react'
import { toast } from 'sonner'

export interface ErrorState {
  error: string | null
  errors: Record<string, string> | null
  hasError: boolean
}

export interface UseErrorHandlerReturn extends ErrorState {
  setError: (error: string, errors?: Record<string, string>) => void
  clearError: () => void
  handleError: (error: unknown) => void
  showErrorToast: (message: string) => void
  showSuccessToast: (message: string) => void
}

/**
 * Hook for managing error state in components
 */
export function useErrorHandler(): UseErrorHandlerReturn {
  const [errorState, setErrorState] = useState<ErrorState>({
    error: null,
    errors: null,
    hasError: false,
  })

  const setError = useCallback((error: string, errors?: Record<string, string>) => {
    setErrorState({
      error,
      errors: errors || null,
      hasError: true,
    })
  }, [])

  const clearError = useCallback(() => {
    setErrorState({
      error: null,
      errors: null,
      hasError: false,
    })
  }, [])

  const handleError = useCallback((error: unknown) => {
    if (typeof error === 'string') {
      setError(error)
    } else if (error instanceof Error) {
      setError(error.message)
    } else if (typeof error === 'object' && error !== null) {
      const errorObj = error as any
      if (errorObj.error && typeof errorObj.error === 'string') {
        setError(errorObj.error, errorObj.errors)
      } else if (errorObj.message) {
        setError(errorObj.message)
      } else {
        setError('An unexpected error occurred')
      }
    } else {
      setError('An unexpected error occurred')
    }
  }, [setError])

  const showErrorToast = useCallback((message: string) => {
    toast.error(message)
  }, [])

  const showSuccessToast = useCallback((message: string) => {
    toast.success(message)
  }, [])

  return {
    ...errorState,
    setError,
    clearError,
    handleError,
    showErrorToast,
    showSuccessToast,
  }
}

/**
 * Hook for handling async operations with loading and error states
 */
export interface UseAsyncOperationOptions {
  onSuccess?: (data: any) => void
  onError?: (error: unknown) => void
  showSuccessToast?: boolean
  showErrorToast?: boolean
  successMessage?: string
}

export interface UseAsyncOperationReturn {
  loading: boolean
  error: string | null
  errors: Record<string, string> | null
  execute: <T>(operation: () => Promise<T>) => Promise<T | null>
  reset: () => void
}

export function useAsyncOperation(
  options: UseAsyncOperationOptions = {}
): UseAsyncOperationReturn {
  const [loading, setLoading] = useState(false)
  const { error, errors, handleError, clearError, showErrorToast, showSuccessToast } = useErrorHandler()

  const execute = useCallback(
    async <T,>(operation: () => Promise<T>): Promise<T | null> => {
      setLoading(true)
      clearError()

      try {
        const result = await operation()

        if (options.showSuccessToast && options.successMessage) {
          showSuccessToast(options.successMessage)
        }

        if (options.onSuccess) {
          options.onSuccess(result)
        }

        return result
      } catch (err) {
        handleError(err)

        if (options.showErrorToast) {
          const errorMessage = err instanceof Error ? err.message : 'An error occurred'
          showErrorToast(errorMessage)
        }

        if (options.onError) {
          options.onError(err)
        }

        return null
      } finally {
        setLoading(false)
      }
    },
    [clearError, handleError, options, showErrorToast, showSuccessToast]
  )

  const reset = useCallback(() => {
    setLoading(false)
    clearError()
  }, [clearError])

  return {
    loading,
    error,
    errors,
    execute,
    reset,
  }
}

/**
 * Hook for form submission with error handling
 */
export interface UseFormSubmitOptions<T> {
  onSubmit: (data: T) => Promise<any>
  onSuccess?: (result: any) => void
  onError?: (error: unknown) => void
  successMessage?: string
  resetOnSuccess?: boolean
}

export interface UseFormSubmitReturn {
  loading: boolean
  error: string | null
  errors: Record<string, string> | null
  handleSubmit: (data: any) => Promise<void>
  reset: () => void
}

export function useFormSubmit<T = any>(
  options: UseFormSubmitOptions<T>
): UseFormSubmitReturn {
  const { loading, error, errors, execute, reset } = useAsyncOperation({
    onSuccess: options.onSuccess,
    onError: options.onError,
    showSuccessToast: !!options.successMessage,
    successMessage: options.successMessage,
    showErrorToast: true,
  })

  const handleSubmit = useCallback(
    async (data: T) => {
      const result = await execute(() => options.onSubmit(data))

      if (result && options.resetOnSuccess) {
        reset()
      }
    },
    [execute, options, reset]
  )

  return {
    loading,
    error,
    errors,
    handleSubmit,
    reset,
  }
}
