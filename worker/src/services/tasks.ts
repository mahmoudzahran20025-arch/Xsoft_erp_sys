/**
 * Tasks Service
 * 
 * Business logic for operational tasks (planning/assignment).
 */

import { and, desc, eq, gte, lte, sql } from 'drizzle-orm'
import { getDatabase, schema } from '../db'
import type { Env } from '../types/env'

export interface TaskFilters {
  assigned_to?: string
  status?: 'pending' | 'in_progress' | 'completed' | 'cancelled'
  priority?: 'low' | 'medium' | 'high' | 'urgent'
  branch_id?: string
  date_from?: Date
  date_to?: Date
  page?: number
  limit?: number
}

export interface CreateTaskInput {
  title: string
  description?: string
  assigned_to: string
  branch_id: string
  status?: 'pending' | 'in_progress' | 'completed' | 'cancelled'
  priority?: 'low' | 'medium' | 'high' | 'urgent'
  due_date: Date
  created_by: string
}

export interface UpdateTaskInput {
  title?: string
  description?: string
  assigned_to?: string
  branch_id?: string
  status?: 'pending' | 'in_progress' | 'completed' | 'cancelled'
  priority?: 'low' | 'medium' | 'high' | 'urgent'
  due_date?: Date
  completed_at?: Date | null
}

export async function list(_env: Env, filters: TaskFilters = {}) {
  const db = getDatabase()
  const conditions = []

  if (filters.assigned_to) {
    conditions.push(eq(schema.tasks.assigned_to, filters.assigned_to))
  }
  if (filters.status) {
    conditions.push(eq(schema.tasks.status, filters.status))
  }
  if (filters.priority) {
    conditions.push(eq(schema.tasks.priority, filters.priority))
  }
  if (filters.branch_id) {
    conditions.push(eq(schema.tasks.branch_id, filters.branch_id))
  }
  if (filters.date_from) {
    conditions.push(gte(schema.tasks.created_at, filters.date_from.toISOString()))
  }
  if (filters.date_to) {
    conditions.push(lte(schema.tasks.created_at, filters.date_to.toISOString()))
  }

  const page = filters.page ?? 1
  const limit = Math.min(filters.limit ?? 50, 100)
  const offset = (page - 1) * limit

  const countResult = await db
    .select({ count: sql<number>`count(*)` })
    .from(schema.tasks)
    .where(conditions.length > 0 ? and(...conditions) : undefined)
    .get()

  const total = countResult?.count ?? 0

  /*
   * CRITICAL FIX: D1 Binding Error
   * We must convert 'now' to an ISO string because D1 does not accept Date objects in bind commands.
   * The schema.tasks.due_date is stored as a string (ISO), so string comparison works correctly.
   */
  const now = new Date().toISOString()
  const aggregations = await db
    .select({
      total_tasks: sql<number>`count(*)`,
      pending: sql<number>`sum(case when ${schema.tasks.status} = 'pending' then 1 else 0 end)`,
      in_progress: sql<number>`sum(case when ${schema.tasks.status} = 'in_progress' then 1 else 0 end)`,
      completed: sql<number>`sum(case when ${schema.tasks.status} = 'completed' then 1 else 0 end)`,
      // OPERATIONAL DAY: A task due on '2024-01-22' is valid until '2024-01-23 07:00:00'.
      // However, simplified logic: Due Date is usually set to End of Day.
      overdue: sql<number>`sum(case when ${schema.tasks.due_date} is not null and ${schema.tasks.due_date} < ${now} and ${schema.tasks.status} != 'completed' then 1 else 0 end)`,
    })
    .from(schema.tasks)
    .where(conditions.length > 0 ? and(...conditions) : undefined)
    .get()

  const data = await db
    .select({
      id: schema.tasks.id,
      title: schema.tasks.title,
      description: schema.tasks.description,
      assigned_to: schema.tasks.assigned_to,
      created_by: schema.tasks.created_by,
      branch_id: schema.tasks.branch_id,
      status: schema.tasks.status,
      priority: schema.tasks.priority,
      due_date: schema.tasks.due_date,
      completed_at: schema.tasks.completed_at,
      created_at: schema.tasks.created_at,
      updated_at: schema.tasks.updated_at,
      branch_name: sql<string>`(select name from branches where branches.id = ${schema.tasks.branch_id})`,
      assigned_to_name: sql<string>`(select full_name from users where users.id = ${schema.tasks.assigned_to})`,
      created_by_name: sql<string>`(select full_name from users where users.id = ${schema.tasks.created_by})`,
    })
    .from(schema.tasks)
    .where(conditions.length > 0 ? and(...conditions) : undefined)
    .orderBy(desc(schema.tasks.created_at))
    .limit(limit)
    .offset(offset)
    .all()

  return {
    data,
    meta: {
      page,
      limit,
      total,
      pages: Math.ceil(total / limit),
      filters: {
        branch_id: filters.branch_id,
        status: filters.status,
        assigned_to: filters.assigned_to,
        priority: filters.priority,
      },
    },
    aggregations: {
      total_tasks: Number(aggregations?.total_tasks ?? 0),
      pending: Number(aggregations?.pending ?? 0),
      in_progress: Number(aggregations?.in_progress ?? 0),
      completed: Number(aggregations?.completed ?? 0),
      overdue: Number(aggregations?.overdue ?? 0),
    },
  }
}

export async function get(_env: Env, taskId: string) {
  const db = getDatabase()
  const [row] = await db
    .select({ task: schema.tasks })
    .from(schema.tasks)
    .where(eq(schema.tasks.id, taskId))

  return row?.task ?? null
}

export async function create(_env: Env, input: CreateTaskInput) {
  const db = getDatabase()
  const [created] = await db
    .insert(schema.tasks)
    .values({
      title: input.title,
      description: input.description,
      assigned_to: input.assigned_to,
      created_by: input.created_by,
      branch_id: input.branch_id,
      status: input.status ?? 'pending',
      priority: input.priority ?? 'medium',
      // CRITICAL FIX: Convert Date to ISO string for D1
      due_date: input.due_date.toISOString(),
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    } as any)
    .returning()

  return created
}

export interface BroadcastTaskInput extends Omit<CreateTaskInput, 'branch_id'> {
  branch_ids: string[]
}

export async function broadcast(_env: Env, input: BroadcastTaskInput) {
  const { getTasksRepository } = await import('../repositories/tasks.repository');
  const repo = getTasksRepository();

  return repo.broadcastTask({
    ...input,
    due_date: input.due_date.toISOString(),
  });
}

export async function update(_env: Env, taskId: string, input: UpdateTaskInput) {
  const db = getDatabase()
  const values: any = { ...input }

  // Convert dates if present
  if (values.due_date instanceof Date) {
    values.due_date = values.due_date.toISOString()
  }
  if (values.completed_at instanceof Date) {
    values.completed_at = values.completed_at.toISOString()
  }

  values.updated_at = new Date().toISOString()

  const [updated] = await db
    .update(schema.tasks)
    .set(values)
    .where(eq(schema.tasks.id, taskId))
    .returning()

  return updated
}

export async function remove(_env: Env, taskId: string) {
  const db = getDatabase()
  await db.delete(schema.tasks).where(eq(schema.tasks.id, taskId))
}
