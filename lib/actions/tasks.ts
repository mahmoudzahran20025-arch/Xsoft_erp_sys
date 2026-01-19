'use server'

import { db } from '@/lib/db'
import { tasks, users, notifications } from '@/db/schema'
import { eq, and, desc, or } from 'drizzle-orm'
import { revalidatePath } from 'next/cache'
import { auth } from '@clerk/nextjs/server'
import { taskSchema } from '@/lib/validation/schemas'
import type { NewTask, Task } from '@/db/schema'
import { createAuditLog } from './audit'
import { isTaskOverdue } from '@/lib/utils/task-utils'

/**
 * Get current user from Clerk
 */
async function getCurrentUser() {
  const { userId } = await auth()
  if (!userId) {
    throw new Error('Unauthorized')
  }

  const user = await db.query.users.findFirst({
    where: eq(users.clerk_id, userId),
  })

  if (!user) {
    throw new Error('User not found')
  }

  return user
}

/**
 * Create notification for task assignment
 * Requirements: 10.10
 */
async function createTaskNotification(
  assignedUserId: string,
  taskId: string,
  taskTitle: string,
  action: 'created' | 'updated'
) {
  await db.insert(notifications).values({
    user_id: assignedUserId,
    notification_type: 'task_assigned',
    title: `Task ${action}: ${taskTitle}`,
    message: `You have been assigned a task: ${taskTitle}`,
    related_entity_type: 'task',
    related_entity_id: taskId,
  })
}

/**
 * Get all tasks with optional filters
 * Requirements: 10.1
 */
export async function getTasks(filters?: {
  branch_id?: string
  assigned_to?: string
  status?: 'pending' | 'in_progress' | 'completed' | 'cancelled'
  priority?: 'low' | 'medium' | 'high'
  overdue?: boolean
}) {
  try {
    let query = db
      .select({
        task: tasks,
        assignedUser: {
          id: users.id,
          full_name: users.full_name,
          email: users.email,
        },
      })
      .from(tasks)
      .leftJoin(users, eq(tasks.assigned_to, users.id))
      .orderBy(desc(tasks.created_at))

    // Apply filters
    const conditions = []
    
    if (filters?.branch_id) {
      conditions.push(eq(tasks.branch_id, filters.branch_id))
    }
    
    if (filters?.assigned_to) {
      conditions.push(eq(tasks.assigned_to, filters.assigned_to))
    }
    
    if (filters?.status) {
      conditions.push(eq(tasks.status, filters.status))
    }
    
    if (filters?.priority) {
      conditions.push(eq(tasks.priority, filters.priority))
    }

    if (conditions.length > 0) {
      query = query.where(and(...conditions)) as any
    }

    const results = await query

    // Filter overdue tasks if requested
    if (filters?.overdue) {
      return results.filter(({ task }) => isTaskOverdue(task))
    }

    return results
  } catch (error) {
    console.error('Error fetching tasks:', error)
    throw new Error('Failed to fetch tasks')
  }
}

/**
 * Get task by ID
 * Requirements: 10.1
 */
export async function getTaskById(taskId: string) {
  try {
    const result = await db
      .select({
        task: tasks,
        assignedUser: {
          id: users.id,
          full_name: users.full_name,
          email: users.email,
        },
        createdByUser: {
          id: users.id,
          full_name: users.full_name,
          email: users.email,
        },
      })
      .from(tasks)
      .leftJoin(users, eq(tasks.assigned_to, users.id))
      .leftJoin(users, eq(tasks.created_by, users.id))
      .where(eq(tasks.id, taskId))
      .limit(1)

    if (result.length === 0) {
      throw new Error('Task not found')
    }

    return result[0]
  } catch (error) {
    console.error('Error fetching task:', error)
    throw new Error('Failed to fetch task')
  }
}

/**
 * Create a new task
 * Requirements: 10.1, 10.2, 10.4, 10.10
 */
export async function createTask(data: {
  title: string
  description: string
  assigned_to: string
  branch_id: string
  due_date: Date
  priority?: 'low' | 'medium' | 'high'
  notes?: string
}) {
  try {
    const user = await getCurrentUser()

    // Validate input
    const validated = taskSchema.parse(data)

    // Create task with default status 'pending'
    // Requirements: 10.4
    const newTask: NewTask = {
      ...validated,
      status: 'pending',
      created_by: user.id,
    }

    const [task] = await db.insert(tasks).values(newTask).returning()

    // Create audit log
    await createAuditLog(user.id, 'create', 'task', task.id, {
      new_value: task,
    })

    // Create notification for assigned user
    // Requirements: 10.10
    await createTaskNotification(
      validated.assigned_to,
      task.id,
      validated.title,
      'created'
    )

    revalidatePath('/dashboard/tasks')

    return { success: true, task }
  } catch (error) {
    console.error('Error creating task:', error)
    throw new Error('Failed to create task')
  }
}

/**
 * Update task
 * Requirements: 10.1, 10.7, 10.8, 10.10
 */
export async function updateTask(
  taskId: string,
  data: Partial<{
    title: string
    description: string
    assigned_to: string
    branch_id: string
    due_date: Date
    priority: 'low' | 'medium' | 'high'
    status: 'pending' | 'in_progress' | 'completed' | 'cancelled'
    notes: string
  }>
) {
  try {
    const user = await getCurrentUser()

    // Get existing task
    const [existingTask] = await db
      .select()
      .from(tasks)
      .where(eq(tasks.id, taskId))
      .limit(1)

    if (!existingTask) {
      throw new Error('Task not found')
    }

    // Check if user is allowed to update (assigned user or creator)
    // Requirements: 10.7
    if (
      existingTask.assigned_to !== user.id &&
      existingTask.created_by !== user.id &&
      user.role !== 'Admin' &&
      user.role !== 'Manager'
    ) {
      throw new Error('Unauthorized to update this task')
    }

    // If status is changing to completed, set completed_at timestamp
    // Requirements: 10.8
    const updateData: any = { ...data, updated_at: new Date() }
    
    if (data.status === 'completed' && existingTask.status !== 'completed') {
      updateData.completed_at = new Date()
    }

    // Update task
    const [updatedTask] = await db
      .update(tasks)
      .set(updateData)
      .where(eq(tasks.id, taskId))
      .returning()

    // Create audit log
    await createAuditLog(user.id, 'update', 'task', taskId, {
      old_value: existingTask,
      new_value: updatedTask,
    })

    // Create notification if assigned user changed
    // Requirements: 10.10
    if (data.assigned_to && data.assigned_to !== existingTask.assigned_to) {
      await createTaskNotification(
        data.assigned_to,
        taskId,
        updatedTask.title,
        'updated'
      )
    }

    revalidatePath('/dashboard/tasks')

    return { success: true, task: updatedTask }
  } catch (error) {
    console.error('Error updating task:', error)
    throw new Error('Failed to update task')
  }
}

/**
 * Update task status
 * Requirements: 10.3, 10.7, 10.8
 */
export async function updateTaskStatus(
  taskId: string,
  status: 'pending' | 'in_progress' | 'completed' | 'cancelled'
) {
  try {
    const user = await getCurrentUser()

    // Get existing task
    const [existingTask] = await db
      .select()
      .from(tasks)
      .where(eq(tasks.id, taskId))
      .limit(1)

    if (!existingTask) {
      throw new Error('Task not found')
    }

    // Check if user is allowed to update status (assigned user)
    // Requirements: 10.7
    if (
      existingTask.assigned_to !== user.id &&
      user.role !== 'Admin' &&
      user.role !== 'Manager'
    ) {
      throw new Error('Unauthorized to update this task status')
    }

    // Prepare update data
    const updateData: any = {
      status,
      updated_at: new Date(),
    }

    // If status is changing to completed, set completed_at timestamp
    // Requirements: 10.8
    if (status === 'completed' && existingTask.status !== 'completed') {
      updateData.completed_at = new Date()
    }

    // Update task status
    const [updatedTask] = await db
      .update(tasks)
      .set(updateData)
      .where(eq(tasks.id, taskId))
      .returning()

    // Create audit log
    await createAuditLog(user.id, 'update', 'task', taskId, {
      old_value: { status: existingTask.status },
      new_value: { status },
    })

    revalidatePath('/dashboard/tasks')

    return { success: true, task: updatedTask }
  } catch (error) {
    console.error('Error updating task status:', error)
    throw new Error('Failed to update task status')
  }
}

/**
 * Delete task
 * Requirements: 10.1
 */
export async function deleteTask(taskId: string) {
  try {
    const user = await getCurrentUser()

    // Get existing task
    const [existingTask] = await db
      .select()
      .from(tasks)
      .where(eq(tasks.id, taskId))
      .limit(1)

    if (!existingTask) {
      throw new Error('Task not found')
    }

    // Only creator, admin, or manager can delete
    if (
      existingTask.created_by !== user.id &&
      user.role !== 'Admin' &&
      user.role !== 'Manager'
    ) {
      throw new Error('Unauthorized to delete this task')
    }

    // Delete task
    await db.delete(tasks).where(eq(tasks.id, taskId))

    // Create audit log
    await createAuditLog(user.id, 'delete', 'task', taskId, {
      old_value: existingTask,
      new_value: null,
    })

    revalidatePath('/dashboard/tasks')

    return { success: true }
  } catch (error) {
    console.error('Error deleting task:', error)
    throw new Error('Failed to delete task')
  }
}

/**
 * Get overdue tasks count for current user
 * Requirements: 10.6
 */
export async function getOverdueTasksCount() {
  try {
    const user = await getCurrentUser()

    const userTasks = await db
      .select()
      .from(tasks)
      .where(
        and(
          eq(tasks.assigned_to, user.id),
          or(eq(tasks.status, 'pending'), eq(tasks.status, 'in_progress'))
        )
      )

    const overdueTasks = userTasks.filter((task) => isTaskOverdue(task))

    return overdueTasks.length
  } catch (error) {
    console.error('Error getting overdue tasks count:', error)
    return 0
  }
}
