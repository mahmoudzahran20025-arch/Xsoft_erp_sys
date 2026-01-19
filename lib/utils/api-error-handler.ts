/**
 * API Error Handler
 * 
 * Specialized error handling for Next.js API routes and server actions
 */

import { NextResponse } from 'next/server'
import { ErrorHandler, AppError, ErrorResponse } from './error-handler'

/**
 * Handle errors in API routes
 */
export function handleApiError(error: unknown, requestId?: string): NextResponse<ErrorResponse> {
  const handler = ErrorHandler.getInstance()
  const appError = handler.handle(error)
  const response = handler.toResponse(appError, requestId)

  return NextResponse.json(response, {
    status: appError.statusCode,
    headers: {
      'X-Request-ID': requestId || '',
    },
  })
}

/**
 * Handle errors in server actions
 */
export function handleServerActionError(error: unknown): {
  success: false
  error: string
  errors?: Record<string, string>
} {
  const handler = ErrorHandler.getInstance()
  const appError = handler.handle(error)

  // For server actions, return a simplified error object
  const result: {
    success: false
    error: string
    errors?: Record<string, string>
  } = {
    success: false,
    error: appError.message,
  }

  // Include validation errors if present
  if ('errors' in appError && appError.errors) {
    result.errors = appError.errors as Record<string, string>
  }

  return result
}

/**
 * Wrap API route handler with error handling
 */
export function withApiErrorHandling<T extends (...args: any[]) => Promise<NextResponse>>(
  handler: T
): T {
  return (async (...args: Parameters<T>) => {
    try {
      return await handler(...args)
    } catch (error) {
      return handleApiError(error)
    }
  }) as T
}

/**
 * Wrap server action with error handling
 */
export function withServerActionErrorHandling<T extends (...args: any[]) => Promise<any>>(
  action: T
): T {
  return (async (...args: Parameters<T>) => {
    try {
      return await action(...args)
    } catch (error) {
      return handleServerActionError(error)
    }
  }) as T
}

/**
 * Generate unique request ID
 */
export function generateRequestId(): string {
  return `req_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`
}
