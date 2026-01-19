import { z } from 'zod'

/**
 * Validation schemas for authentication and authorization
 * Requirements: 1.3
 */

/**
 * Valid user roles
 */
export const userRoleSchema = z.enum(['Admin', 'Manager', 'Cashier', 'Staff'])

/**
 * User creation schema
 */
export const createUserSchema = z.object({
  clerk_id: z.string().min(1, 'Clerk ID is required'),
  email: z.string().email('Invalid email address'),
  full_name: z.string().min(1, 'Full name is required'),
  role: userRoleSchema,
  branch_id: z.string().uuid().optional(),
  active: z.boolean().default(true),
})

/**
 * User update schema
 */
export const updateUserSchema = z.object({
  email: z.string().email('Invalid email address').optional(),
  full_name: z.string().min(1, 'Full name is required').optional(),
  role: userRoleSchema.optional(),
  branch_id: z.string().uuid().optional().nullable(),
  active: z.boolean().optional(),
})

/**
 * Validate role value
 * Requirements: 1.3
 */
export function validateRole(role: unknown): role is 'Admin' | 'Manager' | 'Cashier' | 'Staff' {
  return userRoleSchema.safeParse(role).success
}
