/**
 * Error Handling Examples
 * 
 * This file contains examples of how to use the error handling system
 * in different scenarios throughout the application.
 */

// ============================================================================
// Example 1: Server Action with Authentication and Validation
// ============================================================================

/*
import { withAuthRoleAndValidation, successResponse } from '@/lib/utils/action-wrapper'
import { productSchema } from '@/lib/validation/schemas'
import { ConflictError, BusinessRuleError } from '@/lib/utils/error-handler'
// import { db } from '@/lib/db'
import { products } from '@/db/schema'
import { eq } from 'drizzle-orm'

export const createProduct = withAuthRoleAndValidation(
  ['Admin', 'Manager'], // Allowed roles
  productSchema, // Validation schema
  async (user, validatedData) => {
    // Check for duplicate code
    const existing = await db.query.products.findFirst({
      where: eq(products.code, validatedData.code),
    })

    if (existing) {
      throw new ConflictError('Product code already exists', {
        code: validatedData.code,
      })
    }

    // Business rule validation
    if (validatedData.selling_price < validatedData.cost_price) {
      throw new BusinessRuleError('Selling price cannot be less than cost price')
    }

    // Create product
    const [product] = await db
      .insert(products)
      .values({
        ...validatedData,
        created_by: user.id,
      })
      .returning()

    return successResponse(product, 'Product created successfully')
  }
)
*/

// ============================================================================
// Example 2: Client Component with Form Submission
// ============================================================================

/*
'use client'

import { useFormSubmit } from '@/lib/hooks/use-error-handler'
import { ErrorDisplay, ErrorSummary } from '@/components/ui/error-display'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { createProduct } from '@/lib/actions/products'

export function ProductForm() {
  const { loading, error, errors, handleSubmit, reset } = useFormSubmit({
    onSubmit: async (data) => {
      const result = await createProduct(data)
      if (!result.success) {
        throw new Error(result.error)
      }
      return result
    },
    successMessage: 'Product created successfully',
    resetOnSuccess: true,
    onSuccess: (result) => {
      console.log('Product created:', result.data)
    },
  })

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault()
        const formData = new FormData(e.currentTarget)
        handleSubmit(Object.fromEntries(formData))
      }}
    >
      {error && <ErrorDisplay message={error} variant="error" />}
      {errors && <ErrorSummary errors={errors} />}

      <div className="space-y-4">
        <div>
          <label htmlFor="code">Product Code</label>
          <Input id="code" name="code" required />
          {errors?.code && <FieldError error={errors.code} />}
        </div>

        <div>
          <label htmlFor="name">Product Name</label>
          <Input id="name" name="name" required />
          {errors?.name && <FieldError error={errors.name} />}
        </div>

        <Button type="submit" disabled={loading}>
          {loading ? 'Creating...' : 'Create Product'}
        </Button>
      </div>
    </form>
  )
}
*/

// ============================================================================
// Example 3: Async Operation with Retry
// ============================================================================

/*
import { useAsyncOperation } from '@/lib/hooks/use-error-handler'
import { retry } from '@/lib/utils/error-handler'

export function DataFetcher() {
  const { loading, error, execute } = useAsyncOperation({
    showErrorToast: true,
    showSuccessToast: true,
    successMessage: 'Data loaded successfully',
  })

  const fetchData = async () => {
    await execute(async () => {
      // Retry up to 3 times with exponential backoff
      return await retry(
        async () => {
          const response = await fetch('/api/data')
          if (!response.ok) throw new Error('Failed to fetch')
          return response.json()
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
    })
  }

  if (loading) return <div>Loading...</div>
  if (error) return <ErrorDisplay message={error} onRetry={fetchData} />

  return <button onClick={fetchData}>Load Data</button>
}
*/

// ============================================================================
// Example 4: API Route with Error Handling
// ============================================================================

/*
import { NextRequest, NextResponse } from 'next/server'
import { withApiErrorHandling, generateRequestId } from '@/lib/utils/api-error-handler'
import { NotFoundError, AuthenticationError } from '@/lib/utils/error-handler'
import { auth } from '@clerk/nextjs/server'

export const GET = withApiErrorHandling(async (request: NextRequest) => {
  const requestId = generateRequestId()
  
  // Check authentication
  const { userId } = await auth()
  if (!userId) {
    throw new AuthenticationError('You must be logged in')
  }

  // Get product ID from URL
  const productId = request.nextUrl.searchParams.get('id')
  if (!productId) {
    throw new NotFoundError('Product')
  }

  // Fetch product
  const product = await db.query.products.findFirst({
    where: eq(products.id, productId),
  })

  if (!product) {
    throw new NotFoundError('Product')
  }

  return NextResponse.json(
    {
      success: true,
      data: product,
    },
    {
      headers: {
        'X-Request-ID': requestId,
      },
    }
  )
})
*/

// ============================================================================
// Example 5: Error Boundary Usage
// ============================================================================

/*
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
      <div className="dashboard-layout">
        {children}
      </div>
    </ErrorBoundary>
  )
}
*/

// ============================================================================
// Example 6: Custom Validation with Business Rules
// ============================================================================

/*
import { z } from 'zod'
import { validateOrThrow } from '@/lib/utils/error-handler'

const transferSchema = z
  .object({
    source_branch_id: z.string(),
    destination_branch_id: z.string(),
    product_id: z.string(),
    quantity: z.number().positive(),
  })
  .refine(
    (data) => data.source_branch_id !== data.destination_branch_id,
    {
      message: 'Source and destination branches must be different',
      path: ['destination_branch_id'],
    }
  )

export async function createTransfer(data: unknown) {
  // Validate input
  const validated = validateOrThrow(transferSchema, data)

  // Check stock availability
  const currentStock = await getCurrentStock(
    validated.product_id,
    validated.source_branch_id
  )

  if (currentStock < validated.quantity) {
    throw new BusinessRuleError(
      `Insufficient stock. Available: ${currentStock}, Requested: ${validated.quantity}`
    )
  }

  // Create transfer...
}
*/

// ============================================================================
// Example 7: Error Logging and Monitoring
// ============================================================================

/*
import { ErrorHandler, ErrorSeverity } from '@/lib/utils/error-handler'

// Register error listener for monitoring
const errorHandler = ErrorHandler.getInstance()

errorHandler.onError((error) => {
  // Send critical errors to monitoring service
  if (error.severity === ErrorSeverity.CRITICAL) {
    // sendToSentry(error)
    // sendToSlack(error)
  }

  // Log to analytics
  // analytics.track('error', {
  //   type: error.type,
  //   message: error.message,
  //   context: error.context,
  // })
})
*/

// ============================================================================
// Example 8: Localized Error Messages
// ============================================================================

/*
import { setErrorMessages } from '@/lib/validation/schemas'

// Set Arabic error messages
setErrorMessages({
  required: 'هذا الحقل مطلوب',
  invalid_email: 'البريد الإلكتروني غير صالح',
  positive_number: 'يجب أن يكون رقمًا موجبًا',
  non_negative_number: 'يجب أن يكون رقمًا غير سالب',
  min_length: (min) => `يجب أن يكون ${min} أحرف على الأقل`,
  max_length: (max) => `يجب أن يكون ${max} أحرف على الأكثر`,
  invalid_format: 'تنسيق غير صالح',
  invalid_date: 'تاريخ غير صالح',
  invalid_type: 'نوع غير صالح',
})
*/

export {}
