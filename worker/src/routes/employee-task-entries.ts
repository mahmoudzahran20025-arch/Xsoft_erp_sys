/**
 * Employee Task Entries Routes
 */

import { Router } from '../router'
import { Env } from '../types/env'
import { successResponse, createdResponse, ErrorResponses } from '../utils/response'
import { AuthenticatedRequest, requirePermission, auditLog } from '../middleware'
import * as entryService from '../services/employee-task-entries'

export function registerEmployeeTaskEntryRoutes(router: Router): void {
  router.get('/api/employee-task-entries', requirePermission('payroll.read')(async (request: AuthenticatedRequest, env: Env) => {
    try {
      const url = new URL(request.url)
      const filters: entryService.EmployeeTaskEntryFilters = {
        employee_id: url.searchParams.get('employee_id') || undefined,
        task_definition_id: url.searchParams.get('task_definition_id') || undefined,
        branch_id: url.searchParams.get('branch_id') || undefined,
        page: url.searchParams.get('page') ? Number(url.searchParams.get('page')) : undefined,
        limit: url.searchParams.get('limit') ? Number(url.searchParams.get('limit')) : undefined,
      }
      const entries = await entryService.list(env, filters)
      return successResponse(entries)
    } catch (error) {
      console.error('Error listing employee task entries:', error)
      return ErrorResponses.internalError('Failed to list entries')
    }
  }))

  router.post(
    '/api/employee-task-entries',
    requirePermission('payroll.write')(
      auditLog('employee_task_entry', 'create')(async (request: AuthenticatedRequest, env: Env) => {
        try {
          const body: any = await request.json()
          if (!body?.employee_id || !body?.task_definition_id || body?.task_value === undefined || !body?.branch_id || !body?.timestamp) {
            return ErrorResponses.badRequest('employee_id, task_definition_id, task_value, branch_id, timestamp are required')
          }

          const created = await entryService.create(env, {
            employee_id: body.employee_id,
            task_definition_id: body.task_definition_id,
            task_value: Number(body.task_value),
            branch_id: body.branch_id,
            timestamp: new Date(body.timestamp),
            created_by: request.userId!,
          })
          return createdResponse(created)
        } catch (error) {
          console.error('Error creating employee task entry:', error)
          if (error instanceof Error) {
            return ErrorResponses.badRequest(error.message)
          }
          return ErrorResponses.internalError('Failed to create entry')
        }
      })
    )
  )
}
