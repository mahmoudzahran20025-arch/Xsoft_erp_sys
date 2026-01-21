/**
 * Shared API Types
 * 
 * Type definitions shared between frontend and backend.
 * These types define the contract for all API responses.
 * 
 * @see PROJECT_MASTER_PLAN.md - API Design Standards
 */

/**
 * Standard API error structure
 */
export interface ApiError {
    /** Error code for programmatic handling */
    code: string;
    /** Human-readable error message */
    message: string;
    /** Optional field-level errors for validation */
    details?: Record<string, string[]>;
}

/**
 * Pagination metadata
 */
export interface PaginationMeta {
    /** Current page number (1-indexed) */
    page: number;
    /** Items per page */
    limit: number;
    /** Total number of items */
    total: number;
    /** Total number of pages */
    pages: number;
}

/**
 * Standard API response wrapper
 * 
 * All API endpoints should return this format.
 * 
 * @example
 * // Success response
 * {
 *   success: true,
 *   data: { id: '123', name: 'Test' }
 * }
 * 
 * // Error response
 * {
 *   success: false,
 *   error: { code: 'VALIDATION_ERROR', message: 'Email is required' }
 * }
 * 
 * // Paginated response
 * {
 *   success: true,
 *   data: [...],
 *   meta: { page: 1, limit: 20, total: 100, pages: 5 }
 * }
 */
export interface ApiResponse<T = unknown> {
    /** Whether the request was successful */
    success: boolean;
    /** Response data (present on success) */
    data?: T;
    /** Error information (present on failure) */
    error?: ApiError;
    /** Pagination metadata (present for list endpoints) */
    meta?: PaginationMeta;
}

/**
 * Paginated list response
 */
export interface PaginatedResponse<T> extends ApiResponse<T[]> {
    meta: PaginationMeta;
}

/**
 * Common error codes used across the API
 */
export const ERROR_CODES = {
    // Authentication errors (401)
    UNAUTHORIZED: 'UNAUTHORIZED',
    TOKEN_EXPIRED: 'TOKEN_EXPIRED',
    INVALID_TOKEN: 'INVALID_TOKEN',

    // Authorization errors (403)
    FORBIDDEN: 'FORBIDDEN',
    INSUFFICIENT_PERMISSIONS: 'INSUFFICIENT_PERMISSIONS',
    BRANCH_ACCESS_DENIED: 'BRANCH_ACCESS_DENIED',

    // Validation errors (400)
    VALIDATION_ERROR: 'VALIDATION_ERROR',
    INVALID_INPUT: 'INVALID_INPUT',
    MISSING_REQUIRED_FIELD: 'MISSING_REQUIRED_FIELD',

    // Resource errors (404)
    NOT_FOUND: 'NOT_FOUND',
    USER_NOT_FOUND: 'USER_NOT_FOUND',
    BRANCH_NOT_FOUND: 'BRANCH_NOT_FOUND',
    TASK_NOT_FOUND: 'TASK_NOT_FOUND',
    SHIFT_NOT_FOUND: 'SHIFT_NOT_FOUND',

    // Conflict errors (409)
    CONFLICT: 'CONFLICT',
    DUPLICATE_ENTRY: 'DUPLICATE_ENTRY',
    RESOURCE_IN_USE: 'RESOURCE_IN_USE',

    // Business logic errors (422)
    BUSINESS_ERROR: 'BUSINESS_ERROR',
    SHIFT_ALREADY_OPEN: 'SHIFT_ALREADY_OPEN',
    SHIFT_ALREADY_CLOSED: 'SHIFT_ALREADY_CLOSED',
    ALREADY_CHECKED_IN: 'ALREADY_CHECKED_IN',

    // Server errors (500)
    INTERNAL_ERROR: 'INTERNAL_ERROR',
    DATABASE_ERROR: 'DATABASE_ERROR',
} as const;

export type ErrorCode = (typeof ERROR_CODES)[keyof typeof ERROR_CODES];

/**
 * Common status types used across modules
 */
export type BranchStatus = 'active' | 'inactive';
export type ShiftStatus = 'open' | 'closed' | 'locked';
export type TaskStatus = 'pending' | 'in_progress' | 'completed' | 'cancelled';
export type TaskPriority = 'low' | 'medium' | 'high' | 'urgent';
export type AttendanceStatus = 'present' | 'absent' | 'late' | 'half_day';
export type UserRole = 'Admin' | 'Manager' | 'Employee';
export type BranchAccess = 'all' | 'assigned' | 'none';

/**
 * Base entity interface for all database models
 * All timestamps are ISO 8601 strings
 */
export interface BaseEntity {
    id: string;
    created_at: string;
    updated_at: string;
}

/**
 * User entity
 */
export interface User extends BaseEntity {
    clerk_id: string;
    email: string;
    full_name: string;
    role: UserRole;
    branch_id: string | null;
    branch_access: BranchAccess;
    is_active: boolean;
}

/**
 * Branch entity
 */
export interface Branch extends BaseEntity {
    code: string;
    name: string;
    status: BranchStatus;
    address?: string;
    manager_id?: string;
}

/**
 * Task entity
 */
export interface Task extends BaseEntity {
    title: string;
    description?: string;
    assigned_to: string;
    created_by: string;
    branch_id: string;
    status: TaskStatus;
    priority: TaskPriority;
    due_date: string;
    completed_at?: string | null;
}

/**
 * Shift entity
 */
export interface Shift extends BaseEntity {
    branch_id: string;
    user_id: string;
    open_time: string;
    close_time?: string | null;
    status: ShiftStatus;
    opening_balance: number;
    closing_balance?: number | null;
    notes?: string;
}

/**
 * Attendance entity
 */
export interface Attendance extends BaseEntity {
    user_id: string;
    branch_id: string;
    attendance_date: string;
    check_in_time: string;
    check_out_time?: string | null;
    work_hours?: number | null;
    status: AttendanceStatus;
    notes?: string;
    created_by: string;
}
