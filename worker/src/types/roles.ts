/**
 * Role-Based Access Control (RBAC) System
 * 
 * Defines user roles, permissions, and provides utilities for checking access.
 * Requirements: 21.1, 21.2
 */

/**
 * User Roles
 * Requirement 21.1: Define user roles
 */
export enum UserRole {
  ADMIN = 'admin',
  FINANCE = 'finance',
  BRANCH_MANAGER = 'branch_manager',
  HR = 'hr',
  VIEWER = 'viewer'
}

/**
 * Permission Mapping
 * Maps roles to their allowed permissions.
 * Requirement 21.2: Create permission mapping for each role
 */
export const rolePermissions: Record<UserRole, string[]> = {
  [UserRole.ADMIN]: ['*', 'audit:read'], // Admin has all permissions
  [UserRole.FINANCE]: [
    'reports:read',
    'sales:read',
    'expenses:read',
    'expenses:write',
    'payroll:read',
    'payroll:write',
    'shifts:approve'
  ],
  [UserRole.BRANCH_MANAGER]: [
    'branches:read',
    'branches:write',
    'products:read',
    'products:write',
    'categories:read',
    'categories:write',
    'inventory:read',
    'inventory:write',
    'sales:read',
    'sales:write',
    'shifts:read',
    'shifts:write',
    'expenses:read',
    'expenses:write',
    'attendance:read',
    'attendance:write'
  ],
  [UserRole.HR]: [
    'employees:read',
    'employees:write',
    'attendance:read',
    'attendance:write',
    'payroll:read',
    'payroll:write'
  ],
  [UserRole.VIEWER]: [
    'branches:read',
    'products:read',
    'categories:read',
    'inventory:read',
    'sales:read',
    'reports:read'
  ]
};

/**
 * Check if a role has a specific permission
 * Requirement 21.2: Implement permission checking utility
 */
export function hasPermission(role: UserRole, requiredPermission: string): boolean {
  const permissions = rolePermissions[role];
  if (!permissions) {
    return false;
  }

  // Admin has all permissions
  if (permissions.includes('*')) {
    return true;
  }

  // Check for exact permission
  if (permissions.includes(requiredPermission)) {
    return true;
  }

  // Check for wildcard permissions (e.g., 'sales:read' is granted by 'sales:*')
  const wildcardPermission = `${requiredPermission.split(':')[0]}:*`;
  if (permissions.includes(wildcardPermission)) {
    return true;
  }

  return false;
}
