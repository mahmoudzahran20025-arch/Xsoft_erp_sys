/**
 * Task Utility Functions
 * 
 * Non-server-action utility functions for task management
 */

import type { Task } from '@/lib/actions/tasks'

/**
 * Check if task is overdue
 * Requirements: 10.6
 */
export function isTaskOverdue(task: Task): boolean {
  if (task.status === 'completed' || task.status === 'cancelled') {
    return false
  }

  if (!task.due_date) {
    return false
  }
  
  const now = new Date()
  const dueDate = new Date(task.due_date)
  return dueDate < now
}

/**
 * Get task priority color
 */
export function getTaskPriorityColor(priority: Task['priority']): string {
  switch (priority) {
    case 'high':
      return 'text-red-600'
    case 'medium':
      return 'text-yellow-600'
    case 'low':
      return 'text-green-600'
    default:
      return 'text-gray-600'
  }
}

/**
 * Get task status color
 */
export function getTaskStatusColor(status: Task['status']): string {
  switch (status) {
    case 'completed':
      return 'text-green-600'
    case 'in_progress':
      return 'text-blue-600'
    case 'pending':
      return 'text-yellow-600'
    case 'cancelled':
      return 'text-gray-600'
    default:
      return 'text-gray-600'
  }
}
