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
/**
 * Skip authentication in development mode
 * This allows you to access all pages without signing in
 */
export const SKIP_AUTH_IN_DEV = process.env.NEXT_PUBLIC_SKIP_AUTH_IN_DEV === 'true'

/**
 * Mock user for development
 * Used when SKIP_AUTH_IN_DEV is true
 */
export const DEV_MOCK_USER = {
  id: 'user_mahmoud_admin',
  clerk_id: 'user_38QlYvvwMP48LQmGDN8gecMKmTa',
  email: 'mahmoud.zahran20025@gmail.com',
  full_name: 'محمود / Admin',
  role: 'Admin' as const,
  branch_id: 'branch_main_warehouse',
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
