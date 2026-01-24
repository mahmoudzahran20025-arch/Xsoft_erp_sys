/**
 * Task Routes (Operational Tasks)
 */

import { Router } from '../router'
import { Env } from '../types/env'
import { successResponse, createdResponse, noContentResponse, ErrorResponses } from '../utils/response'
import { AuthenticatedRequest, requirePermission, auditLog } from '../middleware'
import * as taskService from '../services/tasks'

export function registerTaskRoutes(router: Router): void {
  router.get('/api/tasks', requirePermission('tasks.read')(async (request: AuthenticatedRequest, env: Env) => {
    try {
      const url = new URL(request.url)
      const filters: taskService.TaskFilters = {
        assigned_to: url.searchParams.get('assigned_to') || undefined,
        status: (url.searchParams.get('status') as taskService.TaskFilters['status']) || undefined,
        priority: (url.searchParams.get('priority') as taskService.TaskFilters['priority']) || undefined,
        branch_id: url.searchParams.get('branch_id') || undefined,
        page: url.searchParams.get('page') ? Number(url.searchParams.get('page')) : undefined,
        limit: url.searchParams.get('limit') ? Number(url.searchParams.get('limit')) : undefined,
      }
      const result = await taskService.list(env, filters)
      return successResponse(result.data, result.meta, result.aggregations)
    } catch (error) {
      console.error('Error listing tasks:', error)
      return ErrorResponses.internalError('Failed to list tasks')
    }
  }))

  router.get('/api/tasks/:id', requirePermission('tasks.read')(async (_request: AuthenticatedRequest, env: Env, params?: Record<string, string>) => {
    try {
      const task = await taskService.get(env, params!.id)
      if (!task) {
        return ErrorResponses.notFound('Task')
      }
      return successResponse(task)
    } catch (error) {
      console.error('Error fetching task:', error)
      return ErrorResponses.internalError('Failed to fetch task')
    }
  }))

  router.post(
    '/api/tasks',
    requirePermission('tasks.write')(
      auditLog('task', 'create')(async (request: AuthenticatedRequest, env: Env) => {
        try {
          const body: any = await request.json()

          // Check for Broadcast Mode (Multi-Branch)
          if (Array.isArray(body.branch_ids) && body.branch_ids.length > 0) {
            if (!body.title || !body.assigned_to || !body.due_date) {
              return ErrorResponses.badRequest('title, assigned_to, and due_date are required for broadcast')
            }
            const result = await taskService.broadcast(env, {
              title: body.title,
              description: body.description || '',
              assigned_to: body.assigned_to,
              branch_ids: body.branch_ids,
              status: body.status,
              priority: body.priority,
              due_date: new Date(body.due_date),
              created_by: request.userId!,
            })
            return successResponse(result)
          }

          // Single Branch Mode
          if (!body?.title || !body?.branch_id || !body?.assigned_to || !body?.due_date) {
            return ErrorResponses.badRequest('title, branch_id, assigned_to, and due_date are required')
          }
          const created = await taskService.create(env, {
            title: body.title,
            description: body.description || '', // Default to empty string if missing (assuming not strictly required by UI but required by DB)
            assigned_to: body.assigned_to,
            branch_id: body.branch_id,
            status: body.status,
            priority: body.priority,
            due_date: new Date(body.due_date),
            created_by: request.userId!,
          })
          return createdResponse(created)
        } catch (error) {
          console.error('Error creating task:', error)
          if (error instanceof Error) {
            return ErrorResponses.badRequest(error.message)
          }
          return ErrorResponses.internalError('Failed to create task')
        }
      })
    )
  )

  router.put(
    '/api/tasks/:id',
    requirePermission('tasks.write')(
      auditLog('task', 'update')(async (request: AuthenticatedRequest, env: Env, params?: Record<string, string>) => {
        try {
          const body: any = await request.json()
          const updated = await taskService.update(env, params!.id, {
            title: body.title,
            description: body.description,
            assigned_to: body.assigned_to,
            branch_id: body.branch_id,
            status: body.status,
            priority: body.priority,
            due_date: body.due_date ? new Date(body.due_date) : undefined,
            completed_at: body.completed_at ? new Date(body.completed_at) : undefined,
          })
          return successResponse(updated)
        } catch (error) {
          console.error('Error updating task:', error)
          if (error instanceof Error) {
            return ErrorResponses.badRequest(error.message)
          }
          return ErrorResponses.internalError('Failed to update task')
        }
      })
    )
  )

  router.delete(
    '/api/tasks/:id',
    requirePermission('tasks.write')(
      auditLog('task', 'delete')(async (_request: AuthenticatedRequest, env: Env, params?: Record<string, string>) => {
        try {
          await taskService.remove(env, params!.id)
          return noContentResponse()
        } catch (error) {
          console.error('Error deleting task:', error)
          if (error instanceof Error) {
            return ErrorResponses.badRequest(error.message)
          }
          return ErrorResponses.internalError('Failed to delete task')
        }
      })
    )
  )
}
