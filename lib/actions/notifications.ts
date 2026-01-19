'use server'

import { db } from '@/lib/db'
import { notifications } from '@/db/schema'
import { eq, and, desc } from 'drizzle-orm'
import { notificationSchema } from '@/lib/validation/schemas'
import { auth } from '@clerk/nextjs/server'
import { revalidatePath } from 'next/cache'

/**
 * Notification Actions
 * Requirements: 11.1, 11.2, 11.3, 11.4, 11.9
 */

export type NotificationType =
  | 'approval_required'
  | 'variance_alert'
  | 'low_stock'
  | 'task_assigned'
  | 'shift_variance'

export interface CreateNotificationInput {
  user_id: string
  notification_type: NotificationType
  title: string
  message: string
  related_entity_type?: string
  related_entity_id?: string
}

/**
 * Create a new notification
 * Requirements: 11.1, 11.2
 */
export async function createNotification(input: CreateNotificationInput) {
  try {
    // Validate input
    const validated = notificationSchema.parse(input)

    // Create notification with is_read defaulting to false (Requirement 11.2)
    const [notification] = await db
      .insert(notifications)
      .values({
        ...validated,
        is_read: false,
        created_at: new Date(),
      })
      .returning()

    revalidatePath('/dashboard')

    return {
      success: true,
      data: notification,
    }
  } catch (error) {
    console.error('Error creating notification:', error)
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to create notification',
    }
  }
}

/**
 * Get all notifications for a user
 * Requirements: 11.1, 11.10
 */
export async function getUserNotifications(userId: string) {
  try {
    const userNotifications = await db
      .select()
      .from(notifications)
      .where(eq(notifications.user_id, userId))
      .orderBy(desc(notifications.created_at))

    return {
      success: true,
      data: userNotifications,
    }
  } catch (error) {
    console.error('Error fetching notifications:', error)
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to fetch notifications',
      data: [],
    }
  }
}

/**
 * Get unread notification count for a user
 * Requirements: 11.10
 */
export async function getUnreadNotificationCount(userId: string) {
  try {
    const unreadNotifications = await db
      .select()
      .from(notifications)
      .where(
        and(
          eq(notifications.user_id, userId),
          eq(notifications.is_read, false)
        )
      )

    return {
      success: true,
      count: unreadNotifications.length,
    }
  } catch (error) {
    console.error('Error fetching unread count:', error)
    return {
      success: false,
      count: 0,
    }
  }
}

/**
 * Mark a notification as read
 * Requirements: 11.4
 */
export async function markNotificationAsRead(notificationId: string) {
  try {
    const { userId } = await auth()
    if (!userId) {
      return {
        success: false,
        error: 'Unauthorized',
      }
    }

    // Update notification to mark as read with timestamp (Requirement 11.4)
    const [updated] = await db
      .update(notifications)
      .set({
        is_read: true,
        read_at: new Date(),
      })
      .where(eq(notifications.id, notificationId))
      .returning()

    revalidatePath('/dashboard')

    return {
      success: true,
      data: updated,
    }
  } catch (error) {
    console.error('Error marking notification as read:', error)
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to mark notification as read',
    }
  }
}

/**
 * Mark all notifications as read for a user
 * Requirements: 11.9
 */
export async function markAllNotificationsAsRead(userId: string) {
  try {
    const { userId: authUserId } = await auth()
    if (!authUserId) {
      return {
        success: false,
        error: 'Unauthorized',
      }
    }

    // Update all unread notifications for the user
    await db
      .update(notifications)
      .set({
        is_read: true,
        read_at: new Date(),
      })
      .where(
        and(
          eq(notifications.user_id, userId),
          eq(notifications.is_read, false)
        )
      )

    revalidatePath('/dashboard')

    return {
      success: true,
      message: 'All notifications marked as read',
    }
  } catch (error) {
    console.error('Error marking all notifications as read:', error)
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to mark all notifications as read',
    }
  }
}

/**
 * Delete a notification
 */
export async function deleteNotification(notificationId: string) {
  try {
    const { userId } = await auth()
    if (!userId) {
      return {
        success: false,
        error: 'Unauthorized',
      }
    }

    await db
      .delete(notifications)
      .where(eq(notifications.id, notificationId))

    revalidatePath('/dashboard')

    return {
      success: true,
      message: 'Notification deleted',
    }
  } catch (error) {
    console.error('Error deleting notification:', error)
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to delete notification',
    }
  }
}

/**
 * Clear all notifications for a user
 */
export async function clearAllNotifications(userId: string) {
  try {
    const { userId: authUserId } = await auth()
    if (!authUserId) {
      return {
        success: false,
        error: 'Unauthorized',
      }
    }

    await db
      .delete(notifications)
      .where(eq(notifications.user_id, userId))

    revalidatePath('/dashboard')

    return {
      success: true,
      message: 'All notifications cleared',
    }
  } catch (error) {
    console.error('Error clearing notifications:', error)
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to clear notifications',
    }
  }
}
