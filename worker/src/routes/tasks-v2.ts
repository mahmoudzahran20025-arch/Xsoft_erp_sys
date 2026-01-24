/**
 * Tasks API Routes (SQL-First)
 * 
 * BATCH-READY DESIGN:
 * - POST /api/tasks - Create single task
 * - POST /api/tasks/batch - Create multiple tasks atomically
 * - PUT /api/tasks/batch/status - Update multiple task statuses
 * - GET /api/tasks/leaderboard - Gamification leaderboard
 */

import type { Context } from 'hono';
import { Hono } from 'hono';
import { getTasksRepository, TasksRepository } from '../repositories/tasks.repository';
import { initSQLExecutor } from '../db/sql/executor';
import type { Env } from '../types/env';

const router = new Hono<{ Bindings: Env }>();

// Initialize SQL executor middleware
router.use('*', async (c, next) => {
    initSQLExecutor(c.env.DB);
    await next();
});

// ============================================================================
// GET ROUTES
// ============================================================================

/**
 * GET /api/tasks
 * List tasks with filters and aggregations
 */
router.get('/', async (c) => {
    try {
        const repo = getTasksRepository();
        const url = new URL(c.req.url);

        const filters = {
            branch_id: url.searchParams.get('branch_id') || undefined,
            assigned_to: url.searchParams.get('assigned_to') || undefined,
            created_by: url.searchParams.get('created_by') || undefined,
            status: url.searchParams.get('status') || undefined,
            priority: url.searchParams.get('priority') || undefined,
            search: url.searchParams.get('search') || undefined,
            page: parseInt(url.searchParams.get('page') || '1'),
            limit: parseInt(url.searchParams.get('limit') || '50'),
        };

        const result = await repo.findAll(filters);

        return c.json({
            success: true,
            data: result.tasks,
            meta: result.meta,
            aggregations: result.aggregations,
        });
    } catch (error) {
        console.error('Error fetching tasks:', error);
        return c.json({
            success: false,
            error: { code: 'INTERNAL_ERROR', message: 'Failed to fetch tasks' }
        }, 500);
    }
});

/**
 * GET /api/tasks/leaderboard
 * Employee ranking by points (Gamification)
 */
router.get('/leaderboard', async (c) => {
    try {
        const repo = getTasksRepository();
        const leaderboard = await repo.getLeaderboard();

        // Add rank numbers
        const ranked = leaderboard.map((employee, index) => ({
            ...employee,
            rank: index + 1,
            badge: index === 0 ? '🥇 Top Performer' :
                index === 1 ? '🥈 Runner-up' :
                    index === 2 ? '🥉 Third Place' : null,
        }));

        return c.json({
            success: true,
            data: ranked,
        });
    } catch (error) {
        console.error('Error fetching leaderboard:', error);
        return c.json({
            success: false,
            error: { code: 'INTERNAL_ERROR', message: 'Failed to fetch leaderboard' }
        }, 500);
    }
});

/**
 * GET /api/tasks/:id
 * Get single task by ID
 */
router.get('/:id', async (c) => {
    try {
        const repo = getTasksRepository();
        const id = c.req.param('id');
        const task = await repo.findById(id);

        if (!task) {
            return c.json({
                success: false,
                error: { code: 'NOT_FOUND', message: 'Task not found' }
            }, 404);
        }

        return c.json({ success: true, data: task });
    } catch (error) {
        console.error('Error fetching task:', error);
        return c.json({
            success: false,
            error: { code: 'INTERNAL_ERROR', message: 'Failed to fetch task' }
        }, 500);
    }
});

// ============================================================================
// POST ROUTES (Single Operations)
// ============================================================================

/**
 * POST /api/tasks
 * Create a single task
 */
router.post('/', async (c) => {
    try {
        const repo = getTasksRepository();
        const body = await c.req.json();

        // TODO: Add Zod validation
        const userId = c.req.header('X-User-Id') || 'unknown';

        const task = await repo.create({
            title: body.title,
            description: body.description,
            assigned_to: body.assigned_to,
            created_by: userId,
            branch_id: body.branch_id,
            priority: body.priority,
            due_date: body.due_date,
            task_value: body.task_value,
        });

        return c.json({ success: true, data: task }, 201);
    } catch (error) {
        console.error('Error creating task:', error);
        return c.json({
            success: false,
            error: { code: 'INTERNAL_ERROR', message: 'Failed to create task' }
        }, 500);
    }
});

// ============================================================================
// BATCH OPERATIONS (Critical for Gamification)
// ============================================================================

/**
 * POST /api/tasks/batch
 * Create multiple tasks atomically (for daily task assignment)
 * 
 * Request Body:
 * {
 *   tasks: [{ title, assigned_to, branch_id, task_value, ... }]
 * }
 */
router.post('/batch', async (c) => {
    try {
        const repo = getTasksRepository();
        const body = await c.req.json();
        const userId = c.req.header('X-User-Id') || 'unknown';

        if (!Array.isArray(body.tasks) || body.tasks.length === 0) {
            return c.json({
                success: false,
                error: { code: 'VALIDATION_ERROR', message: 'tasks array is required' }
            }, 400);
        }

        // Limit batch size for safety
        if (body.tasks.length > 100) {
            return c.json({
                success: false,
                error: { code: 'VALIDATION_ERROR', message: 'Maximum 100 tasks per batch' }
            }, 400);
        }

        const tasksToCreate = body.tasks.map((t: any) => ({
            title: t.title,
            description: t.description,
            assigned_to: t.assigned_to,
            created_by: userId,
            branch_id: t.branch_id,
            priority: t.priority || 'medium',
            due_date: t.due_date,
            task_value: t.task_value || 70,
        }));

        const result = await repo.createBatch(tasksToCreate);

        return c.json({
            success: true,
            data: {
                created: result.created,
                failed: result.failed,
            }
        }, 201);
    } catch (error) {
        console.error('Error batch creating tasks:', error);
        return c.json({
            success: false,
            error: { code: 'INTERNAL_ERROR', message: 'Failed to batch create tasks' }
        }, 500);
    }
});

/**
 * PUT /api/tasks/batch/status
 * Update multiple task statuses atomically
 * 
 * Request Body:
 * {
 *   updates: [{ id, status }]
 * }
 */
router.put('/batch/status', async (c) => {
    try {
        const repo = getTasksRepository();
        const body = await c.req.json();

        if (!Array.isArray(body.updates) || body.updates.length === 0) {
            return c.json({
                success: false,
                error: { code: 'VALIDATION_ERROR', message: 'updates array is required' }
            }, 400);
        }

        const result = await repo.updateStatusBatch(body.updates);

        return c.json({
            success: true,
            data: {
                updated: result.updated,
                failed: result.failed,
            }
        });
    } catch (error) {
        console.error('Error batch updating task statuses:', error);
        return c.json({
            success: false,
            error: { code: 'INTERNAL_ERROR', message: 'Failed to batch update tasks' }
        }, 500);
    }
});

// ============================================================================
// PUT ROUTES (Single Operations)
// ============================================================================

/**
 * PUT /api/tasks/:id
 * Update a single task
 */
router.put('/:id', async (c) => {
    try {
        const repo = getTasksRepository();
        const id = c.req.param('id');
        const body = await c.req.json();

        const task = await repo.update(id, {
            title: body.title,
            description: body.description,
            assigned_to: body.assigned_to,
            status: body.status,
            priority: body.priority,
            due_date: body.due_date,
        });

        if (!task) {
            return c.json({
                success: false,
                error: { code: 'NOT_FOUND', message: 'Task not found' }
            }, 404);
        }

        return c.json({ success: true, data: task });
    } catch (error) {
        console.error('Error updating task:', error);
        return c.json({
            success: false,
            error: { code: 'INTERNAL_ERROR', message: 'Failed to update task' }
        }, 500);
    }
});

/**
 * PUT /api/tasks/:id/complete
 * Complete a task with points calculation (Gamification)
 * 
 * Request Body:
 * { completion_rate: 85 } // 0-100
 */
router.put('/:id/complete', async (c) => {
    try {
        const repo = getTasksRepository();
        const id = c.req.param('id');
        const body = await c.req.json();

        const completionRate = Math.min(100, Math.max(0, body.completion_rate || 100));

        const task = await repo.completeWithPoints(id, completionRate);

        if (!task) {
            return c.json({
                success: false,
                error: { code: 'NOT_FOUND', message: 'Task not found' }
            }, 404);
        }

        return c.json({
            success: true,
            data: task,
            message: `Task completed with ${task.actual_points_earned} points earned (${completionRate}% rate)`
        });
    } catch (error) {
        console.error('Error completing task:', error);
        return c.json({
            success: false,
            error: { code: 'INTERNAL_ERROR', message: 'Failed to complete task' }
        }, 500);
    }
});

// ============================================================================
// DELETE ROUTES
// ============================================================================

/**
 * DELETE /api/tasks/:id
 * Delete a task
 */
router.delete('/:id', async (c) => {
    try {
        const repo = getTasksRepository();
        const id = c.req.param('id');
        const deleted = await repo.delete(id);

        if (!deleted) {
            return c.json({
                success: false,
                error: { code: 'NOT_FOUND', message: 'Task not found' }
            }, 404);
        }

        return c.json({ success: true, message: 'Task deleted' });
    } catch (error) {
        console.error('Error deleting task:', error);
        return c.json({
            success: false,
            error: { code: 'INTERNAL_ERROR', message: 'Failed to delete task' }
        }, 500);
    }
});

export default router;
