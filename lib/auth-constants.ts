/**
 * Authentication Constants
 * 
 * Re-exports from shared auth module for backward compatibility.
 * DEPRECATED: Import directly from '@/shared/auth' instead.
 */

// Re-export everything from shared auth module
export {
  type UserRole,
  ALL_ROLES,
  ROLE_HIERARCHY,
  ROLE_DISPLAY_NAMES,
  isValidRole,
  getRoleHierarchy,
  canManageRole,
  getRoleDisplayName,
  PERMISSIONS,
  type Permission,
  ALL_PERMISSIONS,
  PERMISSION_GROUPS,
  isValidPermission,
  ROLE_PERMISSIONS,
  getRolePermissions,
  hasPermission,
  hasAllPermissions,
  hasAnyPermission,
  type BranchAccess,
  type AuthUser,
  type AuthContextData,
  type AuthMeResponse,
  MULTI_BRANCH_ROLES,
  SINGLE_BRANCH_ROLES,
  isMultiBranchRole,
  isSingleBranchRole,
} from '@/shared/auth'
