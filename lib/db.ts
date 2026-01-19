import { drizzle } from 'drizzle-orm/d1'
import type { DrizzleD1Database } from 'drizzle-orm/d1'
import * as schema from '@/db/schema'

/**
 * Type for the database instance
 */
export type Database = DrizzleD1Database<typeof schema>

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
 * Create D1 HTTP client for development
 */
function createD1HttpClient() {
  const accountId = process.env.CLOUDFLARE_ACCOUNT_ID
  const databaseId = process.env.CLOUDFLARE_D1_DATABASE_ID
  const apiToken = process.env.CLOUDFLARE_API_TOKEN

  if (!accountId || !databaseId || !apiToken) {
    throw new Error(
      'Missing Cloudflare credentials in .env.local:\n' +
      '- CLOUDFLARE_ACCOUNT_ID\n' +
      '- CLOUDFLARE_D1_DATABASE_ID\n' +
      '- CLOUDFLARE_API_TOKEN'
    )
  }

  const url = `https://api.cloudflare.com/client/v4/accounts/${accountId}/d1/database/${databaseId}/query`

  const client: any = {
    prepare: (sql: string) => {
      const statement = {
        sql,
        params: [] as any[],
      }

      return {
        bind: (...params: any[]) => {
          statement.params = params
          return {
            all: () => executeQuery([statement]),
            run: () => executeQuery([statement]),
            first: async () => {
              const result = await executeQuery([statement])
              return result.results?.[0] || null
            },
            raw: async () => {
              const result = await executeQuery([statement])
              return result.results || []
            },
          }
        },
        all: () => executeQuery([statement]),
        run: () => executeQuery([statement]),
        first: async () => {
          const result = await executeQuery([statement])
          return result.results?.[0] || null
        },
        raw: async () => {
          const result = await executeQuery([statement])
          return result.results || []
        },
      }
    },
    batch: async (statements: any[]) => {
      const sqls = statements.map((stmt: any) => ({
        sql: stmt.sql,
        params: stmt.params || [],
      }))
      return executeQuery(sqls)
    },
    exec: (sql: string) => executeQuery([{ sql, params: [] }]),
  }
  
  return client

  async function executeQuery(statements: Array<{ sql: string; params: any[] }>) {
    try {
      const response = await fetch(url, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${apiToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(statements.length === 1 ? statements[0] : statements),
      })

      if (!response.ok) {
        const errorText = await response.text()
        console.error('D1 API Error:', errorText)
        throw new Error(`D1 API failed: ${response.status} ${response.statusText}`)
      }

      const data = await response.json()

      if (!data.success) {
        console.error('D1 Query Error:', data.errors)
        throw new Error(`D1 Query failed: ${JSON.stringify(data.errors)}`)
      }

      const results = Array.isArray(data.result) ? data.result : [data.result]
      const firstResult = results[0]

      return {
        results: firstResult.results || [],
        success: firstResult.success !== false,
        meta: firstResult.meta || {},
      }
    } catch (error: any) {
      console.error('D1 Query execution failed:', error.message)
      throw error
    }
  }
}

/**
 * Create database instance
 * In production (Cloudflare Pages), this will use the D1 binding
 * In development, this will use HTTP API
 */
function createDatabase(): Database {
  if (typeof window !== 'undefined') {
    throw new Error('Database cannot be accessed from the browser')
  }

  // In Cloudflare Workers/Pages, use the binding
  if (isCloudflareEnvironment()) {
    // The binding will be injected by Cloudflare
    // This is handled in next.config.js or wrangler.toml
    const d1Binding = (globalThis as any).DB
    if (d1Binding) {
      return drizzle(d1Binding, { schema })
    }
  }

  // In development, use HTTP API
  const client = createD1HttpClient()
  return drizzle(client as any, { schema })
}

/**
 * Singleton database instance
 */
let dbInstance: Database | null = null

/**
 * Get database instance (lazy initialization)
 */
export function getDbInstance(): Database {
  if (!dbInstance) {
    dbInstance = createDatabase()
  }
  return dbInstance
}

/**
 * Default export for convenience
 */
export const db = new Proxy({} as Database, {
  get(_target, prop) {
    const instance = getDbInstance()
    return (instance as any)[prop]
  },
})

/**
 * Legacy function for compatibility with Cloudflare Workers
 */
export function getDb(d1: any) {
  return drizzle(d1, { schema })
}
