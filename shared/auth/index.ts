/**
 * Shared Auth Module
 * 
 * Single Source of Truth for roles, permissions, and auth types
 * Used by both Frontend (Next.js) and Worker (Cloudflare)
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
} from './roles'

// Permissions
export {
    PERMISSIONS,
    type Permission,
    ALL_PERMISSIONS,
    PERMISSION_GROUPS,
    isValidPermission,
} from './permissions'

// Role-Permission Mapping
export {
    ROLE_PERMISSIONS,
    getRolePermissions,
    hasPermission,
    hasAllPermissions,
    hasAnyPermission,
} from './role-permission-map'

// Types
export {
    type BranchAccess,
    type AuthUser,
    type AuthContextData,
    type AuthMeResponse,
    MULTI_BRANCH_ROLES,
    SINGLE_BRANCH_ROLES,
    isMultiBranchRole,
    isSingleBranchRole,
} from './types'
