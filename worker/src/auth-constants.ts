/**
 * Authentication Constants - Worker API
 * 
 * Exports role, permission, and auth utilities for the Worker.
 */

// Roles
export {
  type UserRole,
  ALL_ROLES,
  ROLE_HIERARCHY,
  ROLE_DISPLAY_NAMES,
  isValidRole,
  getRoleHierarchy,
  canManageRole,
  getRoleDisplayName,
} from './types/roles'

// Permissions
export {
  PERMISSIONS,
  type Permission,
  ALL_PERMISSIONS,
} from './types/permissions'

// Role-Permission Mapping
export {
  ROLE_PERMISSIONS,
  getRolePermissions,
  hasPermission,
  hasAllPermissions,
  hasAnyPermission,
} from './types/role-permission-map'
