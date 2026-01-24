/**
 * Users Repository
 * 
 * SQL-First data access for users:
 * - User CRUD operations
 * - Role-based queries
 * - Branch assignment
 */

import { getSQLExecutor } from '../db/sql/executor';

// ============================================================================
// TYPES
// ============================================================================

export interface User {
    id: string;
    clerk_id: string;
    email: string;
    full_name: string;
    role: string;
    branch_id: string | null;
    hourly_rate: number;
    active: boolean;
    created_at: string;
    updated_at: string;
}

export interface CreateUserInput {
    clerk_id: string;
    email: string;
    full_name: string;
    role?: string;
    branch_id?: string;
    hourly_rate?: number;
}

export interface UpdateUserInput {
    full_name?: string;
    role?: string;
    branch_id?: string | null;
    hourly_rate?: number;
    active?: boolean;
}

// ============================================================================
// QUERIES
// ============================================================================

const USERS_QUERIES = {
    findAll: `
    SELECT u.*, b.name AS branch_name
    FROM users u
    LEFT JOIN branches b ON b.id = u.branch_id
    WHERE (? IS NULL OR u.branch_id = ?)
      AND (? IS NULL OR u.role = ?)
      AND (? IS NULL OR u.active = ?)
    ORDER BY u.full_name ASC
    LIMIT ? OFFSET ?
  `,

    findById: `
    SELECT u.*, b.name AS branch_name
    FROM users u
    LEFT JOIN branches b ON b.id = u.branch_id
    WHERE u.id = ?
  `,

    findByClerkId: `
    SELECT u.*, b.name AS branch_name
    FROM users u
    LEFT JOIN branches b ON b.id = u.branch_id
    WHERE u.clerk_id = ?
  `,

    findByEmail: `
    SELECT u.*, b.name AS branch_name
    FROM users u
    LEFT JOIN branches b ON b.id = u.branch_id
    WHERE u.email = ?
  `,

    insert: `
    INSERT INTO users (
      id, clerk_id, email, full_name, role, 
      branch_id, hourly_rate, active, created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, 1, ?, ?)
  `,

    update: `
    UPDATE users
    SET full_name = COALESCE(?, full_name),
        role = COALESCE(?, role),
        branch_id = COALESCE(?, branch_id),
        hourly_rate = COALESCE(?, hourly_rate),
        active = COALESCE(?, active),
        updated_at = ?
    WHERE id = ?
  `,

    delete: `
    DELETE FROM users WHERE id = ?
  `,

    countByBranch: `
    SELECT branch_id, COUNT(*) AS count
    FROM users
    WHERE active = 1
    GROUP BY branch_id
  `,

    findByRole: `
    SELECT u.*, b.name AS branch_name
    FROM users u
    LEFT JOIN branches b ON b.id = u.branch_id
    WHERE u.role = ?
      AND u.active = 1
    ORDER BY u.full_name ASC
  `,
} as const;

// ============================================================================
// REPOSITORY
// ============================================================================

export class UsersRepository {
    private sql = getSQLExecutor();

    /**
     * Get all users with filters
     */
    async findAll(filters: {
        branch_id?: string;
        role?: string;
        active?: boolean;
        page?: number;
        limit?: number;
    } = {}): Promise<{ data: User[]; total: number }> {
        const { branch_id, role, active, page = 1, limit = 50 } = filters;
        const offset = (page - 1) * limit;

        const result = await this.sql.query<User>(USERS_QUERIES.findAll, [
            branch_id || null, branch_id || null,
            role || null, role || null,
            active !== undefined ? (active ? 1 : 0) : null, active !== undefined ? (active ? 1 : 0) : null,
            limit, offset
        ]);

        return {
            data: result.rows,
            total: result.rows.length // Could add COUNT query for accurate total
        };
    }

    /**
     * Get user by ID
     */
    async findById(id: string): Promise<User | null> {
        return this.sql.queryOne<User>(USERS_QUERIES.findById, [id]);
    }

    /**
     * Get user by Clerk ID
     */
    async findByClerkId(clerkId: string): Promise<User | null> {
        return this.sql.queryOne<User>(USERS_QUERIES.findByClerkId, [clerkId]);
    }

    /**
     * Get user by email
     */
    async findByEmail(email: string): Promise<User | null> {
        return this.sql.queryOne<User>(USERS_QUERIES.findByEmail, [email]);
    }

    /**
     * Create new user
     */
    async create(input: CreateUserInput): Promise<{ id: string }> {
        const id = crypto.randomUUID();
        const now = new Date().toISOString();

        await this.sql.execute(USERS_QUERIES.insert, [
            id,
            input.clerk_id,
            input.email,
            input.full_name,
            input.role || 'Employee',
            input.branch_id || null,
            input.hourly_rate || 0,
            now,
            now,
        ]);

        return { id };
    }

    /**
     * Update user
     */
    async update(id: string, input: UpdateUserInput): Promise<void> {
        const now = new Date().toISOString();

        await this.sql.execute(USERS_QUERIES.update, [
            input.full_name || null,
            input.role || null,
            input.branch_id,
            input.hourly_rate || null,
            input.active !== undefined ? (input.active ? 1 : 0) : null,
            now,
            id,
        ]);
    }

    /**
     * Delete user
     */
    async delete(id: string): Promise<void> {
        await this.sql.execute(USERS_QUERIES.delete, [id]);
    }

    /**
     * Get users by role
     */
    async findByRole(role: string): Promise<User[]> {
        const result = await this.sql.query<User>(USERS_QUERIES.findByRole, [role]);
        return result.rows;
    }

    /**
     * Get count of active users per branch
     */
    async getCountByBranch(): Promise<{ branch_id: string; count: number }[]> {
        const result = await this.sql.query<{ branch_id: string; count: number }>(
            USERS_QUERIES.countByBranch,
            []
        );
        return result.rows;
    }
}

// ============================================================================
// SINGLETON
// ============================================================================

let instance: UsersRepository | null = null;

export function getUsersRepository(): UsersRepository {
    if (!instance) {
        instance = new UsersRepository();
    }
    return instance;
}
