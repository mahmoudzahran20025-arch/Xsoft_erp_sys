/**
 * API Types
 * 
 * Defines TypeScript types for API requests and responses
 */

/**
 * Standard API response format
 */
export interface APIResponse<T = any> {
  success: boolean;
  data?: T;
  error?: {
    code: string;
    message: string;
    details?: any;
  };
  meta?: {
    page?: number;
    limit?: number;
    total?: number;
    pages?: number;
    filters?: Record<string, any>;
  };
  aggregations?: Record<string, any>;
}

/**
 * Error response format
 */
export interface ErrorResponse {
  success: false;
  error: {
    code: string;
    message: string;
    details?: any;
  };
}

/**
 * Route handler function type
 */
export type RouteHandler = (
  request: Request,
  env: Env,
  params: Record<string, string>
) => Promise<Response>;

/**
 * Middleware function type
 */
export type Middleware = (
  request: Request,
  env: Env,
  next: () => Promise<Response>
) => Promise<Response>;

/**
 * Authentication result
 */
export interface AuthResult {
  success: boolean;
  userId?: string;
  role?: string;
  error?: string;
}

import { Env } from './env';
