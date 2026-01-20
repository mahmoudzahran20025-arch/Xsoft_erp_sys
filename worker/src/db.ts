import { drizzle } from 'drizzle-orm/d1'
import type { DrizzleD1Database } from 'drizzle-orm/d1'
import * as schema from './db/schema'

/**
 * Type for the database instance
 */
export type DbInstance = DrizzleD1Database<typeof schema>

/**
 * Create database instance using Cloudflare D1
 */
export function createDatabase(): DbInstance {
  // Get D1 binding from Cloudflare environment
  const d1Binding = (globalThis as any).DB
  
  if (!d1Binding) {
    console.error('❌ D1 database binding not found')
    console.error('Make sure D1 database is properly configured in Cloudflare Pages/Workers')
    throw new Error('D1 database binding not found. Please check your Cloudflare configuration.')
  }

  console.log('☁️ Using Cloudflare D1 database')
  return drizzle(d1Binding, { schema })
}

/**
 * Singleton database instance
 */
let dbInstance: DbInstance | null = null

/**
 * Get database instance (lazy initialization)
 */
export function getDbInstance(): DbInstance {
  if (!dbInstance) {
    dbInstance = createDatabase()
  }
  return dbInstance
}

/**
 * Export getDatabase as alias for getDbInstance for backward compatibility
 */
export const getDatabase = getDbInstance

/**
 * Export schema for use in other modules
 */
export { schema }

/**
 * Default export for convenience
 */
export const db = new Proxy({} as DbInstance, {
  get(_target, prop) {
    const instance = getDbInstance()
    return (instance as any)[prop]
  },
})
