/**
 * Employee Task Entries Service
 * 
 * Business logic for HR/payroll task entries.
 */

import { and, desc, eq, gte, lte } from 'drizzle-orm'
import { getDatabase, schema } from '../db'
import type { Env } from '../types/env'

export interface EmployeeTaskEntryFilters {
  employee_id?: string
  task_definition_id?: string
  branch_id?: string
  date_from?: Date
  date_to?: Date
  page?: number
  limit?: number
}

export interface CreateEmployeeTaskEntryInput {
  employee_id: string
  task_definition_id: string
  task_value: number
  branch_id: string
  timestamp: Date
  created_by: string
}

export async function list(_env: Env, filters: EmployeeTaskEntryFilters = {}) {
  const db = getDatabase()
  const conditions = []

  if (filters.employee_id) {
    conditions.push(eq(schema.employeeTaskEntries.employee_id, filters.employee_id))
  }
  if (filters.task_definition_id) {
    conditions.push(eq(schema.employeeTaskEntries.task_definition_id, filters.task_definition_id))
  }
  if (filters.branch_id) {
    conditions.push(eq(schema.employeeTaskEntries.branch_id, filters.branch_id))
  }
  if (filters.date_from) {
    conditions.push(gte(schema.employeeTaskEntries.timestamp, filters.date_from))
  }
  if (filters.date_to) {
    conditions.push(lte(schema.employeeTaskEntries.timestamp, filters.date_to))
  }

  const page = filters.page ?? 1
  const limit = filters.limit ?? 50
  const offset = (page - 1) * limit

  return db
    .select()
    .from(schema.employeeTaskEntries)
    .where(conditions.length > 0 ? and(...conditions) : undefined)
    .orderBy(desc(schema.employeeTaskEntries.timestamp))
    .limit(limit)
    .offset(offset)
    .all()
}

export async function create(_env: Env, input: CreateEmployeeTaskEntryInput) {
  const db = getDatabase()

  const [definition] = await db
    .select({ id: schema.taskDefinitions.id, default_rate: schema.taskDefinitions.default_rate })
    .from(schema.taskDefinitions)
    .where(eq(schema.taskDefinitions.id, input.task_definition_id))

  if (!definition) {
    throw new Error('Task definition not found')
  }

  const rate = Number(definition.default_rate)
  const taskValue = Number(input.task_value)
  const points = rate * taskValue

  const [created] = await db
    .insert(schema.employeeTaskEntries)
    .values({
      employee_id: input.employee_id,
      task_definition_id: input.task_definition_id,
      task_value: taskValue,
      rate,
      points,
      branch_id: input.branch_id,
      timestamp: input.timestamp,
      created_by: input.created_by,
      created_at: new Date(),
    })
    .returning()

  return created
}
