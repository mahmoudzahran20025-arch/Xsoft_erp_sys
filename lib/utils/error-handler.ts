/**
 * Global Error Handler Utility
 * 
 * Provides centralized error handling, logging, and user-friendly error messages
 * for the Inventory ERP System.
 */

import { ZodError } from 'zod'
import { formatZodError } from '@/lib/validation/schemas'

// ============================================================================
// Error Types
// ============================================================================

export enum ErrorType {
  VALIDATION = 'VALIDATION',
  AUTHENTICATION = 'AUTHENTICATION',
  AUTHORIZATION = 'AUTHORIZATION',
  NOT_FOUND = 'NOT_FOUND',
  CONFLICT = 'CONFLICT',
  DATABASE = 'DATABASE',
  NETWORK = 'NETWORK',
  BUSINESS_RULE = 'BUSINESS_RULE',
  UNKNOWN = 'UNKNOWN',
}

export enum ErrorSeverity {
  LOW = 'LOW',
  MEDIUM = 'MEDIUM',
  HIGH = 'HIGH',
  CRITICAL = 'CRITICAL',
}

// ============================================================================
// Custom Error Classes
// ============================================================================

export class AppError extends Error {
  public readonly type: ErrorType
  public readonly severity: ErrorSeverity
  public readonly statusCode: number
  public readonly isOperational: boolean
  public readonly context?: Record<string, any>
  public readonly timestamp: Date

  constructor(
    message: string,
    type: ErrorType = ErrorType.UNKNOWN,
    severity: ErrorSeverity = ErrorSeverity.MEDIUM,
    statusCode: number = 500,
    isOperational: boolean = true,
    context?: Record<string, any>
  ) {
    super(message)
    this.name = this.constructor.name
    this.type = type
    this.severity = severity
    this.statusCode = statusCode
    this.isOperational = isOperational
    this.context = context
    this.timestamp = new Date()

    Error.captureStackTrace(this, this.constructor)
  }
}

export class ValidationError extends AppError {
  public readonly errors: Record<string, string>

  constructor(message: string, errors: Record<string, string>, context?: Record<string, any>) {
    super(message, ErrorType.VALIDATION, ErrorSeverity.LOW, 400, true, context)
    this.errors = errors
  }
}

export class AuthenticationError extends AppError {
  constructor(message: string = 'Authentication required', context?: Record<string, any>) {
    super(message, ErrorType.AUTHENTICATION, ErrorSeverity.HIGH, 401, true, context)
  }
}

export class AuthorizationError extends AppError {
  constructor(message: string = 'Insufficient permissions', context?: Record<string, any>) {
    super(message, ErrorType.AUTHORIZATION, ErrorSeverity.HIGH, 403, true, context)
  }
}

export class NotFoundError extends AppError {
  constructor(resource: string, context?: Record<string, any>) {
    super(`${resource} not found`, ErrorType.NOT_FOUND, ErrorSeverity.LOW, 404, true, context)
  }
}

export class ConflictError extends AppError {
  constructor(message: string, context?: Record<string, any>) {
    super(message, ErrorType.CONFLICT, ErrorSeverity.MEDIUM, 409, true, context)
  }
}

export class DatabaseError extends AppError {
  constructor(message: string, context?: Record<string, any>) {
    super(message, ErrorType.DATABASE, ErrorSeverity.HIGH, 500, true, context)
  }
}

export class BusinessRuleError extends AppError {
  constructor(message: string, context?: Record<string, any>) {
    super(message, ErrorType.BUSINESS_RULE, ErrorSeverity.MEDIUM, 422, true, context)
  }
}

// ============================================================================
// Error Handler
// ============================================================================

export interface ErrorResponse {
  success: false
  error: {
    message: string
    type: ErrorType
    severity: ErrorSeverity
    statusCode: number
    errors?: Record<string, string>
    timestamp: string
    requestId?: string
  }
}

export class ErrorHandler {
  private static instance: ErrorHandler
  private errorListeners: Array<(error: AppError) => void> = []

  private constructor() {}

  public static getInstance(): ErrorHandler {
    if (!ErrorHandler.instance) {
      ErrorHandler.instance = new ErrorHandler()
    }
    return ErrorHandler.instance
  }

  /**
   * Register a listener for error events (e.g., for logging to external service)
   */
  public onError(listener: (error: AppError) => void): void {
    this.errorListeners.push(listener)
  }

  /**
   * Handle any error and convert it to a standardized AppError
   */
  public handle(error: unknown, context?: Record<string, any>): AppError {
    let appError: AppError

    if (error instanceof AppError) {
      appError = error
    } else if (error instanceof ZodError) {
      const errors = formatZodError(error)
      appError = new ValidationError('Validation failed', errors, context)
    } else if (error instanceof Error) {
      // Check for specific error patterns
      if (error.message.includes('Unauthorized')) {
        appError = new AuthenticationError(error.message, context)
      } else if (error.message.includes('not found')) {
        appError = new NotFoundError(error.message.replace(' not found', ''), context)
      } else if (error.message.includes('already exists') || error.message.includes('duplicate')) {
        appError = new ConflictError(error.message, context)
      } else if (error.message.includes('UNIQUE constraint')) {
        appError = new ConflictError('A record with this value already exists', context)
      } else if (error.message.includes('FOREIGN KEY constraint')) {
        appError = new DatabaseError('Referenced record does not exist', context)
      } else {
        appError = new AppError(
          error.message,
          ErrorType.UNKNOWN,
          ErrorSeverity.MEDIUM,
          500,
          true,
          context
        )
      }
    } else {
      appError = new AppError(
        'An unexpected error occurred',
        ErrorType.UNKNOWN,
        ErrorSeverity.MEDIUM,
        500,
        false,
        context
      )
    }

    // Notify listeners
    this.errorListeners.forEach((listener) => {
      try {
        listener(appError)
      } catch (listenerError) {
        console.error('Error in error listener:', listenerError)
      }
    })

    // Log error
    this.logError(appError)

    return appError
  }

  /**
   * Convert AppError to ErrorResponse for API responses
   */
  public toResponse(error: AppError, requestId?: string): ErrorResponse {
    const response: ErrorResponse = {
      success: false,
      error: {
        message: this.getUserFriendlyMessage(error),
        type: error.type,
        severity: error.severity,
        statusCode: error.statusCode,
        timestamp: error.timestamp.toISOString(),
        requestId,
      },
    }

    // Include validation errors if present
    if (error instanceof ValidationError) {
      response.error.errors = error.errors
    }

    return response
  }

  /**
   * Get user-friendly error message
   */
  private getUserFriendlyMessage(error: AppError): string {
    // In production, we might want to hide technical details
    const isProduction = process.env.NODE_ENV === 'production'

    if (isProduction && !error.isOperational) {
      return 'An unexpected error occurred. Please try again later.'
    }

    return error.message
  }

  /**
   * Log error to console and potentially external service
   */
  private logError(error: AppError): void {
    const logData = {
      name: error.name,
      message: error.message,
      type: error.type,
      severity: error.severity,
      statusCode: error.statusCode,
      timestamp: error.timestamp.toISOString(),
      context: error.context,
      stack: error.stack,
    }

    // Log based on severity
    if (error.severity === ErrorSeverity.CRITICAL || error.severity === ErrorSeverity.HIGH) {
      console.error('ERROR:', logData)
    } else if (error.severity === ErrorSeverity.MEDIUM) {
      console.warn('WARNING:', logData)
    } else {
      console.info('INFO:', logData)
    }

    // In production, send to monitoring service
    if (process.env.NODE_ENV === 'production') {
      this.sendToMonitoringService(logData)
    }
  }

  /**
   * Send error to external monitoring service
   */
  private sendToMonitoringService(logData: any): void {
    // TODO: Implement integration with monitoring service (e.g., Sentry, LogRocket)
    // For now, just log that we would send it
    console.log('Would send to monitoring service:', logData)
  }
}

// ============================================================================
// Convenience Functions
// ============================================================================

/**
 * Handle error and return standardized response
 */
export function handleError(error: unknown, context?: Record<string, any>): ErrorResponse {
  const handler = ErrorHandler.getInstance()
  const appError = handler.handle(error, context)
  return handler.toResponse(appError)
}

/**
 * Wrap async function with error handling
 */
export function withErrorHandling<T extends (...args: any[]) => Promise<any>>(
  fn: T,
  context?: Record<string, any>
): T {
  return (async (...args: Parameters<T>) => {
    try {
      return await fn(...args)
    } catch (error) {
      throw ErrorHandler.getInstance().handle(error, context)
    }
  }) as T
}

/**
 * Assert condition or throw error
 */
export function assert(
  condition: boolean,
  message: string,
  ErrorClass: typeof AppError = AppError
): asserts condition {
  if (!condition) {
    throw new ErrorClass(message)
  }
}

/**
 * Assert value is not null/undefined or throw NotFoundError
 */
export function assertExists<T>(
  value: T | null | undefined,
  resource: string
): asserts value is T {
  if (value === null || value === undefined) {
    throw new NotFoundError(resource)
  }
}

/**
 * Validate and throw ValidationError if invalid
 */
export function validateOrThrow<T>(
  schema: { safeParse: (data: unknown) => { success: boolean; data?: T; error?: ZodError } },
  data: unknown
): T {
  const result = schema.safeParse(data)
  
  if (!result.success) {
    const errors = formatZodError(result.error!)
    throw new ValidationError('Validation failed', errors)
  }
  
  return result.data!
}

// ============================================================================
// Error Recovery Helpers
// ============================================================================

export interface RetryOptions {
  maxAttempts: number
  delayMs: number
  backoff?: 'linear' | 'exponential'
  onRetry?: (attempt: number, error: Error) => void
}

/**
 * Retry async operation with exponential backoff
 */
export async function retry<T>(
  fn: () => Promise<T>,
  options: RetryOptions
): Promise<T> {
  const { maxAttempts, delayMs, backoff = 'exponential', onRetry } = options
  let lastError: Error

  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      return await fn()
    } catch (error) {
      lastError = error instanceof Error ? error : new Error(String(error))

      if (attempt === maxAttempts) {
        break
      }

      if (onRetry) {
        onRetry(attempt, lastError)
      }

      const delay = backoff === 'exponential' 
        ? delayMs * Math.pow(2, attempt - 1)
        : delayMs * attempt

      await new Promise((resolve) => setTimeout(resolve, delay))
    }
  }

  throw lastError!
}

/**
 * Execute function with timeout
 */
export async function withTimeout<T>(
  fn: () => Promise<T>,
  timeoutMs: number,
  timeoutMessage: string = 'Operation timed out'
): Promise<T> {
  return Promise.race([
    fn(),
    new Promise<T>((_, reject) =>
      setTimeout(() => reject(new AppError(timeoutMessage, ErrorType.NETWORK)), timeoutMs)
    ),
  ])
}
