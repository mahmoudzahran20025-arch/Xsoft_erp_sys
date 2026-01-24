/**
 * SQL Executor - Core Database Access Layer
 * 
 * SQL-FIRST ARCHITECTURE:
 * - Direct SQL queries only
 * - No ORM abstractions
 * - Prepared statements for security
 * - Transaction support for batch operations
 * 
 * This is the ONLY file that touches D1 directly.
 */

import type { D1Database, D1Result } from '@cloudflare/workers-types';

// ============================================================================
// TYPES
// ============================================================================

export interface QueryResult<T> {
    rows: T[];
    meta: {
        changes: number;
        duration: number;
        last_row_id: number;
    };
}

export interface ExecuteResult {
    success: boolean;
    changes: number;
    last_row_id: number;
}

export interface TransactionResult<T> {
    success: boolean;
    results: T[];
    error?: string;
}

// ============================================================================
// SQL EXECUTOR CLASS
// ============================================================================

export class SQLExecutor {
    private db: D1Database;

    constructor(db: D1Database) {
        this.db = db;
    }

    /**
     * Execute a SELECT query with parameters
     * Returns typed array of results
     */
    async query<T = Record<string, unknown>>(
        sql: string,
        params: unknown[] = []
    ): Promise<QueryResult<T>> {
        const start = Date.now();
        const stmt = this.db.prepare(sql).bind(...params);
        const result: D1Result<T> = await stmt.all();

        return {
            rows: result.results || [],
            meta: {
                changes: result.meta?.changes || 0,
                duration: Date.now() - start,
                last_row_id: result.meta?.last_row_id || 0,
            },
        };
    }

    /**
     * Execute a single row SELECT query
     * Returns null if no row found
     */
    async queryOne<T = Record<string, unknown>>(
        sql: string,
        params: unknown[] = []
    ): Promise<T | null> {
        const stmt = this.db.prepare(sql).bind(...params);
        const result = await stmt.first<T>();
        return result || null;
    }

    /**
     * Execute INSERT/UPDATE/DELETE query
     * Returns affected rows count
     */
    async execute(sql: string, params: unknown[] = []): Promise<ExecuteResult> {
        const stmt = this.db.prepare(sql).bind(...params);
        const result = await stmt.run();

        return {
            success: result.success,
            changes: result.meta?.changes || 0,
            last_row_id: result.meta?.last_row_id || 0,
        };
    }

    /**
     * Execute multiple statements in a batch (atomic transaction)
     * Use for bulk operations
     */
    async batch<T = unknown>(
        statements: { sql: string; params: unknown[] }[]
    ): Promise<TransactionResult<T>> {
        try {
            const prepared = statements.map(({ sql, params }) =>
                this.db.prepare(sql).bind(...params)
            );

            const results = await this.db.batch(prepared);

            return {
                success: true,
                results: results.flatMap(r => (r.results || []) as T[]),
            };
        } catch (error) {
            return {
                success: false,
                results: [],
                error: error instanceof Error ? error.message : 'Transaction failed',
            };
        }
    }

    /**
     * Generate UUID v4
     */
    static uuid(): string {
        return crypto.randomUUID();
    }

    /**
     * Get current ISO timestamp
     */
    static now(): string {
        return new Date().toISOString();
    }
}

// ============================================================================
// SINGLETON PATTERN
// ============================================================================

let executorInstance: SQLExecutor | null = null;

/**
 * Initialize SQL executor with D1 binding
 * Call once at worker startup
 */
export function initSQLExecutor(db: D1Database): SQLExecutor {
    executorInstance = new SQLExecutor(db);
    return executorInstance;
}

/**
 * Get SQL executor instance
 * Throws if not initialized
 */
export function getSQLExecutor(): SQLExecutor {
    if (!executorInstance) {
        throw new Error('SQLExecutor not initialized. Call initSQLExecutor first.');
    }
    return executorInstance;
}

// ============================================================================
// QUERY BUILDER HELPERS (Optional, for complex queries)
// ============================================================================

/**
 * Build WHERE clause from conditions
 */
export function buildWhere(
    conditions: Record<string, unknown>
): { clause: string; params: unknown[] } {
    const entries = Object.entries(conditions).filter(([, v]) => v !== undefined);

    if (entries.length === 0) {
        return { clause: '', params: [] };
    }

    const parts = entries.map(([key]) => `${key} = ?`);
    const params = entries.map(([, v]) => v);

    return {
        clause: `WHERE ${parts.join(' AND ')}`,
        params,
    };
}

/**
 * Build ORDER BY clause
 */
export function buildOrderBy(
    column: string,
    direction: 'ASC' | 'DESC' = 'DESC'
): string {
    return `ORDER BY ${column} ${direction}`;
}

/**
 * Build LIMIT OFFSET clause for pagination
 */
export function buildPagination(page: number, limit: number): string {
    const offset = (page - 1) * limit;
    return `LIMIT ${limit} OFFSET ${offset}`;
}
