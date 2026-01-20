/**
 * Tasks Service
 * 
 * Business logic for operational tasks (planning/assignment).
 */

import { and, desc, eq, gte, lte } from 'drizzle-orm'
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
  assigned_to?: string
  branch_id: string
  status?: 'pending' | 'in_progress' | 'completed' | 'cancelled'
  priority?: 'low' | 'medium' | 'high' | 'urgent'
  due_date?: Date
  assigned_by: string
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
    conditions.push(gte(schema.tasks.created_at, filters.date_from))
  }
  if (filters.date_to) {
    conditions.push(lte(schema.tasks.created_at, filters.date_to))
  }

  const page = filters.page ?? 1
  const limit = filters.limit ?? 50
  const offset = (page - 1) * limit

  const rows = await db
    .select({
      task: schema.tasks,
      user: schema.users,
    })
    .from(schema.tasks)
    .leftJoin(schema.users, eq(schema.tasks.assigned_to, schema.users.id))
    .where(conditions.length > 0 ? and(...conditions) : undefined)
    .orderBy(desc(schema.tasks.created_at))
    .limit(limit)
    .offset(offset)
    .all()

  return rows.map((row) => ({
    task: row.task,
    assignedUser: row.user
      ? { id: row.user.id, full_name: row.user.full_name, email: row.user.email }
      : null,
  }))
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
      assigned_by: input.assigned_by,
      branch_id: input.branch_id,
      status: input.status ?? 'pending',
      priority: input.priority ?? 'medium',
      due_date: input.due_date,
      created_at: new Date(),
      updated_at: new Date(),
    })
    .returning()

  return created
}

export async function update(_env: Env, taskId: string, input: UpdateTaskInput) {
  const db = getDatabase()
  const [updated] = await db
    .update(schema.tasks)
    .set({
      ...input,
      updated_at: new Date(),
    })
    .where(eq(schema.tasks.id, taskId))
    .returning()

  return updated
}

export async function remove(_env: Env, taskId: string) {
  const db = getDatabase()
  await db.delete(schema.tasks).where(eq(schema.tasks.id, taskId))
}
