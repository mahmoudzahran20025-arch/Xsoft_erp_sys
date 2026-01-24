/**
 * Tasks SQL Queries
 * 
 * SQL-FIRST: Pure SQL strings, no ORM magic.
 * All queries are parameterized (prepared statements).
 * 
 * Table: tasks
 */

// ============================================================================
// SELECT QUERIES
// ============================================================================

export const TASKS_QUERIES = {
    // Get all tasks with pagination and filters
    findAll: `
    SELECT 
      t.id,
      t.title,
      t.description,
      t.assigned_to,
      t.created_by,
      t.branch_id,
      t.status,
      t.priority,
      t.due_date,
      t.completed_at,
      t.created_at,
      t.updated_at,
      u_assigned.full_name AS assigned_to_name,
      u_created.full_name AS created_by_name,
      b.name AS branch_name
    FROM tasks t
    LEFT JOIN users u_assigned ON u_assigned.id = t.assigned_to
    LEFT JOIN users u_created ON u_created.id = t.created_by
    LEFT JOIN branches b ON b.id = t.branch_id
    WHERE 1=1
  `,

    // Get single task by ID
    findById: `
    SELECT 
      t.*,
      u_assigned.full_name AS assigned_to_name,
      u_created.full_name AS created_by_name,
      b.name AS branch_name
    FROM tasks t
    LEFT JOIN users u_assigned ON u_assigned.id = t.assigned_to
    LEFT JOIN users u_created ON u_created.id = t.created_by
    LEFT JOIN branches b ON b.id = t.branch_id
    WHERE t.id = ?
  `,

    // Get tasks by status
    findByStatus: `
    SELECT * FROM tasks 
    WHERE status = ? 
    ORDER BY created_at DESC
  `,

    // Get tasks by assigned user
    findByAssignedTo: `
    SELECT * FROM tasks 
    WHERE assigned_to = ? 
    ORDER BY due_date ASC, priority DESC
  `,

    // Count tasks by status (for aggregations)
    countByStatus: `
    SELECT 
      status,
      COUNT(*) as count
    FROM tasks
    WHERE 1=1
    GROUP BY status
  `,

    // Get overdue tasks count
    countOverdue: `
    SELECT COUNT(*) as count 
    FROM tasks 
    WHERE status NOT IN ('completed', 'cancelled') 
      AND due_date < datetime('now')
  `,

    // ============================================================================
    // GAMIFICATION QUERIES
    // ============================================================================

    // Get employee leaderboard
    leaderboard: `
    SELECT 
      u.id,
      u.full_name,
      u.branch_id,
      b.name AS branch_name,
      COUNT(t.id) AS tasks_completed,
      COALESCE(SUM(t.task_value), 0) AS total_points_possible,
      COALESCE(SUM(t.actual_points_earned), 0) AS total_points_earned,
      COALESCE(AVG(t.completion_rate), 0) AS avg_completion_rate
    FROM users u
    LEFT JOIN tasks t ON t.assigned_to = u.id AND t.status = 'completed'
    LEFT JOIN branches b ON b.id = u.branch_id
    WHERE u.role != 'admin'
    GROUP BY u.id
    ORDER BY total_points_earned DESC
  `,

    // ============================================================================
    // INSERT QUERIES
    // ============================================================================

    insert: `
    INSERT INTO tasks (
      id, title, description, assigned_to, created_by, branch_id,
      status, priority, due_date, created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `,

    // Bulk insert for batch assignment
    insertBulk: `
    INSERT INTO tasks (
      id, title, description, assigned_to, created_by, branch_id,
      task_type, task_value, status, priority, due_date, 
      scheduled_date, assigned_at, created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `,

    // ============================================================================
    // UPDATE QUERIES
    // ============================================================================

    update: `
    UPDATE tasks SET
      title = COALESCE(?, title),
      description = COALESCE(?, description),
      assigned_to = COALESCE(?, assigned_to),
      status = COALESCE(?, status),
      priority = COALESCE(?, priority),
      due_date = COALESCE(?, due_date),
      updated_at = ?
    WHERE id = ?
  `,

    updateStatus: `
    UPDATE tasks SET 
      status = ?,
      completed_at = CASE WHEN ? = 'completed' THEN datetime('now') ELSE completed_at END,
      updated_at = datetime('now')
    WHERE id = ?
  `,

    // Complete task with points calculation
    completeWithPoints: `
    UPDATE tasks SET
      status = 'completed',
      completion_rate = ?,
      actual_points_earned = CAST((task_value * ? / 100.0) AS INTEGER),
      completed_at = ?,
      updated_at = ?
    WHERE id = ?
  `,

    // ============================================================================
    // DELETE QUERIES
    // ============================================================================

    delete: `
    DELETE FROM tasks WHERE id = ?
  `,

    // Soft delete (mark as cancelled)
    softDelete: `
    UPDATE tasks SET 
      status = 'cancelled',
      updated_at = datetime('now')
    WHERE id = ?
  `,
} as const;

// ============================================================================
// DYNAMIC QUERY BUILDERS
// ============================================================================

/**
 * Build filtered tasks query with dynamic conditions
 */
export function buildTasksQuery(filters: {
    branch_id?: string;
    assigned_to?: string;
    created_by?: string;
    status?: string;
    priority?: string;
    search?: string;
}): { sql: string; params: unknown[] } {
    let sql = TASKS_QUERIES.findAll;
    const params: unknown[] = [];

    if (filters.branch_id) {
        sql += ` AND t.branch_id = ?`;
        params.push(filters.branch_id);
    }

    if (filters.assigned_to) {
        sql += ` AND t.assigned_to = ?`;
        params.push(filters.assigned_to);
    }

    if (filters.created_by) {
        sql += ` AND t.created_by = ?`;
        params.push(filters.created_by);
    }

    if (filters.status && filters.status !== 'all') {
        sql += ` AND t.status = ?`;
        params.push(filters.status);
    }

    if (filters.priority && filters.priority !== 'all') {
        sql += ` AND t.priority = ?`;
        params.push(filters.priority);
    }

    if (filters.search) {
        sql += ` AND (t.title LIKE ? OR t.description LIKE ?)`;
        params.push(`%${filters.search}%`, `%${filters.search}%`);
    }

    sql += ` ORDER BY t.created_at DESC`;

    return { sql, params };
}
