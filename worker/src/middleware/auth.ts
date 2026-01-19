/**
 * Authentication Middleware
 * Validates Clerk JWT tokens and extracts user information
 * Requirements: 3.1, 3.2, 3.3, 3.4
 */

import { Env } from '../types/env';
import { errorResponse, ErrorResponses } from '../utils/response';
import { UserRole, hasPermission } from '../types/roles';

export interface AuthResult {
  success: boolean;
  userId?: string;
  sessionId?: string;
  role?: string;
  error?: string;
}

export interface AuthenticatedRequest extends Request {
  userId?: string;
  sessionId?: string;
  role?: string;
}

/**
 * Extract JWT token from Authorization header
 */
function extractToken(request: Request): string | null {
  const authHeader = request.headers.get('Authorization');
  if (!authHeader) {
    return null;
  }

  // Support both "Bearer <token>" and just "<token>"
  const parts = authHeader.split(' ');
  if (parts.length === 2 && parts[0] === 'Bearer') {
    return parts[1];
  }
  
  return authHeader;
}

/**
 * Verify Clerk JWT token
 * Requirement 3.1: Validate Clerk JWT tokens on protected endpoints
 */
async function verifyClerkToken(token: string, env: Env): Promise<AuthResult> {
  try {
    // Clerk JWT verification endpoint
    const verifyUrl = `https://api.clerk.com/v1/tokens/verify`;
    
    const response = await fetch(verifyUrl, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${env.CLERK_SECRET_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ token }),
    });

    if (!response.ok) {
      return {
        success: false,
        error: 'Invalid token',
      };
    }

    const data = await response.json() as any;
    
    // Extract user information from token claims
    return {
      success: true,
      userId: data.sub || data.user_id,
      sessionId: data.sid || data.session_id,
      role: data.role || data.public_metadata?.role || 'viewer',
    };
  } catch (error) {
    return {
      success: false,
      error: 'Token verification failed',
    };
  }
}

/**
 * Authenticate request
 * Requirements: 3.2, 3.3, 3.4
 */
export async function authenticate(request: Request, env: Env): Promise<AuthResult> {
  // Requirement 3.3: Handle missing token
  const token = extractToken(request);
  if (!token) {
    return {
      success: false,
      error: 'No authentication token provided',
    };
  }

  // Requirement 3.1: Validate token
  const result = await verifyClerkToken(token, env);
  
  // Requirement 3.2: Handle invalid token
  if (!result.success) {
    return {
      success: false,
      error: result.error || 'Authentication failed',
    };
  }

  // Requirement 3.4: Extract user information
  return result;
}

/**
 * Authentication middleware
 * Protects routes by requiring valid authentication
 */
export function requirePermission(permission: string) {
  return function(handler: (request: AuthenticatedRequest, env: Env, params?: Record<string, string>) => Promise<Response>) {
    return requireAuth(async (request: AuthenticatedRequest, env: Env, params?: Record<string, string>) => {
      const userRole = request.role as UserRole;

      if (!userRole || !hasPermission(userRole, permission)) {
        return ErrorResponses.forbidden();
      }

      return handler(request, env, params);
    });
  };
}

export function requireAuth(
  handler: (request: AuthenticatedRequest, env: Env, params?: Record<string, string>) => Promise<Response>
) {
  return async (request: Request, env: Env, params?: Record<string, string>): Promise<Response> => {
    const authResult = await authenticate(request, env);

    // Requirement 3.2: Return 401 for invalid token
    // Requirement 3.3: Return 401 for missing token
    if (!authResult.success) {
      return errorResponse('AUTH_REQUIRED', authResult.error || 'Unauthorized', 401);
    }

    // Attach user info to request
    const authenticatedRequest = request as AuthenticatedRequest;
    authenticatedRequest.userId = authResult.userId;
    authenticatedRequest.sessionId = authResult.sessionId;
    authenticatedRequest.role = authResult.role;

    return handler(authenticatedRequest, env, params);
  };
}

/**
 * Optional authentication middleware
 * Extracts user info if token is present, but doesn't require it
 * Requirement 3.5: Support public endpoints without authentication
 */
export function optionalAuth(
  handler: (request: AuthenticatedRequest, env: Env, params?: Record<string, string>) => Promise<Response>
) {
  return async (request: Request, env: Env, params?: Record<string, string>): Promise<Response> => {
    const authResult = await authenticate(request, env);

    // Attach user info if authentication succeeded
    const authenticatedRequest = request as AuthenticatedRequest;
    if (authResult.success) {
      authenticatedRequest.userId = authResult.userId;
      authenticatedRequest.sessionId = authResult.sessionId;
      authenticatedRequest.role = authResult.role;
    }

    return handler(authenticatedRequest, env, params);
  };
}
