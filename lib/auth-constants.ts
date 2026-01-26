/**
 * Auth Constants
 * 
 * Central source of truth for Roles and Permissions.
 * Based on the Database Schema Audit.
 */

export const USER_ROLES = [
  'Admin',
  'Manager',
  'OperationsManager',
  'FinanceManager',
  'HRManager',
  'Cashier',
  'Staff'
] as const;

export type UserRole = (typeof USER_ROLES)[number];

/**
 * Validate if a string is a valid UserRole
 */
export function isValidRole(role: string): role is UserRole {
  return USER_ROLES.includes(role as UserRole);
}
