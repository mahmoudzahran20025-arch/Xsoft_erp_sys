/**
 * CORS Middleware
 * Handles Cross-Origin Resource Sharing for the Worker API
 * Requirements: 4.1, 4.2, 4.3, 4.4, 4.5
 */

import { Env } from '../types/env';

/**
 * Get allowed origins from environment or use defaults
 */
function getAllowedOrigins(env: Env): string[] {
  const origins = env.ALLOWED_ORIGINS || 'http://localhost:3000';
  return origins.split(',').map(origin => origin.trim());
}

/**
 * Check if origin is allowed
 */
function isOriginAllowed(origin: string | null, allowedOrigins: string[]): boolean {
  if (!origin) return false;
  return allowedOrigins.includes(origin) || allowedOrigins.includes('*');
}

/**
 * Handle OPTIONS preflight requests
 * Requirement 4.2: Support preflight OPTIONS requests
 */
export function handlePreflight(request: Request, env: Env): Response | null {
  if (request.method !== 'OPTIONS') {
    return null;
  }

  const origin = request.headers.get('Origin');
  const allowedOrigins = getAllowedOrigins(env);

  if (!isOriginAllowed(origin, allowedOrigins)) {
    return new Response('Forbidden', { status: 403 });
  }

  return new Response(null, {
    status: 204,
    headers: {
      'Access-Control-Allow-Origin': origin || '*',
      'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, PATCH, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type, Authorization',
      'Access-Control-Max-Age': '86400',
    },
  });
}

/**
 * Add CORS headers to response
 * Requirements: 4.1, 4.3, 4.4, 4.5
 */
export function addCorsHeaders(response: Response, request: Request, env: Env): Response {
  const origin = request.headers.get('Origin');
  const allowedOrigins = getAllowedOrigins(env);

  // Clone response to modify headers
  const newResponse = new Response(response.body, response);

  // Requirement 4.1: Allow requests from configured origins
  if (isOriginAllowed(origin, allowedOrigins)) {
    newResponse.headers.set('Access-Control-Allow-Origin', origin || '*');
  }

  // Requirement 4.4: Allow common HTTP methods
  newResponse.headers.set('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, PATCH, OPTIONS');
  
  // Requirement 4.5: Allow necessary headers
  newResponse.headers.set('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  
  // Allow credentials if needed
  newResponse.headers.set('Access-Control-Allow-Credentials', 'true');

  return newResponse;
}

/**
 * CORS middleware wrapper
 * Combines preflight handling and header addition
 */
export function corsMiddleware(
  handler: (request: Request, env: Env) => Promise<Response>
) {
  return async (request: Request, env: Env): Promise<Response> => {
    // Handle preflight requests
    const preflightResponse = handlePreflight(request, env);
    if (preflightResponse) {
      return preflightResponse;
    }

    // Process request and add CORS headers to response
    const response = await handler(request, env);
    return addCorsHeaders(response, request, env);
  };
}
