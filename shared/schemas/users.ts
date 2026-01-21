import { z } from 'zod';

// Roles as defined in the system
export const UserRoleSchema = z.enum([
    'Admin',
    'Manager',
    'OperationsManager',
    'FinanceManager',
    'HRManager',
    'Cashier',
    'Staff'
]);
export type UserRole = z.infer<typeof UserRoleSchema>;

// Create User Schema for API Input
export const CreateUserSchema = z.object({
    email: z.string().email('Invalid email address'),
    full_name: z.string().min(2, 'Name must be at least 2 characters'),
    role: UserRoleSchema,
    branch_id: z.string().optional().nullable(),
    hourly_rate: z.coerce.number().min(0).optional().default(0),
    active: z.boolean().optional().default(true),
    // clerk_id is handled by backend or separate flow usually
    clerk_id: z.string().optional(),
});

export type CreateUserInput = z.infer<typeof CreateUserSchema>;

// Update User Schema
export const UpdateUserSchema = CreateUserSchema.partial().extend({
    // Any specific fields that can/cannot be updated?
    // Usually same as create but optional
});

export type UpdateUserInput = z.infer<typeof UpdateUserSchema>;
