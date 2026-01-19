/**
 * Application Configuration
 * Toggle between development and production modes
 */

/**
 * Development mode - disables authentication for faster development
 * Set to false when deploying to production
 */
export const DEV_MODE = process.env.NODE_ENV === 'development'

/**
 * Skip authentication in development mode
 * This allows you to access all pages without signing in
 */
export const SKIP_AUTH_IN_DEV = true // غير هذا إلى false لتفعيل الحماية في التطوير

/**
 * Mock user for development
 * Used when SKIP_AUTH_IN_DEV is true
 */
export const DEV_MOCK_USER = {
  id: 'dev-user-1',
  clerk_id: 'dev-clerk-1',
  email: 'admin@dev.local',
  full_name: 'مستخدم تطوير / Dev Admin',
  role: 'Admin' as const, // غير هذا لاختبار أدوار مختلفة: 'Admin' | 'Manager' | 'Cashier' | 'Staff'
  branch_id: null,
  active: true,
  created_at: new Date(),
  updated_at: new Date(),
}

/**
 * Check if we should skip authentication
 */
export function shouldSkipAuth(): boolean {
  return DEV_MODE && SKIP_AUTH_IN_DEV
}
