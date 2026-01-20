/**
 * User roles and permissions configuration
 */

export type UserRole = 'Admin' | 'Manager' | 'Cashier' | 'Staff'

/**
 * Role-based permissions matrix
 * Each role has a set of permissions that define what actions they can perform
 */
export const ROLE_PERMISSIONS = {
  Admin: [
    // Full system access
    'users.create', 'users.read', 'users.update', 'users.delete',
    'branches.create', 'branches.read', 'branches.update', 'branches.delete',
    'products.create', 'products.read', 'products.update', 'products.delete',
    'inventory.create', 'inventory.read', 'inventory.update', 'inventory.delete',
    'sales.create', 'sales.read', 'sales.update', 'sales.delete',
    'reports.read', 'reports.export',
    'settings.manage',
    'audit.read',
    'attendance.manage',
    'shifts.manage',
  ] as const,
  Manager: [
    // Branch management with some limitations
    'users.read', 'users.update',
    'branches.read', 'branches.update',
    'products.create', 'products.read', 'products.update',
    'inventory.create', 'inventory.read', 'inventory.update',
    'sales.create', 'sales.read',
    'reports.read',
    'attendance.manage',
    'shifts.manage',
  ] as const,
  Cashier: [
    // Point of sale and basic operations
    'products.read',
    'inventory.read',
    'sales.create', 'sales.read',
    'attendance.create', 'attendance.read',
  ] as const,
  Staff: [
    // Basic read-only access
    'products.read',
    'inventory.read',
    'attendance.create', 'attendance.read',
  ] as const,
} as const

/**
 * Check if a role is valid
 */
export function isValidRole(role: string): role is UserRole {
  return Object.keys(ROLE_PERMISSIONS).includes(role)
}

/**
 * Get permissions for a specific role
 */
export function getRolePermissions(role: UserRole): readonly string[] {
  return ROLE_PERMISSIONS[role]
}

/**
 * Check if a user has a specific permission based on their role
 */
export function hasPermission(userRole: UserRole, permission: string): boolean {
  const permissions = ROLE_PERMISSIONS[userRole]
  return permissions.includes(permission as any)
}

/**
 * Get role hierarchy level (higher number = higher privilege)
 */
export function getRoleHierarchy(role: UserRole): number {
  const hierarchy = {
    Staff: 1,
    Cashier: 2,
    Manager: 3,
    Admin: 4,
  }
  return hierarchy[role]
}

/**
 * Check if one role can manage another role
 */
export function canManageRole(managerRole: UserRole, targetRole: UserRole): boolean {
  return getRoleHierarchy(managerRole) > getRoleHierarchy(targetRole)
}
