/**
 * Shared Auth Module - Role Permission Mapping
 * Maps each role to its allowed permissions
 */

import type { UserRole } from './roles'
import { PERMISSIONS } from './permissions'

const P = PERMISSIONS

/**
 * Role to Permissions mapping
 * This is the single source of truth for what each role can do
 */
export const ROLE_PERMISSIONS: Record<UserRole, readonly string[]> = {
    /**
     * Admin - Full system access
     */
    Admin: [
        // Users - full CRUD
        P.USERS_READ, P.USERS_CREATE, P.USERS_UPDATE, P.USERS_DELETE,
        // Branches - full control
        P.BRANCHES_READ, P.BRANCHES_WRITE, P.BRANCHES_MANAGE,
        // Products - full CRUD
        P.PRODUCTS_READ, P.PRODUCTS_WRITE, P.PRODUCTS_DELETE,
        P.CATEGORIES_READ, P.CATEGORIES_WRITE,
        // Inventory - full control
        P.INVENTORY_READ, P.INVENTORY_WRITE, P.INVENTORY_ADJUST,
        // Sales - full control
        P.SALES_READ, P.SALES_CREATE, P.SALES_REFUND, P.SALES_DELETE,
        // Shifts - full control
        P.SHIFTS_READ, P.SHIFTS_WRITE, P.SHIFTS_CLOSE, P.SHIFTS_APPROVE,
        // Attendance - full control
        P.ATTENDANCE_READ, P.ATTENDANCE_WRITE, P.ATTENDANCE_ADJUST,
        // Tasks - full control
        P.TASKS_READ, P.TASKS_WRITE, P.TASKS_DELETE, P.TASKS_ASSIGN,
        // Documents - full control
        P.DOCUMENTS_READ, P.DOCUMENTS_WRITE, P.DOCUMENTS_APPROVE, P.DOCUMENTS_DELETE,
        // Reports - full access
        P.REPORTS_READ, P.REPORTS_EXPORT, P.REPORTS_FINANCIAL,
        // Payroll - full control
        P.PAYROLL_READ, P.PAYROLL_WRITE, P.PAYROLL_APPROVE,
        // Expenses - full control
        P.EXPENSES_READ, P.EXPENSES_WRITE, P.EXPENSES_APPROVE,
        // Audit & Settings
        P.AUDIT_READ,
        P.SETTINGS_READ, P.SETTINGS_WRITE,
        P.NOTIFICATIONS_READ, P.NOTIFICATIONS_MANAGE,
    ],

    /**
     * Manager - Full branch management
     */
    Manager: [
        P.USERS_READ, P.USERS_UPDATE,
        P.BRANCHES_READ, P.BRANCHES_WRITE,
        P.PRODUCTS_READ, P.PRODUCTS_WRITE,
        P.CATEGORIES_READ, P.CATEGORIES_WRITE,
        P.INVENTORY_READ, P.INVENTORY_WRITE, P.INVENTORY_ADJUST,
        P.SALES_READ, P.SALES_CREATE, P.SALES_REFUND,
        P.SHIFTS_READ, P.SHIFTS_WRITE, P.SHIFTS_CLOSE,
        P.ATTENDANCE_READ, P.ATTENDANCE_WRITE, P.ATTENDANCE_ADJUST,
        P.TASKS_READ, P.TASKS_WRITE, P.TASKS_ASSIGN,
        P.DOCUMENTS_READ, P.DOCUMENTS_WRITE, P.DOCUMENTS_APPROVE,
        P.REPORTS_READ, P.REPORTS_EXPORT,
        P.PAYROLL_READ,
        P.EXPENSES_READ, P.EXPENSES_WRITE,
        P.AUDIT_READ,
        P.SETTINGS_READ,
        P.NOTIFICATIONS_READ,
    ],

    /**
     * OperationsManager - مدير التشغيل
     * Branch operations, inventory, shifts
     */
    OperationsManager: [
        P.USERS_READ,
        P.BRANCHES_READ, P.BRANCHES_WRITE,
        P.PRODUCTS_READ, P.PRODUCTS_WRITE,
        P.CATEGORIES_READ,
        P.INVENTORY_READ, P.INVENTORY_WRITE, P.INVENTORY_ADJUST,
        P.SALES_READ,
        P.SHIFTS_READ, P.SHIFTS_WRITE, P.SHIFTS_CLOSE, P.SHIFTS_APPROVE,
        P.ATTENDANCE_READ, P.ATTENDANCE_WRITE,
        P.TASKS_READ, P.TASKS_WRITE, P.TASKS_ASSIGN,
        P.DOCUMENTS_READ, P.DOCUMENTS_WRITE,
        P.REPORTS_READ,
        P.NOTIFICATIONS_READ,
    ],

    /**
     * FinanceManager - مدير المالية
     * Financial reports, expenses, payroll approval
     */
    FinanceManager: [
        P.USERS_READ,
        P.BRANCHES_READ,
        P.PRODUCTS_READ,
        P.SALES_READ,
        P.SHIFTS_READ, P.SHIFTS_APPROVE,
        P.REPORTS_READ, P.REPORTS_EXPORT, P.REPORTS_FINANCIAL,
        P.PAYROLL_READ, P.PAYROLL_WRITE, P.PAYROLL_APPROVE,
        P.EXPENSES_READ, P.EXPENSES_WRITE, P.EXPENSES_APPROVE,
        P.AUDIT_READ,
        P.NOTIFICATIONS_READ,
    ],

    /**
     * HRManager - مدير الموارد البشرية
     * Employees, attendance, payroll
     */
    HRManager: [
        P.USERS_READ, P.USERS_CREATE, P.USERS_UPDATE,
        P.BRANCHES_READ,
        P.ATTENDANCE_READ, P.ATTENDANCE_WRITE, P.ATTENDANCE_ADJUST,
        P.TASKS_READ, P.TASKS_WRITE, P.TASKS_ASSIGN,
        P.PAYROLL_READ, P.PAYROLL_WRITE,
        P.REPORTS_READ,
        P.NOTIFICATIONS_READ, P.NOTIFICATIONS_MANAGE,
    ],

    /**
     * Cashier - POS and own cash shifts
     */
    Cashier: [
        P.PRODUCTS_READ,
        P.CATEGORIES_READ,
        P.INVENTORY_READ,
        P.SALES_READ, P.SALES_CREATE,
        P.SHIFTS_READ, P.SHIFTS_WRITE, P.SHIFTS_CLOSE,
        P.ATTENDANCE_READ,
        P.NOTIFICATIONS_READ,
    ],

    /**
     * Staff - Basic read access + tasks
     */
    Staff: [
        P.PRODUCTS_READ,
        P.CATEGORIES_READ,
        P.INVENTORY_READ,
        P.TASKS_READ, P.TASKS_WRITE,
        P.ATTENDANCE_READ,
        P.NOTIFICATIONS_READ,
    ],
} as const

/**
 * Get permissions for a specific role
 */
export function getRolePermissions(role: UserRole): readonly string[] {
    return ROLE_PERMISSIONS[role] || []
}

/**
 * Check if a role has a specific permission
 */
export function hasPermission(role: UserRole, permission: string): boolean {
    const permissions = ROLE_PERMISSIONS[role]
    if (!permissions) return false
    return permissions.includes(permission)
}

/**
 * Check if a role has all of the specified permissions
 */
export function hasAllPermissions(role: UserRole, requiredPermissions: string[]): boolean {
    return requiredPermissions.every(p => hasPermission(role, p))
}

/**
 * Check if a role has any of the specified permissions
 */
export function hasAnyPermission(role: UserRole, requiredPermissions: string[]): boolean {
    return requiredPermissions.some(p => hasPermission(role, p))
}
