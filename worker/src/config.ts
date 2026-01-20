/**
 * Application configuration
 */

/**
 * Check if authentication should be skipped (development mode)
 */
export function shouldSkipAuth(): boolean {
  return process.env.NODE_ENV === 'development' && 
         process.env.SKIP_AUTH === 'true'
}

/**
 * Get allowed origins for CORS
 */
export function getAllowedOrigins(): string[] {
  const origins = process.env.ALLOWED_ORIGINS || 
                 'http://localhost:3000,https://localhost:3000'
  
  return origins.split(',').map(origin => origin.trim())
}

/**
 * Check if a request origin is allowed
 */
export function isAllowedOrigin(origin: string | null): boolean {
  if (!origin) return false
  
  const allowedOrigins = getAllowedOrigins()
  return allowedOrigins.includes(origin)
}

/**
 * Database configuration
 */
export const DB_CONFIG = {
  // Connection timeout in milliseconds
  timeout: 10000,
  
  // Maximum number of connections
  maxConnections: 10,
  
  // Query timeout in milliseconds
  queryTimeout: 30000,
}

/**
 * Application settings
 */
export const APP_CONFIG = {
  // Session timeout in minutes
  sessionTimeout: 60,
  
  // Maximum file upload size in bytes
  maxFileSize: 5 * 1024 * 1024, // 5MB
  
  // Pagination defaults
  defaultPageSize: 20,
  maxPageSize: 100,
  
  // Rate limiting
  rateLimitWindow: 15 * 60 * 1000, // 15 minutes
  rateLimitMax: 100, // requests per window
}
