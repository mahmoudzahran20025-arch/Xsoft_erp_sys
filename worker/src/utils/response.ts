/**
 * Response Helpers
 * 
 * Utility functions for creating consistent API responses
 */

import { APIResponse, ErrorResponse } from '../types/api';

/**
 * Create a success response
 */
export function successResponse<T>(
  data: T,
  meta?: { page?: number; limit?: number; total?: number; pages?: number; filters?: Record<string, any> },
  aggregations?: Record<string, any>
): Response {
  const response: APIResponse<T> = {
    success: true,
    data,
    ...(meta && { meta }),
    ...(aggregations && { aggregations })
  };

  return new Response(JSON.stringify(response), {
    status: 200,
    headers: {
      'Content-Type': 'application/json'
    }
  });
}

/**
 * Create an error response
 */
export function errorResponse(
  code: string,
  message: string,
  status: number = 500,
  details?: any
): Response {
  const response: ErrorResponse = {
    success: false,
    error: {
      code,
      message,
      ...(details && { details })
    }
  };

  return new Response(JSON.stringify(response), {
    status,
    headers: {
      'Content-Type': 'application/json'
    }
  });
}

/**
 * Common error responses
 */
export const ErrorResponses = {
  notFound: (resource: string = 'Resource') =>
    errorResponse('NOT_FOUND', `${resource} not found`, 404),
  
  unauthorized: (message: string = 'Authentication required') =>
    errorResponse('AUTH_REQUIRED', message, 401),
  
  invalidAuth: (message: string = 'Invalid authentication token') =>
    errorResponse('AUTH_INVALID', message, 401),
  
  forbidden: (message: string = 'Access forbidden') =>
    errorResponse('FORBIDDEN', message, 403),
  
  badRequest: (message: string, details?: any) =>
    errorResponse('VALIDATION_ERROR', message, 400, details),
  
  internalError: (message: string = 'Internal server error') =>
    errorResponse('INTERNAL_ERROR', message, 500),
  
  databaseError: (message: string = 'Database operation failed') =>
    errorResponse('DATABASE_ERROR', message, 500)
};

/**
 * Create a success response with custom status code
 */
export function successResponseWithStatus<T>(
  data: T,
  status: number,
  meta?: { page?: number; limit?: number; total?: number; pages?: number; filters?: Record<string, any> },
  aggregations?: Record<string, any>
): Response {
  const response: APIResponse<T> = {
    success: true,
    data,
    ...(meta && { meta }),
    ...(aggregations && { aggregations })
  };

  return new Response(JSON.stringify(response), {
    status,
    headers: {
      'Content-Type': 'application/json'
    }
  });
}

/**
 * Create a 201 Created response
 */
export function createdResponse<T>(data: T): Response {
  return successResponseWithStatus(data, 201);
}

/**
 * Create a 204 No Content response
 */
export function noContentResponse(): Response {
  return new Response(null, {
    status: 204
  });
}
