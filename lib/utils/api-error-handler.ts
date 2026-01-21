/**
 * API Error Handler
 * 
 * Unified error handling for API responses.
 * Use this wrapper in frontend to handle API errors consistently.
 * 
 * @see PROJECT_MASTER_PLAN.md - Error Handling Standards
 */

import { ApiResponse, ApiError, ERROR_CODES, ErrorCode } from '@/shared/types/api';
import { toast } from 'sonner';

/**
 * Custom error class for API errors
 */
export class ApiRequestError extends Error {
  public readonly code: ErrorCode;
  public readonly details?: Record<string, string[]>;

  constructor(error: ApiError) {
    super(error.message);
    this.name = 'ApiRequestError';
    this.code = error.code as ErrorCode;
    this.details = error.details;
  }

  /**
   * Check if this is a specific error type
   */
  is(code: ErrorCode): boolean {
    return this.code === code;
  }

  /**
   * Check if this is an authentication error
   */
  isAuthError(): boolean {
    const authCodes = [
      ERROR_CODES.UNAUTHORIZED,
      ERROR_CODES.TOKEN_EXPIRED,
      ERROR_CODES.INVALID_TOKEN,
    ] as const;
    return (authCodes as readonly string[]).includes(this.code);
  }

  /**
   * Check if this is an authorization error
   */
  isPermissionError(): boolean {
    const permCodes = [
      ERROR_CODES.FORBIDDEN,
      ERROR_CODES.INSUFFICIENT_PERMISSIONS,
      ERROR_CODES.BRANCH_ACCESS_DENIED,
    ] as const;
    return (permCodes as readonly string[]).includes(this.code);
  }

  /**
   * Check if this is a validation error
   */
  isValidationError(): boolean {
    const validationCodes = [
      ERROR_CODES.VALIDATION_ERROR,
      ERROR_CODES.INVALID_INPUT,
      ERROR_CODES.MISSING_REQUIRED_FIELD,
    ] as const;
    return (validationCodes as readonly string[]).includes(this.code);
  }

  /**
   * Check if this is a not found error
   */
  isNotFoundError(): boolean {
    const notFoundCodes = [
      ERROR_CODES.NOT_FOUND,
      ERROR_CODES.USER_NOT_FOUND,
      ERROR_CODES.BRANCH_NOT_FOUND,
      ERROR_CODES.TASK_NOT_FOUND,
      ERROR_CODES.SHIFT_NOT_FOUND,
    ] as const;
    return (notFoundCodes as readonly string[]).includes(this.code);
  }
}

/**
 * Default error messages for common error codes
 */
const DEFAULT_ERROR_MESSAGES: Record<string, string> = {
  [ERROR_CODES.UNAUTHORIZED]: 'Please sign in to continue.',
  [ERROR_CODES.TOKEN_EXPIRED]: 'Your session has expired. Please sign in again.',
  [ERROR_CODES.FORBIDDEN]: 'You do not have permission to perform this action.',
  [ERROR_CODES.NOT_FOUND]: 'The requested resource was not found.',
  [ERROR_CODES.VALIDATION_ERROR]: 'Please check your input and try again.',
  [ERROR_CODES.INTERNAL_ERROR]: 'An unexpected error occurred. Please try again later.',
};

/**
 * Options for handleApiError
 */
interface HandleApiErrorOptions {
  /** Show toast notification (default: true) */
  showToast?: boolean;
  /** Custom error messages by code */
  customMessages?: Record<string, string>;
  /** Callback for authentication errors */
  onAuthError?: () => void;
  /** Callback for permission errors */
  onPermissionError?: () => void;
}

/**
 * Handles API response and extracts data or throws error.
 * Use this to wrap API calls for consistent error handling.
 * 
 * @example
 * // In a React component or hook:
 * const createBranch = async (data: CreateBranchInput) => {
 *   const response = await api.post('/api/branches', data);
 *   return handleApiResponse(response, {
 *     showToast: true,
 *     onAuthError: () => router.push('/sign-in'),
 *   });
 * };
 * 
 * @param response - The API response object
 * @param options - Error handling options
 * @returns The data from the response
 * @throws ApiRequestError if the response indicates failure
 */
export function handleApiResponse<T>(
  response: ApiResponse<T>,
  options: HandleApiErrorOptions = {}
): T {
  const { showToast = true, customMessages = {}, onAuthError, onPermissionError } = options;

  if (response.success && response.data !== undefined) {
    return response.data;
  }

  // Extract error
  const error = response.error ?? {
    code: ERROR_CODES.INTERNAL_ERROR,
    message: 'An unknown error occurred',
  };

  // Create error instance
  const apiError = new ApiRequestError(error);

  // Handle special cases
  if (apiError.isAuthError() && onAuthError) {
    onAuthError();
  }

  if (apiError.isPermissionError() && onPermissionError) {
    onPermissionError();
  }

  // Show toast notification
  if (showToast) {
    const message =
      customMessages[error.code] ??
      error.message ??
      DEFAULT_ERROR_MESSAGES[error.code] ??
      DEFAULT_ERROR_MESSAGES[ERROR_CODES.INTERNAL_ERROR];

    toast.error(message);
  }

  throw apiError;
}

/**
 * Wraps an async function with error handling.
 * 
 * @example
 * const safeFetch = withErrorHandling(async () => {
 *   const response = await api.get('/api/branches');
 *   return response.data;
 * });
 * 
 * const branches = await safeFetch(); // Shows toast on error
 */
export function withErrorHandling<T extends (...args: any[]) => Promise<any>>(
  fn: T,
  options: HandleApiErrorOptions = {}
): T {
  return (async (...args: Parameters<T>) => {
    try {
      return await fn(...args);
    } catch (error) {
      const { showToast = true } = options;

      if (error instanceof ApiRequestError) {
        if (showToast) {
          toast.error(error.message);
        }
        throw error;
      }

      // Handle unexpected errors
      const message = error instanceof Error ? error.message : 'An unexpected error occurred';
      if (showToast) {
        toast.error(message);
      }
      throw new ApiRequestError({
        code: ERROR_CODES.INTERNAL_ERROR,
        message,
      });
    }
  }) as T;
}

/**
 * Creates a standardized success response
 */
export function successResponse<T>(data: T, meta?: ApiResponse['meta']): ApiResponse<T> {
  return {
    success: true,
    data,
    meta,
  };
}

/**
 * Creates a standardized error response
 */
export function errorResponse(
  code: ErrorCode,
  message: string,
  details?: Record<string, string[]>
): ApiResponse {
  return {
    success: false,
    error: {
      code,
      message,
      details,
    },
  };
}
