/**
 * Tasks Repository
 * 
 * REPOSITORY PATTERN:
 * - Encapsulates all task data access
 * - Uses SQLExecutor for queries
 * - No ORM abstractions
 * - Supports batch operations
 */

import { getSQLExecutor, SQLExecutor } from '../db/sql/executor';
import { TASKS_QUERIES, buildTasksQuery } from '../db/sql/tasks-queries';

// ============================================================================
// TYPES
// ============================================================================

export interface Task {
    id: string;
    title: string;
    description: string | null;
    assigned_to: string;
    created_by: string;
    branch_id: string | null;
    status: 'pending' | 'in_progress' | 'completed' | 'cancelled';
    priority: 'low' | 'medium' | 'high' | 'urgent';
    due_date: string | null;
    completed_at: string | null;
    created_at: string;
    updated_at: string;
    // Gamification fields
    task_type?: 'daily' | 'one_time' | 'recurring';
    task_value?: number;
    actual_points_earned?: number;
    completion_rate?: number;
    // Joined fields
    assigned_to_name?: string;
    created_by_name?: string;
    branch_name?: string;
}

export interface CreateTaskInput {
    title: string;
    description?: string;
    assigned_to: string;
    created_by: string;
    branch_id?: string;
    priority?: 'low' | 'medium' | 'high' | 'urgent';
    due_date?: string;
    task_value?: number;
}

export interface UpdateTaskInput {
    title?: string;
    description?: string;
    assigned_to?: string;
    status?: 'pending' | 'in_progress' | 'completed' | 'cancelled';
    priority?: 'low' | 'medium' | 'high' | 'urgent';
    due_date?: string;
}

export interface TaskFilters {
    branch_id?: string;
    assigned_to?: string;
    created_by?: string;
    status?: string;
    priority?: string;
    search?: string;
    page?: number;
    limit?: number;
}

export interface TaskAggregations {
    total_tasks: number;
    pending: number;
    in_progress: number;
    completed: number;
    overdue: number;
}

// ============================================================================
// REPOSITORY CLASS
// ============================================================================

export class TasksRepository {
    private sql: SQLExecutor;

    constructor() {
        this.sql = getSQLExecutor();
    }

    // --------------------------------------------------------------------------
    // READ OPERATIONS
    // --------------------------------------------------------------------------

    async findAll(filters: TaskFilters = {}): Promise<{
        tasks: Task[];
        aggregations: TaskAggregations;
        meta: { page: number; limit: number; total: number };
    }> {
        const page = filters.page || 1;
        const limit = filters.limit || 50;
        const offset = (page - 1) * limit;

        // Build filtered query
        const { sql, params } = buildTasksQuery(filters);
        const paginatedSql = `${sql} LIMIT ? OFFSET ?`;

        // Execute main query
        const result = await this.sql.query<Task>(paginatedSql, [...params, limit, offset]);

        // Get aggregations (separate query for performance)
        const aggResult = await this.sql.query<{ status: string; count: number }>(
            TASKS_QUERIES.countByStatus,
            []
        );

        const overdueResult = await this.sql.queryOne<{ count: number }>(
            TASKS_QUERIES.countOverdue,
            []
        );

        // Build aggregations object
        const aggregations: TaskAggregations = {
            total_tasks: 0,
            pending: 0,
            in_progress: 0,
            completed: 0,
            overdue: overdueResult?.count || 0,
        };

        for (const row of aggResult.rows) {
            aggregations.total_tasks += row.count;
            if (row.status === 'pending') aggregations.pending = row.count;
            if (row.status === 'in_progress') aggregations.in_progress = row.count;
            if (row.status === 'completed') aggregations.completed = row.count;
        }

        return {
            tasks: result.rows,
            aggregations,
            meta: { page, limit, total: aggregations.total_tasks },
        };
    }

    async findById(id: string): Promise<Task | null> {
        return this.sql.queryOne<Task>(TASKS_QUERIES.findById, [id]);
    }

    async findByAssignedTo(userId: string): Promise<Task[]> {
        const result = await this.sql.query<Task>(TASKS_QUERIES.findByAssignedTo, [userId]);
        return result.rows;
    }

    async getLeaderboard(): Promise<{
        id: string;
        full_name: string;
        branch_name: string | null;
        tasks_completed: number;
        total_points_earned: number;
        avg_completion_rate: number;
    }[]> {
        const result = await this.sql.query(TASKS_QUERIES.leaderboard, []);
        return result.rows as any;
    }

    // --------------------------------------------------------------------------
    // WRITE OPERATIONS
    // --------------------------------------------------------------------------

    async create(input: CreateTaskInput): Promise<Task> {
        const id = SQLExecutor.uuid();
        const now = SQLExecutor.now();

        await this.sql.execute(TASKS_QUERIES.insert, [
            id,
            input.title,
            input.description || null,
            input.assigned_to,
            input.created_by,
            input.branch_id || null,
            'pending',
            input.priority || 'medium',
            input.due_date || null,
            now,
            now,
        ]);

        const task = await this.findById(id);
        if (!task) throw new Error('Failed to create task');
        return task;
    }

    async update(id: string, input: UpdateTaskInput): Promise<Task | null> {
        const now = SQLExecutor.now();

        await this.sql.execute(TASKS_QUERIES.update, [
            input.title || null,
            input.description || null,
            input.assigned_to || null,
            input.status || null,
            input.priority || null,
            input.due_date || null,
            now,
            id,
        ]);

        return this.findById(id);
    }

    async updateStatus(id: string, status: string): Promise<Task | null> {
        await this.sql.execute(TASKS_QUERIES.updateStatus, [status, status, id]);
        return this.findById(id);
    }

    async completeWithPoints(
        id: string,
        completionRate: number
    ): Promise<Task | null> {
        const now = SQLExecutor.now();

        await this.sql.execute(TASKS_QUERIES.completeWithPoints, [
            completionRate,
            completionRate,
            now,
            now,
            id,
        ]);

        return this.findById(id);
    }

    async delete(id: string): Promise<boolean> {
        const result = await this.sql.execute(TASKS_QUERIES.delete, [id]);
        return result.changes > 0;
    }

    // --------------------------------------------------------------------------
    // BATCH OPERATIONS (Critical for gamification)
    // --------------------------------------------------------------------------

    async createBatch(tasks: CreateTaskInput[]): Promise<{ created: number; failed: number }> {
        if (tasks.length === 0) return { created: 0, failed: 0 };

        const now = SQLExecutor.now();
        const statements = tasks.map((input) => ({
            sql: TASKS_QUERIES.insertBulk,
            params: [
                SQLExecutor.uuid(),
                input.title,
                input.description || null,
                input.assigned_to,
                input.created_by,
                input.branch_id || null,
                'daily', // task_type
                input.task_value || 70, // default points
                'pending',
                input.priority || 'medium',
                input.due_date || null,
                input.due_date || null, // scheduled_date
                now, // assigned_at
                now,
                now,
            ],
        }));

        const result = await this.sql.batch(statements);

        return {
            created: result.success ? tasks.length : 0,
            failed: result.success ? 0 : tasks.length,
        };
    }

    /**
     * Broadcast a task to multiple branches (Linked by group_id)
     */
    async broadcastTask(
        input: Omit<CreateTaskInput, 'branch_id'> & { branch_ids: string[] }
    ): Promise<{ created: number; groupId: string }> {
        if (input.branch_ids.length === 0) return { created: 0, groupId: '' };

        const groupId = SQLExecutor.uuid(); // Shared Group ID
        const now = SQLExecutor.now();

        // Prepare statements for each branch
        const statements = input.branch_ids.map((branchId) => ({
            sql: `
                INSERT INTO tasks (
                    id, group_id, title, description, assigned_to, created_by, branch_id,
                    status, priority, due_date, created_at, updated_at
                ) VALUES (?, ?, ?, ?, ?, ?, ?, 'pending', ?, ?, ?, ?)
            `,
            params: [
                SQLExecutor.uuid(),
                groupId,
                input.title,
                input.description || null,
                input.assigned_to, // Note: This assigns to the SAME user ID in all branches. 
                // Logic should ideally resolve "Manager" per branch, but for now strict ID.
                input.created_by,
                branchId,
                input.priority || 'medium',
                input.due_date || null,
                now,
                now
            ],
        }));

        const result = await this.sql.batch(statements);

        return {
            created: result.success ? input.branch_ids.length : 0,
            groupId,
        };
    }

    async updateStatusBatch(
        updates: { id: string; status: string }[]
    ): Promise<{ updated: number; failed: number }> {
        if (updates.length === 0) return { updated: 0, failed: 0 };

        const statements = updates.map(({ id, status }) => ({
            sql: TASKS_QUERIES.updateStatus,
            params: [status, status, id],
        }));

        const result = await this.sql.batch(statements);

        return {
            updated: result.success ? updates.length : 0,
            failed: result.success ? 0 : updates.length,
        };
    }
}

// ============================================================================
// SINGLETON
// ============================================================================

let repoInstance: TasksRepository | null = null;

export function getTasksRepository(): TasksRepository {
    if (!repoInstance) {
        repoInstance = new TasksRepository();
    }
    return repoInstance;
}
