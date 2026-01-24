/**
 * Branches Repository
 * 
 * SQL-First data access for branches:
 * - Branch CRUD operations
 * - Active/inactive filtering
 */

import { getSQLExecutor } from '../db/sql/executor';

// ============================================================================
// TYPES
// ============================================================================

export interface Branch {
    id: string;
    code: string;
    name: string;
    status: 'active' | 'inactive';
    created_at: string;
    updated_at: string;
}

export interface CreateBranchInput {
    code: string;
    name: string;
    status?: 'active' | 'inactive';
}

export interface UpdateBranchInput {
    code?: string;
    name?: string;
    status?: 'active' | 'inactive';
}

// ============================================================================
// QUERIES
// ============================================================================

const BRANCHES_QUERIES = {
    findAll: `
    SELECT b.*, 
           (SELECT COUNT(*) FROM users WHERE branch_id = b.id AND active = 1) AS employee_count
    FROM branches b
    WHERE (? IS NULL OR b.status = ?)
    ORDER BY b.name ASC
  `,

    findById: `
    SELECT b.*, 
           (SELECT COUNT(*) FROM users WHERE branch_id = b.id AND active = 1) AS employee_count
    FROM branches b
    WHERE b.id = ?
  `,

    findByCode: `
    SELECT * FROM branches WHERE code = ?
  `,

    insert: `
    INSERT INTO branches (id, code, name, status, created_at, updated_at)
    VALUES (?, ?, ?, ?, ?, ?)
  `,

    update: `
    UPDATE branches
    SET code = COALESCE(?, code),
        name = COALESCE(?, name),
        status = COALESCE(?, status),
        updated_at = ?
    WHERE id = ?
  `,

    delete: `
    DELETE FROM branches WHERE id = ?
  `,

    getWithStats: `
    SELECT 
      b.id,
      b.code,
      b.name,
      b.status,
      (SELECT COUNT(*) FROM users WHERE branch_id = b.id AND active = 1) AS employee_count,
      (SELECT SUM(total_amount) FROM sales WHERE branch_id = b.id AND created_at >= date('now', '-30 days')) AS monthly_sales,
      (SELECT COUNT(*) FROM sales WHERE branch_id = b.id AND created_at >= date('now', '-30 days')) AS monthly_orders
    FROM branches b
    WHERE b.status = 'active'
    ORDER BY b.name
  `,
} as const;

// ============================================================================
// REPOSITORY
// ============================================================================

export class BranchesRepository {
    private sql = getSQLExecutor();

    /**
     * Get all branches
     */
    async findAll(filters: { status?: string } = {}): Promise<Branch[]> {
        const result = await this.sql.query<Branch>(BRANCHES_QUERIES.findAll, [
            filters.status || null,
            filters.status || null,
        ]);
        return result.rows;
    }

    /**
     * Get branch by ID
     */
    async findById(id: string): Promise<Branch | null> {
        return this.sql.queryOne<Branch>(BRANCHES_QUERIES.findById, [id]);
    }

    /**
     * Get branch by code
     */
    async findByCode(code: string): Promise<Branch | null> {
        return this.sql.queryOne<Branch>(BRANCHES_QUERIES.findByCode, [code]);
    }

    /**
     * Create new branch
     */
    async create(input: CreateBranchInput): Promise<{ id: string }> {
        const id = crypto.randomUUID();
        const now = new Date().toISOString();

        await this.sql.execute(BRANCHES_QUERIES.insert, [
            id,
            input.code,
            input.name,
            input.status || 'active',
            now,
            now,
        ]);

        return { id };
    }

    /**
     * Update branch
     */
    async update(id: string, input: UpdateBranchInput): Promise<void> {
        const now = new Date().toISOString();

        await this.sql.execute(BRANCHES_QUERIES.update, [
            input.code || null,
            input.name || null,
            input.status || null,
            now,
            id,
        ]);
    }

    /**
     * Delete branch
     */
    async delete(id: string): Promise<void> {
        await this.sql.execute(BRANCHES_QUERIES.delete, [id]);
    }

    /**
     * Get branches with stats (sales, employees)
     */
    async getWithStats(): Promise<any[]> {
        const result = await this.sql.query(BRANCHES_QUERIES.getWithStats, []);
        return result.rows as any[];
    }
}

// ============================================================================
// SINGLETON
// ============================================================================

let instance: BranchesRepository | null = null;

export function getBranchesRepository(): BranchesRepository {
    if (!instance) {
        instance = new BranchesRepository();
    }
    return instance;
}
