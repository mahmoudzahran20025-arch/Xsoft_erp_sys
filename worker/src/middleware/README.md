# Middleware Documentation

This directory contains middleware for the Cloudflare Worker API.

## Available Middleware

### 1. CORS Middleware (`cors.ts`)

Handles Cross-Origin Resource Sharing (CORS) for the API.

**Features:**
- Handles OPTIONS preflight requests
- Adds CORS headers to responses
- Configurable allowed origins via `ALLOWED_ORIGINS` environment variable
- Supports common HTTP methods (GET, POST, PUT, DELETE, PATCH, OPTIONS)
- Allows necessary headers (Content-Type, Authorization)

**Usage:**

```typescript
import { corsMiddleware } from './middleware';

// Wrap your handler with CORS middleware
const handler = corsMiddleware(async (request, env) => {
  // Your handler logic
  return new Response('Hello');
});
```

**Environment Variables:**
- `ALLOWED_ORIGINS`: Comma-separated list of allowed origins (default: `http://localhost:3000`)

### 2. Authentication Middleware (`auth.ts`)

Validates Clerk JWT tokens and extracts user information.

**Features:**
- Validates Clerk JWT tokens
- Extracts user ID, session ID, and role from tokens
- Returns 401 Unauthorized for invalid/missing tokens
- Supports optional authentication for public endpoints

**Usage:**

```typescript
import { requireAuth, optionalAuth } from './middleware';

// Protected route - requires authentication
router.get('/api/protected', requireAuth(async (request, env) => {
  const userId = request.userId; // Available after authentication
  const role = request.role;
  return successResponse({ userId, role });
}));

// Public route with optional authentication
router.get('/api/public', optionalAuth(async (request, env) => {
  const userId = request.userId; // May be undefined
  return successResponse({ userId: userId || 'anonymous' });
}));
```

**Environment Variables:**
- `CLERK_SECRET_KEY`: Your Clerk secret key for JWT verification

### 3. Error Handling Middleware (`error.ts`)

Catches and formats errors consistently across the API.

**Features:**
- Catches all errors and formats them consistently
- Logs errors for debugging
- Returns appropriate HTTP status codes
- Provides custom error classes for common scenarios

**Custom Error Classes:**

```typescript
import {
  ValidationError,
  NotFoundError,
  AuthenticationError,
  AuthorizationError,
  DatabaseError,
} from './middleware';

// Validation error (400)
throw new ValidationError('Invalid input', { field: 'email' });

// Not found error (404)
throw new NotFoundError('User not found');

// Authentication error (401)
throw new AuthenticationError('Invalid token');

// Authorization error (403)
throw new AuthorizationError('Insufficient permissions');

// Database error (500)
throw new DatabaseError('Query failed');
```

**Usage:**

```typescript
import { errorHandler, asyncHandler } from './middleware';

// Wrap individual route handlers
router.get('/api/data', asyncHandler(async (request, env) => {
  // Any errors thrown here will be caught and formatted
  throw new NotFoundError('Data not found');
}));

// Or wrap the entire router
const handler = errorHandler(async (request, env) => {
  return await router.handle(request, env);
});
```

## Combining Middleware

Middleware can be composed together for comprehensive request handling:

```typescript
import { corsMiddleware, errorHandler, requireAuth } from './middleware';

// Global middleware (applied to all requests)
const globalHandler = corsMiddleware(
  errorHandler(async (request, env) => {
    return await router.handle(request, env);
  })
);

// Route-specific middleware
router.get('/api/protected', 
  requireAuth(
    asyncHandler(async (request, env) => {
      // Your protected route logic
      return successResponse({ data: 'secret' });
    })
  )
);
```

## Middleware Order

The recommended order for applying middleware is:

1. **CORS** - Handle preflight requests first
2. **Error Handler** - Catch all errors
3. **Authentication** - Validate tokens (route-specific)
4. **Route Handler** - Your business logic

Example:

```typescript
export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const handler = corsMiddleware(           // 1. CORS
      errorHandler(                           // 2. Error handling
        async (req: Request, env: Env) => {
          return await router.handle(req, env); // 3. Routing (includes auth)
        }
      )
    );
    
    return await handler(request, env);
  }
};
```

## Error Response Format

All errors are returned in a consistent format:

```json
{
  "success": false,
  "error": {
    "code": "ERROR_CODE",
    "message": "Human-readable error message",
    "details": {
      "field": "additional context"
    }
  }
}
```

## Common Error Codes

- `AUTH_REQUIRED` - Authentication required (401)
- `AUTH_INVALID` - Invalid authentication token (401)
- `FORBIDDEN` - Insufficient permissions (403)
- `NOT_FOUND` - Resource not found (404)
- `VALIDATION_ERROR` - Input validation failed (400)
- `DATABASE_ERROR` - Database operation failed (500)
- `INTERNAL_ERROR` - Internal server error (500)
- `DUPLICATE_ENTRY` - Unique constraint violation (409)
- `INVALID_REFERENCE` - Foreign key constraint violation (400)
- `MISSING_REQUIRED_FIELD` - NOT NULL constraint violation (400)

## Testing Middleware

Each middleware component can be tested independently:

```typescript
// Test CORS
const request = new Request('https://api.example.com', {
  method: 'OPTIONS',
  headers: { 'Origin': 'http://localhost:3000' }
});
const response = await handlePreflight(request, env);

// Test Authentication
const authRequest = new Request('https://api.example.com', {
  headers: { 'Authorization': 'Bearer token123' }
});
const authResult = await authenticate(authRequest, env);

// Test Error Handling
try {
  throw new ValidationError('Invalid email');
} catch (error) {
  const response = await errorHandler(handler)(request, env);
}
```
