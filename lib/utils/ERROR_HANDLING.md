# Error Handling System

This document describes the comprehensive error handling system implemented in the Inventory ERP System.

## Overview

The error handling system provides:

- **Centralized error handling** with consistent error types and responses
- **User-friendly error messages** that hide technical details in production
- **Validation error formatting** with field-level error messages
- **Error logging** to console and monitoring services
- **React error boundaries** to catch and display component errors
- **Retry mechanisms** for transient failures
- **Type-safe error handling** throughout the application

## Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                     Error Sources                            │
│  Validation │ Database │ Network │ Business Logic │ Unknown  │
└─────────────────────────────────────────────────────────────┘
                              │
                              ↓
┌─────────────────────────────────────────────────────────────┐
│                    Error Handler                             │
│  - Classify errors                                           │
│  - Format error messages                                     │
│  - Log errors                                                │
│  - Notify monitoring service                                 │
└─────────────────────────────────────────────────────────────┘
                              │
                              ↓
┌─────────────────────────────────────────────────────────────┐
│                  Error Response                              │
│  API Routes │ Server Actions │ Client Components             │
└─────────────────────────────────────────────────────────────┘
```

## Error Types

### AppError (Base Class)

All custom errors extend `AppError`:

```typescript
import { AppError, ErrorType, ErrorSeverity } from '@/lib/utils/error-handler'

throw new AppError(
  'Something went wrong',
  ErrorType.UNKNOWN,
  ErrorSeverity.MEDIUM,
  500,
  true, // isOperational
  { userId: '123' } // context
)
```

### Specialized Error Classes

```typescript
// Validation errors (400)
throw new ValidationError('Validation failed', {
  email: 'Invalid email format',
  password: 'Password must be at least 8 characters',
})

// Authentication errors (401)
throw new AuthenticationError('You must be logged in')

// Authorization errors (403)
throw new AuthorizationError('Insufficient permissions')

// Not found errors (404)
throw new NotFoundError('Product')

// Conflict errors (409)
throw new ConflictError('Product code already exists')

// Database errors (500)
throw new DatabaseError('Failed to save record')

// Business rule errors (422)
throw new BusinessRuleError('Cannot transfer to the same branch')
```

## Usage Examples

### 1. Server Actions

```typescript
// lib/actions/products.ts
import { withAuthRoleAndValidation, successResponse } from '@/lib/utils/action-wrapper'
import { productSchema } from '@/lib/validation/schemas'
import { NotFoundError, ConflictError } from '@/lib/utils/error-handler'

export const createProduct = withAuthRoleAndValidation(
  ['Admin', 'Manager'],
  productSchema,
  async (user, validatedData) => {
    // Check for duplicate code
    const existing = await db.query.products.findFirst({
      where: eq(products.code, validatedData.code),
    })

    if (existing) {
      throw new ConflictError('Product code already exists')
    }

    // Create product
    const [product] = await db.insert(products).values({
      ...validatedData,
      created_by: user.id,
    }).returning()

    return successResponse(product, 'Product created successfully')
  }
)
```

### 2. API Routes

```typescript
// app/api/products/route.ts
import { withApiErrorHandling } from '@/lib/utils/api-error-handler'
import { NextRequest, NextResponse } from 'next/server'

export const GET = withApiErrorHandling(async (request: NextRequest) => {
  const products = await db.query.products.findMany()
  
  return NextResponse.json({
    success: true,
    data: products,
  })
})
```

### 3. Client Components

```typescript
'use client'

import { useFormSubmit } from '@/lib/hooks/use-error-handler'
import { ErrorDisplay } from '@/components/ui/error-display'

export function ProductForm() {
  const { loading, error, errors, handleSubmit } = useFormSubmit({
    onSubmit: async (data) => {
      return await createProduct(data)
    },
    successMessage: 'Product created successfully',
    resetOnSuccess: true,
  })

  return (
    <form onSubmit={(e) => {
      e.preventDefault()
      const formData = new FormData(e.currentTarget)
      handleSubmit(Object.fromEntries(formData))
    }}>
      {error && (
        <ErrorDisplay
          message={error}
          errors={errors}
          variant="error"
        />
      )}
      
      {/* Form fields */}
      
      <button type="submit" disabled={loading}>
        {loading ? 'Creating...' : 'Create Product'}
      </button>
    </form>
  )
}
```

### 4. Error Boundaries

```typescript
// app/dashboard/layout.tsx
import { ErrorBoundary } from '@/components/error-boundary'

export default function DashboardLayout({ children }) {
  return (
    <ErrorBoundary
      showDetails={process.env.NODE_ENV === 'development'}
      onError={(error, errorInfo) => {
        // Log to monitoring service
        console.error('Dashboard error:', error, errorInfo)
      }}
    >
      {children}
    </ErrorBoundary>
  )
}
```

### 5. Async Operations with Retry

```typescript
import { retry } from '@/lib/utils/error-handler'

const data = await retry(
  async () => {
    return await fetchDataFromAPI()
  },
  {
    maxAttempts: 3,
    delayMs: 1000,
    backoff: 'exponential',
    onRetry: (attempt, error) => {
      console.log(`Retry attempt ${attempt}:`, error.message)
    },
  }
)
```

### 6. Validation

```typescript
import { validateOrThrow } from '@/lib/utils/error-handler'
import { productSchema } from '@/lib/validation/schemas'

// Throws ValidationError if invalid
const validatedData = validateOrThrow(productSchema, formData)
```

## Validation Schemas

All validation schemas are defined in `lib/validation/schemas.ts` with:

- **Localization support** for error messages
- **Custom validation rules** for business logic
- **Strict mode** to prevent extra fields
- **Transform functions** to normalize data
- **Cross-field validation** using `.refine()`

Example:

```typescript
export const productSchema = z
  .object({
    code: productCodeSchema,
    name: requiredStringSchema,
    cost_price: nonNegativeNumberSchema,
    selling_price: positiveNumberSchema,
  })
  .strict()
  .refine((data) => data.selling_price >= data.cost_price, {
    message: 'Selling price must be greater than or equal to cost price',
    path: ['selling_price'],
  })
```

## Error Display Components

### ErrorDisplay

General-purpose error display:

```typescript
<ErrorDisplay
  title="Error"
  message="Failed to save product"
  variant="error"
  errors={{ code: 'Code already exists' }}
  onRetry={() => handleRetry()}
  onDismiss={() => clearError()}
/>
```

### FieldError

Inline field error:

```typescript
<input name="email" />
<FieldError error={errors?.email} />
```

### ErrorSummary

Form error summary:

```typescript
<ErrorSummary
  errors={errors}
  title="Please fix the following errors:"
/>
```

### NetworkError

Network error with retry:

```typescript
<NetworkError onRetry={() => refetch()} />
```

### NotFoundError

404 error display:

```typescript
<NotFoundError
  resource="Product"
  onGoBack={() => router.back()}
/>
```

## Error Logging

Errors are automatically logged based on severity:

- **CRITICAL/HIGH**: `console.error()` + monitoring service
- **MEDIUM**: `console.warn()`
- **LOW**: `console.info()`

In production, errors are sent to a monitoring service (to be configured).

## Best Practices

1. **Always use typed errors**: Use specific error classes instead of generic `Error`
2. **Provide context**: Include relevant data in error context
3. **User-friendly messages**: Write clear, actionable error messages
4. **Handle errors at boundaries**: Use error boundaries and try-catch blocks
5. **Log appropriately**: Log errors with appropriate severity levels
6. **Validate early**: Validate input at API boundaries
7. **Fail fast**: Throw errors early when validation fails
8. **Provide recovery options**: Always offer retry or alternative actions
9. **Test error paths**: Write tests for error scenarios
10. **Monitor errors**: Set up error monitoring in production

## Configuration

### Error Message Localization

```typescript
import { setErrorMessages } from '@/lib/validation/schemas'

// Set Arabic error messages
setErrorMessages({
  required: 'هذا الحقل مطلوب',
  invalid_email: 'البريد الإلكتروني غير صالح',
  positive_number: 'يجب أن يكون رقمًا موجبًا',
  // ... more messages
})
```

### Monitoring Service Integration

Update `ErrorHandler.sendToMonitoringService()` in `lib/utils/error-handler.ts` to integrate with your monitoring service (e.g., Sentry, LogRocket).

## Testing

```typescript
import { describe, it, expect } from 'vitest'
import { ValidationError, NotFoundError } from '@/lib/utils/error-handler'

describe('Error Handling', () => {
  it('should throw ValidationError for invalid data', () => {
    expect(() => {
      validateOrThrow(productSchema, { code: '' })
    }).toThrow(ValidationError)
  })

  it('should format validation errors correctly', () => {
    try {
      validateOrThrow(productSchema, { code: '' })
    } catch (error) {
      expect(error).toBeInstanceOf(ValidationError)
      expect(error.errors).toHaveProperty('code')
    }
  })
})
```

## Migration Guide

To migrate existing code to use the new error handling system:

1. Replace `throw new Error()` with specific error classes
2. Wrap server actions with `withAuth` or `withAuthRoleAndValidation`
3. Use `useFormSubmit` or `useAsyncOperation` in client components
4. Add error boundaries to layout components
5. Replace inline error handling with `ErrorDisplay` components
6. Update validation to use enhanced Zod schemas

## Troubleshooting

### Error not being caught

- Ensure error boundaries are in place
- Check that async errors are properly awaited
- Verify error is thrown, not returned

### Validation errors not displaying

- Check that schema is using `.strict()` mode
- Verify field names match between schema and form
- Ensure `formatZodError` is being used

### Error logging not working

- Check console for error output
- Verify error severity is set correctly
- Ensure monitoring service is configured

## Future Enhancements

- [ ] Integrate with Sentry for error tracking
- [ ] Add error analytics dashboard
- [ ] Implement error rate limiting
- [ ] Add error recovery suggestions
- [ ] Support for multiple languages
- [ ] Automated error categorization
- [ ] Error trend analysis
