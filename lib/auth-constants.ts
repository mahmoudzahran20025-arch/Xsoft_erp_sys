/**
 * Authentication Constants
 * 
 * Shared constants for authentication and authorization
 * This file contains no server-only imports and can be used in both client and server code
 */

/**
 * User roles in the system
 * Requirements: 1.3
 */
export type UserRole = 'Admin' | 'Manager' | 'Cashier' | 'Staff'

/**
 * Permission definitions for each role
 * Requirements: 1.7, 1.8, 1.9, 1.10
 */
export const ROLE_PERMISSIONS = {
  Admin: [
    // Full system access
    'users:read',
    'users:write',
    'users:delete',
    'branches:read',
    'branches:write',
    'branches:delete',
    'products:read',
    'products:write',
    'products:delete',
    'inventory:read',
    'inventory:write',
    'inventory:adjust',
    'documents:read',
    'documents:write',
    'documents:approve',
    'documents:delete',
    'sales:read',
    'sales:write',
    'sales:delete',
    'shifts:read',
    'shifts:write',
    'shifts:close',
    'attendance:read',
    'attendance:write',
    'attendance:adjust',
    'tasks:read',
    'tasks:write',
    'tasks:delete',
    'reports:read',
    'reports:export',
    'settings:read',
    'settings:write',
    'audit:read',
  ],
  Manager: [
    // Approval workflows and reports
    'branches:read',
    'products:read',
    'products:write',
    'inventory:read',
    'inventory:write',
    'documents:read',
    'documents:write',
    'documents:approve',
    'sales:read',
    'shifts:read',
    'shifts:close',
    'attendance:read',
    'attendance:write',
    'attendance:adjust',
    'tasks:read',
    'tasks:write',
    'reports:read',
    'reports:export',
    'audit:read',
  ],
  Cashier: [
    // POS and own cash shifts only
    'products:read',
    'inventory:read',
    'sales:read',
    'sales:write',
    'shifts:read',
    'shifts:write',
    'shifts:close',
    'attendance:read',
  ],
  Staff: [
    // Task management and attendance only
    'tasks:read',
    'tasks:write',
    'attendance:read',
  ],
} as const

/**
 * Validate role value
 * Requirements: 1.3
 */
export function isValidRole(role: string): role is UserRole {
  return ['Admin', 'Manager', 'Cashier', 'Staff'].includes(role)
}

/**
 * Get permissions for a specific role
 * Requirements: 1.7, 1.8, 1.9, 1.10
 */
export function getRolePermissions(role: UserRole): readonly string[] {
  return ROLE_PERMISSIONS[role]
}
