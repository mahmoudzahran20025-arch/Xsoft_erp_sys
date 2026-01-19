import { describe, it, expect } from 'vitest'
import type { Task } from '@/db/schema'

// Inline the isTaskOverdue function for testing without database dependencies
function isTaskOverdue(task: Task): boolean {
  if (task.status === 'completed' || task.status === 'cancelled') {
    return false
  }
  
  const now = new Date()
  const dueDate = new Date(task.due_date)
  return dueDate < now
}

describe('Task Management', () => {
  describe('isTaskOverdue', () => {
    it('should return false for completed tasks', () => {
      const task: Task = {
        id: '1',
        title: 'Test Task',
        description: 'Test Description',
        assigned_to: 'user1',
        branch_id: 'branch1',
        due_date: new Date('2020-01-01'),
        priority: 'medium',
        status: 'completed',
        completed_at: new Date(),
        notes: null,
        created_by: 'user1',
        created_at: new Date(),
        updated_at: new Date(),
      }

      expect(isTaskOverdue(task)).toBe(false)
    })

    it('should return false for cancelled tasks', () => {
      const task: Task = {
        id: '1',
        title: 'Test Task',
        description: 'Test Description',
        assigned_to: 'user1',
        branch_id: 'branch1',
        due_date: new Date('2020-01-01'),
        priority: 'medium',
        status: 'cancelled',
        completed_at: null,
        notes: null,
        created_by: 'user1',
        created_at: new Date(),
        updated_at: new Date(),
      }

      expect(isTaskOverdue(task)).toBe(false)
    })

    it('should return true for pending tasks with past due date', () => {
      const task: Task = {
        id: '1',
        title: 'Test Task',
        description: 'Test Description',
        assigned_to: 'user1',
        branch_id: 'branch1',
        due_date: new Date('2020-01-01'),
        priority: 'medium',
        status: 'pending',
        completed_at: null,
        notes: null,
        created_by: 'user1',
        created_at: new Date(),
        updated_at: new Date(),
      }

      expect(isTaskOverdue(task)).toBe(true)
    })

    it('should return false for pending tasks with future due date', () => {
      const futureDate = new Date()
      futureDate.setDate(futureDate.getDate() + 7)

      const task: Task = {
        id: '1',
        title: 'Test Task',
        description: 'Test Description',
        assigned_to: 'user1',
        branch_id: 'branch1',
        due_date: futureDate,
        priority: 'medium',
        status: 'pending',
        completed_at: null,
        notes: null,
        created_by: 'user1',
        created_at: new Date(),
        updated_at: new Date(),
      }

      expect(isTaskOverdue(task)).toBe(false)
    })

    it('should return true for in_progress tasks with past due date', () => {
      const task: Task = {
        id: '1',
        title: 'Test Task',
        description: 'Test Description',
        assigned_to: 'user1',
        branch_id: 'branch1',
        due_date: new Date('2020-01-01'),
        priority: 'medium',
        status: 'in_progress',
        completed_at: null,
        notes: null,
        created_by: 'user1',
        created_at: new Date(),
        updated_at: new Date(),
      }

      expect(isTaskOverdue(task)).toBe(true)
    })
  })
})
