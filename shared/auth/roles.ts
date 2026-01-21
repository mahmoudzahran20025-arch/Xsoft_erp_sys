/**
 * Shared Auth Module - Roles
 * Single Source of Truth for user role definitions
 * 
 * Used by both Frontend (Next.js) and Worker (Cloudflare)
 */

/**
 * User roles in the system
 * 
 * Role Hierarchy (higher number = higher privilege):
 * - Staff: 1 (Basic read-only access)
 * - Cashier: 2 (POS and own cash shifts)
 * - HRManager: 3 (HR and payroll)
 * - FinanceManager: 3 (Financial reports and expenses)
 * - OperationsManager: 3 (Branch operations)
 * - Manager: 4 (Full branch management)
 * - Admin: 5 (Full system access)
 */
export type UserRole =
    | 'Admin'
    | 'Manager'
    | 'OperationsManager'
    | 'FinanceManager'
    | 'HRManager'
    | 'Cashier'
    | 'Staff'

/**
 * Role display names (Arabic)
 */
export const ROLE_DISPLAY_NAMES: Record<UserRole, string> = {
    Admin: 'مدير النظام',
    Manager: 'مدير',
    OperationsManager: 'مدير التشغيل',
    FinanceManager: 'مدير المالية',
    HRManager: 'مدير الموارد البشرية',
    Cashier: 'كاشير',
    Staff: 'موظف',
}

/**
 * Role hierarchy levels
 * Higher number = higher privilege
 */
export const ROLE_HIERARCHY: Record<UserRole, number> = {
    Staff: 1,
    Cashier: 2,
    HRManager: 3,
    FinanceManager: 3,
    OperationsManager: 3,
    Manager: 4,
    Admin: 5,
}

/**
 * All valid role values
 */
export const ALL_ROLES: readonly UserRole[] = [
    'Admin',
    'Manager',
    'OperationsManager',
    'FinanceManager',
    'HRManager',
    'Cashier',
    'Staff',
] as const

/**
 * Validate if a string is a valid role
 */
export function isValidRole(role: string): role is UserRole {
    return ALL_ROLES.includes(role as UserRole)
}

/**
 * Get role hierarchy level
 */
export function getRoleHierarchy(role: UserRole): number {
    return ROLE_HIERARCHY[role]
}

/**
 * Check if one role can manage another role
 * A role can manage roles with lower hierarchy level
 */
export function canManageRole(managerRole: UserRole, targetRole: UserRole): boolean {
    return ROLE_HIERARCHY[managerRole] > ROLE_HIERARCHY[targetRole]
}

/**
 * Get role display name in Arabic
 */
export function getRoleDisplayName(role: UserRole): string {
    return ROLE_DISPLAY_NAMES[role]
}
