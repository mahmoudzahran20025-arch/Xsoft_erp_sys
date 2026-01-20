import { z } from 'zod'

// ============================================================================
// Error Message Localization Support
// ============================================================================

export type ValidationErrorMessages = {
  required: string
  invalid_email: string
  positive_number: string
  non_negative_number: string
  min_length: (min: number) => string
  max_length: (max: number) => string
  invalid_format: string
  invalid_date: string
  invalid_type: string
}

// Default English messages
export const defaultErrorMessages: ValidationErrorMessages = {
  required: 'This field is required',
  invalid_email: 'Invalid email address',
  positive_number: 'Must be a positive number',
  non_negative_number: 'Must be a non-negative number',
  min_length: (min) => `Must be at least ${min} characters`,
  max_length: (max) => `Must be at most ${max} characters`,
  invalid_format: 'Invalid format',
  invalid_date: 'Invalid date',
  invalid_type: 'Invalid type',
}

// Current error messages (can be swapped for localization)
let errorMessages = defaultErrorMessages

export function setErrorMessages(messages: Partial<ValidationErrorMessages>) {
  errorMessages = { ...defaultErrorMessages, ...messages }
}

export function getErrorMessages(): ValidationErrorMessages {
  return errorMessages
}

// ============================================================================
// Common Validation Schemas
// ============================================================================

export const emailSchema = z
  .string()
  .email(errorMessages.invalid_email)
  .transform((val) => val.toLowerCase().trim())

export const requiredStringSchema = z
  .string()
  .min(1, errorMessages.required)
  .transform((val) => val.trim())

export const optionalStringSchema = z
  .string()
  .optional()
  .transform((val) => val?.trim())

export const positiveNumberSchema = z
  .number()
  .positive(errorMessages.positive_number)

export const nonNegativeNumberSchema = z
  .number()
  .nonnegative(errorMessages.non_negative_number)

export const dateSchema = z.coerce.date({
  errorMap: () => ({ message: errorMessages.invalid_date }),
})

export const booleanSchema = z.boolean({
  errorMap: () => ({ message: errorMessages.invalid_type }),
})

// ============================================================================
// Branch Schemas
// ============================================================================

export const branchCodeSchema = z
  .string()
  .min(2, errorMessages.min_length(2))
  .max(10, errorMessages.max_length(10))
  .regex(
    /^[A-Z0-9-]+$/,
    'Branch code must contain only uppercase letters, numbers, and hyphens'
  )
  .transform((val) => val.toUpperCase().trim())

export const branchStatusSchema = z.enum(['active', 'inactive'], {
  errorMap: () => ({ message: 'Status must be either active or inactive' }),
})

export const branchSchema = z
  .object({
    code: branchCodeSchema,
    name: requiredStringSchema,
    status: branchStatusSchema.default('active'),
  })
  .strict()

// ============================================================================
// Product Schemas
// ============================================================================

export const productCodeSchema = z
  .string()
  .min(2, errorMessages.min_length(2))
  .max(20, errorMessages.max_length(20))
  .regex(/^[A-Z0-9-]+$/, 'Product code must contain only uppercase letters, numbers, and hyphens')
  .transform((val) => val.toUpperCase().trim())

export const productTypeSchema = z.enum(['physical', 'service', 'composite'], {
  errorMap: () => ({
    message: 'Product type must be physical, service, or composite',
  }),
})

export const trackingMethodSchema = z.enum(['perpetual', 'periodic'], {
  errorMap: () => ({
    message: 'Tracking method must be perpetual or periodic',
  }),
})

export const productSchema = z
  .object({
    code: productCodeSchema,
    name: requiredStringSchema,
    category_id: requiredStringSchema,
    product_type: productTypeSchema.default('physical'),
    unit: requiredStringSchema,
    cost_price: nonNegativeNumberSchema,
    selling_price: positiveNumberSchema,
    reorder_point: nonNegativeNumberSchema.default(0),
    tracking_method: trackingMethodSchema.default('perpetual'),
    active: booleanSchema.default(true),
  })
  .strict()
  .refine((data) => data.selling_price >= data.cost_price, {
    message: 'Selling price must be greater than or equal to cost price',
    path: ['selling_price'],
  })

// ============================================================================
// Inventory Movement Schemas
// ============================================================================

export const movementTypeSchema = z.enum(
  [
    'purchase',
    'sale',
    'transfer_in',
    'transfer_out',
    'return',
    'waste',
    'adjustment',
    'opening_balance',
  ],
  {
    errorMap: () => ({ message: 'Invalid movement type' }),
  }
)

export const inventoryMovementSchema = z
  .object({
    product_id: requiredStringSchema,
    branch_id: requiredStringSchema,
    movement_type: movementTypeSchema,
    quantity: z.number().refine((val) => val !== 0, {
      message: 'Quantity cannot be zero',
    }),
    reference_type: optionalStringSchema,
    reference_id: optionalStringSchema,
    notes: optionalStringSchema,
  })
  .strict()
  .refine(
    (data) => {
      const increaseTypes = ['purchase', 'transfer_in', 'return', 'opening_balance']
      const decreaseTypes = ['sale', 'transfer_out', 'waste']
      
      if (increaseTypes.includes(data.movement_type)) {
        return data.quantity > 0
      }
      if (decreaseTypes.includes(data.movement_type)) {
        return data.quantity < 0
      }
      return true // adjustment can be positive or negative
    },
    {
      message: 'Quantity sign does not match movement type',
      path: ['quantity'],
    }
  )

// ============================================================================
// Daily Snapshot Schemas
// ============================================================================

export const snapshotStatusSchema = z.enum(['draft', 'approved', 'locked'], {
  errorMap: () => ({ message: 'Invalid snapshot status' }),
})

export const dailySnapshotSchema = z
  .object({
    snapshot_date: dateSchema,
    product_id: requiredStringSchema,
    branch_id: requiredStringSchema,
    morning_count: nonNegativeNumberSchema,
    evening_count: nonNegativeNumberSchema,
    notes: optionalStringSchema,
    status: snapshotStatusSchema.default('draft'),
  })
  .strict()

// ============================================================================
// Document Schemas
// ============================================================================

export const documentTypeSchema = z.enum(['transfer', 'return', 'waste'], {
  errorMap: () => ({ message: 'Invalid document type' }),
})

export const documentStatusSchema = z.enum(
  ['draft', 'pending', 'approved', 'posted', 'locked'],
  {
    errorMap: () => ({ message: 'Invalid document status' }),
  }
)

export const documentSchema = z
  .object({
    document_type: documentTypeSchema,
    document_date: dateSchema,
    branch_id: requiredStringSchema,
    destination_branch_id: optionalStringSchema,
    notes: optionalStringSchema,
    status: documentStatusSchema.default('draft'),
  })
  .strict()
  .refine(
    (data) => {
      if (data.document_type === 'transfer') {
        return !!data.destination_branch_id
      }
      return true
    },
    {
      message: 'Destination branch is required for transfer documents',
      path: ['destination_branch_id'],
    }
  )
  .refine(
    (data) => {
      if (data.document_type === 'transfer' && data.destination_branch_id) {
        return data.branch_id !== data.destination_branch_id
      }
      return true
    },
    {
      message: 'Source and destination branches must be different',
      path: ['destination_branch_id'],
    }
  )

export const documentItemSchema = z
  .object({
    product_id: requiredStringSchema,
    quantity: positiveNumberSchema,
    unit_price: nonNegativeNumberSchema,
    notes: optionalStringSchema,
  })
  .strict()

// ============================================================================
// Sale Schemas
// ============================================================================

export const paymentMethodSchema = z.enum(['cash', 'card', 'mixed'], {
  errorMap: () => ({ message: 'Invalid payment method' }),
})

export const saleSchema = z
  .object({
    sale_date: dateSchema,
    branch_id: requiredStringSchema,
    shift_id: requiredStringSchema,
    customer_name: optionalStringSchema,
    payment_method: paymentMethodSchema,
    cash_amount: nonNegativeNumberSchema.default(0),
    card_amount: nonNegativeNumberSchema.default(0),
  })
  .strict()
  .refine(
    (data) => {
      if (data.payment_method === 'cash') {
        return data.cash_amount > 0 && data.card_amount === 0
      }
      if (data.payment_method === 'card') {
        return data.card_amount > 0 && data.cash_amount === 0
      }
      if (data.payment_method === 'mixed') {
        return data.cash_amount > 0 && data.card_amount > 0
      }
      return true
    },
    {
      message: 'Payment amounts must match payment method',
      path: ['payment_method'],
    }
  )

export const saleItemSchema = z
  .object({
    product_id: requiredStringSchema,
    quantity: positiveNumberSchema,
    unit_price: positiveNumberSchema,
  })
  .strict()

// ============================================================================
// Cash Shift Schemas
// ============================================================================

export const shiftStatusSchema = z.enum(['open', 'closed', 'reconciled'], {
  errorMap: () => ({ message: 'Invalid shift status' }),
})

export const cashShiftSchema = z
  .object({
    shift_date: dateSchema,
    branch_id: requiredStringSchema,
    opening_balance: nonNegativeNumberSchema,
    closing_balance: nonNegativeNumberSchema.optional(),
    notes: optionalStringSchema,
    status: shiftStatusSchema.default('open'),
  })
  .strict()

export const shiftExpenseSchema = z
  .object({
    amount: positiveNumberSchema,
    category: requiredStringSchema,
    notes: requiredStringSchema,
  })
  .strict()

// ============================================================================
// Attendance Schemas
// ============================================================================

export const attendanceStatusSchema = z.enum(
  ['present', 'absent', 'late', 'half_day'],
  {
    errorMap: () => ({ message: 'Invalid attendance status' }),
  }
)

export const attendanceSchema = z
  .object({
    user_id: requiredStringSchema,
    branch_id: requiredStringSchema,
    attendance_date: dateSchema,
    check_in_time: dateSchema,
    check_out_time: dateSchema.optional(),
    work_hours: nonNegativeNumberSchema.optional(),
    status: attendanceStatusSchema,
    notes: optionalStringSchema,
  })
  .strict()
  .refine(
    (data) => {
      if (data.check_out_time) {
        return data.check_out_time > data.check_in_time
      }
      return true
    },
    {
      message: 'Check-out time must be after check-in time',
      path: ['check_out_time'],
    }
  )

// ============================================================================
// Task Schemas
// ============================================================================

export const taskStatusSchema = z.enum(
  ['pending', 'in_progress', 'completed', 'cancelled'],
  {
    errorMap: () => ({ message: 'Invalid task status' }),
  }
)

export const taskPrioritySchema = z.enum(['low', 'medium', 'high', 'urgent'], {
  errorMap: () => ({ message: 'Invalid task priority' }),
})

export const taskSchema = z
  .object({
    title: requiredStringSchema,
    description: optionalStringSchema,
    assigned_to: optionalStringSchema,
    branch_id: requiredStringSchema,
    due_date: dateSchema.optional(),
    priority: taskPrioritySchema.default('medium'),
    status: taskStatusSchema.default('pending'),
  })
  .strict()

// ============================================================================
// Employee Task Entry Schemas
// ============================================================================

export const employeeTaskEntrySchema = z
  .object({
    employee_id: requiredStringSchema,
    task_definition_id: requiredStringSchema,
    task_value: nonNegativeNumberSchema,
    branch_id: requiredStringSchema,
    timestamp: dateSchema,
  })
  .strict()

// ============================================================================
// Notification Schemas
// ============================================================================

export const notificationTypeSchema = z.enum(
  [
    'approval_required',
    'variance_alert',
    'low_stock',
    'task_assigned',
    'shift_variance',
  ],
  {
    errorMap: () => ({ message: 'Invalid notification type' }),
  }
)

export const notificationSchema = z
  .object({
    user_id: requiredStringSchema,
    notification_type: notificationTypeSchema,
    title: requiredStringSchema,
    message: requiredStringSchema,
    related_entity_type: optionalStringSchema,
    related_entity_id: optionalStringSchema,
  })
  .strict()

// ============================================================================
// System Settings Schemas
// ============================================================================

export const settingTypeSchema = z.enum(['string', 'number', 'boolean', 'json'], {
  errorMap: () => ({ message: 'Invalid setting type' }),
})

export const systemSettingSchema = z
  .object({
    setting_key: requiredStringSchema,
    setting_value: requiredStringSchema,
    setting_type: settingTypeSchema,
  })
  .strict()
  .refine(
    (data) => {
      if (data.setting_type === 'number') {
        return !isNaN(Number(data.setting_value))
      }
      if (data.setting_type === 'boolean') {
        return data.setting_value === 'true' || data.setting_value === 'false'
      }
      if (data.setting_type === 'json') {
        try {
          JSON.parse(data.setting_value)
          return true
        } catch {
          return false
        }
      }
      return true
    },
    {
      message: 'Setting value does not match setting type',
      path: ['setting_value'],
    }
  )

// ============================================================================
// Category Schemas
// ============================================================================

export const categorySchema = z
  .object({
    name: requiredStringSchema,
    parent_id: optionalStringSchema,
    active: booleanSchema.default(true),
  })
  .strict()

// ============================================================================
// Audit Log Schemas
// ============================================================================

export const auditActionSchema = z.enum(
  ['create', 'update', 'delete', 'approve', 'post'],
  {
    errorMap: () => ({ message: 'Invalid audit action' }),
  }
)

export const auditLogSchema = z
  .object({
    action: auditActionSchema,
    entity_type: requiredStringSchema,
    entity_id: requiredStringSchema,
    changes: z.record(z.any()),
    ip_address: z.string().ip().optional(),
  })
  .strict()

// ============================================================================
// Helper Functions for Validation
// ============================================================================

export function formatZodError(error: z.ZodError): Record<string, string> {
  const formatted: Record<string, string> = {}
  
  error.errors.forEach((err) => {
    const path = err.path.join('.')
    formatted[path] = err.message
  })
  
  return formatted
}

export function validateWithFriendlyErrors<T>(
  schema: z.ZodSchema<T>,
  data: unknown
): { success: true; data: T } | { success: false; errors: Record<string, string> } {
  const result = schema.safeParse(data)
  
  if (result.success) {
    return { success: true, data: result.data }
  }
  
  return {
    success: false,
    errors: formatZodError(result.error),
  }
}
