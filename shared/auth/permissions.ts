/**
 * Shared Auth Module - Permissions
 * Complete permission definitions for the system
 * 
 * Permission format: resource.action
 * Examples: users.read, inventory.write, reports.export
 */

/**
 * Permission constants
 * Use these instead of raw strings to prevent typos
 */
export const PERMISSIONS = {
    // Users
    USERS_READ: 'users.read',
    USERS_CREATE: 'users.create',
    USERS_UPDATE: 'users.update',
    USERS_DELETE: 'users.delete',

    // Branches
    BRANCHES_READ: 'branches.read',
    BRANCHES_WRITE: 'branches.write',
    BRANCHES_MANAGE: 'branches.manage',

    // Products
    PRODUCTS_READ: 'products.read',
    PRODUCTS_WRITE: 'products.write',
    PRODUCTS_DELETE: 'products.delete',

    // Categories
    CATEGORIES_READ: 'categories.read',
    CATEGORIES_WRITE: 'categories.write',

    // Inventory
    INVENTORY_READ: 'inventory.read',
    INVENTORY_WRITE: 'inventory.write',
    INVENTORY_ADJUST: 'inventory.adjust',

    // Sales
    SALES_READ: 'sales.read',
    SALES_CREATE: 'sales.create',
    SALES_REFUND: 'sales.refund',
    SALES_DELETE: 'sales.delete',

    // Shifts
    SHIFTS_READ: 'shifts.read',
    SHIFTS_WRITE: 'shifts.write',
    SHIFTS_CLOSE: 'shifts.close',
    SHIFTS_APPROVE: 'shifts.approve',

    // Attendance
    ATTENDANCE_READ: 'attendance.read',
    ATTENDANCE_WRITE: 'attendance.write',
    ATTENDANCE_ADJUST: 'attendance.adjust',

    // Tasks
    TASKS_READ: 'tasks.read',
    TASKS_WRITE: 'tasks.write',
    TASKS_DELETE: 'tasks.delete',
    TASKS_ASSIGN: 'tasks.assign',

    // Documents
    DOCUMENTS_READ: 'documents.read',
    DOCUMENTS_WRITE: 'documents.write',
    DOCUMENTS_APPROVE: 'documents.approve',
    DOCUMENTS_DELETE: 'documents.delete',

    // Reports
    REPORTS_READ: 'reports.read',
    REPORTS_EXPORT: 'reports.export',
    REPORTS_FINANCIAL: 'reports.financial',

    // Payroll
    PAYROLL_READ: 'payroll.read',
    PAYROLL_WRITE: 'payroll.write',
    PAYROLL_APPROVE: 'payroll.approve',

    // Expenses
    EXPENSES_READ: 'expenses.read',
    EXPENSES_WRITE: 'expenses.write',
    EXPENSES_APPROVE: 'expenses.approve',

    // Audit
    AUDIT_READ: 'audit.read',

    // Settings
    SETTINGS_READ: 'settings.read',
    SETTINGS_WRITE: 'settings.write',

    // Notifications
    NOTIFICATIONS_READ: 'notifications.read',
    NOTIFICATIONS_MANAGE: 'notifications.manage',
} as const

/**
 * Permission type (union of all permission values)
 */
export type Permission = typeof PERMISSIONS[keyof typeof PERMISSIONS]

/**
 * All permission values as array
 */
export const ALL_PERMISSIONS = Object.values(PERMISSIONS) as Permission[]

/**
 * Check if a string is a valid permission
 */
export function isValidPermission(permission: string): permission is Permission {
    return ALL_PERMISSIONS.includes(permission as Permission)
}

/**
 * Permission groups for UI display
 */
export const PERMISSION_GROUPS = {
    users: ['users.read', 'users.create', 'users.update', 'users.delete'],
    branches: ['branches.read', 'branches.write', 'branches.manage'],
    products: ['products.read', 'products.write', 'products.delete'],
    inventory: ['inventory.read', 'inventory.write', 'inventory.adjust'],
    sales: ['sales.read', 'sales.create', 'sales.refund', 'sales.delete'],
    shifts: ['shifts.read', 'shifts.write', 'shifts.close', 'shifts.approve'],
    attendance: ['attendance.read', 'attendance.write', 'attendance.adjust'],
    tasks: ['tasks.read', 'tasks.write', 'tasks.delete', 'tasks.assign'],
    documents: ['documents.read', 'documents.write', 'documents.approve', 'documents.delete'],
    reports: ['reports.read', 'reports.export', 'reports.financial'],
    payroll: ['payroll.read', 'payroll.write', 'payroll.approve'],
    expenses: ['expenses.read', 'expenses.write', 'expenses.approve'],
    settings: ['settings.read', 'settings.write'],
} as const
