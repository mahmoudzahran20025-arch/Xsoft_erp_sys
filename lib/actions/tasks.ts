'use server'

import { api } from '@/lib/api-client'
import { revalidatePath } from 'next/cache'

// ============================================================================
// Types
// ============================================================================

export interface Task {
  id: string
  title: string
  description?: string
  assigned_to?: string | null
  assigned_by: string
  branch_id: string
  status: 'pending' | 'in_progress' | 'completed' | 'cancelled'
  priority: 'low' | 'medium' | 'high' | 'urgent'
  due_date?: string
  completed_at?: string
  created_at: string
  updated_at: string
  // Gamification fields - points system
  task_type?: 'daily' | 'one_time' | 'recurring'
  task_value?: number              // النقاط المتاحة للمهمة (الافتراضي 70)
  actual_points_earned?: number    // النقاط المكتسبة فعلياً
  completion_rate?: number         // نسبة الإنجاز (0-100%)
  // UI helper fields (from joins)
  assigned_to_name?: string
  created_by_name?: string
  branch_name?: string
}

/**
 * Update task status
 */
export async function updateTaskStatus(
  taskId: string,
  status: Task['status']
): Promise<{ success: boolean; data?: Task; error?: string }> {
  return updateTask(taskId, { status })
}

export interface CreateTaskData {
  title: string
  description?: string
  assigned_to?: string
  branch_id: string
  priority?: 'low' | 'medium' | 'high' | 'urgent'
  due_date?: string
  task_value?: number  // نقاط المهمة (الافتراضي 70)
}

export interface UpdateTaskData {
  title?: string
  description?: string
  assigned_to?: string
  branch_id?: string
  status?: 'pending' | 'in_progress' | 'completed' | 'cancelled'
  priority?: 'low' | 'medium' | 'high' | 'urgent'
  due_date?: string
}

export interface TaskFilters {
  assigned_to?: string
  status?: 'pending' | 'in_progress' | 'completed' | 'cancelled'
  priority?: 'low' | 'medium' | 'high' | 'urgent'
  date_from?: Date
  date_to?: Date
  page?: number
  limit?: number
}

// ============================================================================
// Task Functions
// ============================================================================

/**
 * Get tasks with filters
 */
export async function getTasks(
  filters: TaskFilters = {}
): Promise<{ success: boolean; data?: Task[]; meta?: any; aggregations?: any; error?: string }> {
  try {
    const params = new URLSearchParams()
    if (filters.assigned_to) params.set('assigned_to', filters.assigned_to)
    if (filters.status) params.set('status', filters.status)
    if (filters.priority) params.set('priority', filters.priority)
    if (filters.page) params.set('page', String(filters.page))
    if (filters.limit) params.set('limit', String(filters.limit))

    const query = params.toString()
    const response = await api.get(`/api/tasks${query ? `?${query}` : ''}`)

    if (!response.success) {
      throw new Error(response.error?.message || 'Failed to fetch tasks')
    }

    return { success: true, data: response.data, meta: response.meta, aggregations: response.aggregations }
  } catch (error) {
    console.error('Error fetching tasks:', error)
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to fetch tasks',
    }
  }
}

/**
 * Get task by ID
 */
export async function getTaskById(
  taskId: string
): Promise<{ success: boolean; data?: Task; error?: string }> {
  try {
    const response = await api.get(`/api/tasks/${taskId}`)

    if (!response.success) {
      throw new Error(response.error?.message || 'Failed to fetch task')
    }

    return { success: true, data: response.data }
  } catch (error) {
    console.error('Error fetching task:', error)
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to fetch task',
    }
  }
}

/**
 * Create new task
 */
export async function createTask(
  data: CreateTaskData
): Promise<{ success: boolean; data?: Task; error?: string }> {
  try {
    const response = await api.post('/api/tasks', data)

    if (!response.success) {
      throw new Error(response.error?.message || 'Failed to create task')
    }

    revalidatePath('/dashboard/tasks')

    return { success: true, data: response.data }
  } catch (error) {
    console.error('Error creating task:', error)
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to create task',
    }
  }
}

/**
 * Update task
 */
export async function updateTask(
  taskId: string,
  data: UpdateTaskData
): Promise<{ success: boolean; data?: Task; error?: string }> {
  try {
    const response = await api.put(`/api/tasks/${taskId}`, data)

    if (!response.success) {
      throw new Error(response.error?.message || 'Failed to update task')
    }

    revalidatePath('/dashboard/tasks')

    return { success: true, data: response.data }
  } catch (error) {
    console.error('Error updating task:', error)
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to update task',
    }
  }
}

/**
 * Delete task
 */
export async function deleteTask(
  taskId: string
): Promise<{ success: boolean; error?: string }> {
  try {
    const response = await api.delete(`/api/tasks/${taskId}`)

    if (!response.success) {
      throw new Error(response.error?.message || 'Failed to delete task')
    }

    revalidatePath('/dashboard/tasks')

    return { success: true }
  } catch (error) {
    console.error('Error deleting task:', error)
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to delete task',
    }
  }
}
