import { drizzle as drizzleD1 } from 'drizzle-orm/d1'
import { drizzle as drizzleSqlite } from 'drizzle-orm/better-sqlite3'
import type { DrizzleD1Database } from 'drizzle-orm/d1'
import type { BetterSQLite3Database } from 'drizzle-orm/better-sqlite3'
import Database from 'better-sqlite3'
import * as schema from '@/db/schema'
import path from 'path'

/**
 * Type for the database instance
 */
export type DbInstance = DrizzleD1Database<typeof schema> | BetterSQLite3Database<typeof schema>

/**
 * Check if we're running in Cloudflare Workers/Pages environment
 */
function isCloudflareEnvironment(): boolean {
  return typeof process !== 'undefined' && 
         process.env.CF_PAGES === '1' ||
         typeof globalThis !== 'undefined' && 
         'caches' in globalThis
}

/**
 * Create local SQLite database for development
 */
function createLocalDatabase(): BetterSQLite3Database<typeof schema> {
  const dbPath = path.join(process.cwd(), 'local.db')
  const sqlite = new Database(dbPath)
  
  // Enable foreign keys
  sqlite.pragma('foreign_keys = ON')
  
  return drizzleSqlite(sqlite, { schema })
}

/**
 * Create database instance
 * In production (Cloudflare Pages), this will use the D1 binding
 * In development, this will use local SQLite
 */
function createDatabase(): DbInstance {
  if (typeof window !== 'undefined') {
    throw new Error('Database cannot be accessed from the browser')
  }

  // In Cloudflare Workers/Pages, use the binding
  if (isCloudflareEnvironment()) {
    // The binding will be injected by Cloudflare
    // This is handled in next.config.js or wrangler.toml
    const d1Binding = (globalThis as any).DB
    if (d1Binding) {
      return drizzleD1(d1Binding, { schema })
    }
  }

  // In development, use local SQLite
  console.log('🔧 Using local SQLite database for development')
  return createLocalDatabase()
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
 * Default export for convenience
 */
export const db = new Proxy({} as DbInstance, {
  get(_target, prop) {
    const instance = getDbInstance()
    return (instance as any)[prop]
  },
})

/**
 * Legacy function for compatibility with Cloudflare Workers
 */
export function getDb(d1: any) {
  return drizzleD1(d1, { schema })
}
