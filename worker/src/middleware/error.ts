/**
 * Error Handling Middleware
 * Catches and formats errors consistently
 * Requirements: 11.1, 11.2, 11.3, 11.4, 11.5
 */

import { errorResponse } from '../utils/response';
import { Env } from '../types/env';

/**
 * Custom error class for API errors
 */
export class APIError extends Error {
  constructor(
    message: string,
    public code: string,
    public statusCode: number = 500,
    public details?: any
  ) {
    super(message);
    this.name = 'APIError';
  }
}

/**
 * Validation error
 * Requirement 11.4: Return 400 Bad Request with details for validation failures
 */
export class ValidationError extends APIError {
  constructor(message: string, details?: any) {
    super(message, 'VALIDATION_ERROR', 400, details);
    this.name = 'ValidationError';
  }
}

/**
 * Not found error
 * Requirement 11.5: Return 404 Not Found when resource doesn't exist
 */
export class NotFoundError extends APIError {
  constructor(message: string = 'Resource not found') {
    super(message, 'NOT_FOUND', 404);
    this.name = 'NotFoundError';
  }
}

/**
 * Authentication error
 */
export class AuthenticationError extends APIError {
  constructor(message: string = 'Authentication required') {
    super(message, 'AUTH_REQUIRED', 401);
    this.name = 'AuthenticationError';
  }
}

/**
 * Authorization error
 */
export class AuthorizationError extends APIError {
  constructor(message: string = 'Insufficient permissions') {
    super(message, 'FORBIDDEN', 403);
    this.name = 'AuthorizationError';
  }
}

/**
 * Database error
 */
export class DatabaseError extends APIError {
  constructor(message: string = 'Database operation failed', details?: any) {
    super(message, 'DATABASE_ERROR', 500, details);
    this.name = 'DatabaseError';
  }
}

/**
 * Log error for debugging
 * Requirement 11.3: Log errors for debugging
 */
function logError(error: Error, request: Request, _env: Env): void {
  const headers: Record<string, string> = {};
  request.headers.forEach((value, key) => {
    headers[key] = value;
  });

  const logData = {
    timestamp: new Date().toISOString(),
    error: {
      name: error.name,
      message: error.message,
      stack: error.stack,
    },
    request: {
      method: request.method,
      url: request.url,
      headers,
    },
  };

  // Log to console (visible in wrangler dev and production logs)
  console.error('API Error:', JSON.stringify(logData, null, 2));

  // In production, you might want to send to an error tracking service
  // like Sentry, LogFlare, or Cloudflare's own logging
  // You can use _env here to access environment-specific logging services
}

/**
 * Convert error to appropriate status code and error code
 * Requirement 11.3: Return appropriate status codes
 */
function getErrorDetails(error: Error): { statusCode: number; code: string; details?: any } {
  // Handle known API errors
  if (error instanceof APIError) {
    return {
      statusCode: error.statusCode,
      code: error.code,
      details: error.details,
    };
  }

  // Handle Drizzle/database errors
  if (error.message.includes('UNIQUE constraint failed')) {
    return {
      statusCode: 409,
      code: 'DUPLICATE_ENTRY',
      details: { message: 'A record with this value already exists' },
    };
  }

  if (error.message.includes('FOREIGN KEY constraint failed')) {
    return {
      statusCode: 400,
      code: 'INVALID_REFERENCE',
      details: { message: 'Referenced record does not exist' },
    };
  }

  if (error.message.includes('NOT NULL constraint failed')) {
    return {
      statusCode: 400,
      code: 'MISSING_REQUIRED_FIELD',
      details: { message: 'Required field is missing' },
    };
  }

  // Default to internal server error
  return {
    statusCode: 500,
    code: 'INTERNAL_ERROR',
  };
}

/**
 * Error handling middleware
 * Requirements: 11.1, 11.2, 11.3, 11.4, 11.5
 */
export function errorHandler(
  handler: (request: Request, env: Env, params?: Record<string, string>) => Promise<Response>
) {
  return async (request: Request, env: Env, params?: Record<string, string>): Promise<Response> => {
    try {
      return await handler(request, env, params);
    } catch (error) {
      // Requirement 11.3: Log errors for debugging
      logError(error as Error, request, env);

      const errorDetails = getErrorDetails(error as Error);

      // Requirement 11.1: Return structured error responses
      // Requirement 11.2: Include error codes and messages
      return errorResponse(
        errorDetails.code,
        (error as Error).message || 'An unexpected error occurred',
        errorDetails.statusCode,
        errorDetails.details
      );
    }
  };
}

/**
 * Async error wrapper for route handlers
 * Simplifies error handling in route handlers
 */
export function asyncHandler(
  handler: (request: Request, env: Env, params?: Record<string, string>) => Promise<Response>
) {
  return errorHandler(handler);
}
