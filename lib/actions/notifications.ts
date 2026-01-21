'use server'

import { api } from '@/lib/api-client'
import { auth } from '@clerk/nextjs/server'
import { revalidatePath } from 'next/cache'
import { shouldSkipAuth, DEV_MOCK_USER } from '@/lib/config'

// Auth helper that respects dev mode bypass
async function getServerUserId(): Promise<string | null> {
  if (shouldSkipAuth()) {
    return DEV_MOCK_USER.clerk_id
  }
  const { userId } = await auth()
  return userId
}

// ============================================================================
// Types
// ============================================================================

export interface Notification {
  id: string
  user_id: string
  title: string
  message: string
  notification_type: 'approval_required' | 'variance_alert' | 'low_stock' | 'task_assigned' | 'shift_variance'
  related_entity_type?: string
  related_entity_id?: string
  is_read: boolean
  read_at?: string
  created_at: string
}

export interface CreateNotificationData {
  user_id: string
  title: string
  message: string
  notification_type?: string
  related_entity_type?: string
  related_entity_id?: string
}

// ============================================================================
// Notification Functions
// ============================================================================

/**
 * Create notification for user
 */
export async function createNotification(
  data: CreateNotificationData
): Promise<{ success: boolean; data?: Notification; error?: string }> {
  try {
    const userId = await getServerUserId()
    if (!userId) {
      return { success: false, error: 'Unauthorized' }
    }

    const response = await api.post('/api/notifications/create', {
      ...data,
    })

    if (!response.success) {
      const errorMessage = typeof response.error === 'object'
        ? response.error.message
        : response.error || 'Failed to create notification'
      throw new Error(errorMessage)
    }

    revalidatePath('/dashboard/notifications')

    return { success: true, data: response.data }
  } catch (error) {
    console.error('Error creating notification:', error)
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to create notification',
    }
  }
}

/**
 * Get user notifications
 */
export async function getUserNotifications(
  userId?: string
): Promise<{ success: boolean; data?: Notification[]; error?: string }> {
  try {
    const currentUserId = await getServerUserId()
    if (!currentUserId) {
      return { success: true, data: [] } // Return empty for unauthenticated
    }

    const targetUserId = userId || currentUserId

    const response = await api.get(`/api/notifications/user/${targetUserId}`)

    if (!response.success) {
      // Gracefully return empty if route not found
      console.warn('Notifications route not available, returning empty')
      return { success: true, data: [] }
    }

    return { success: true, data: response.data }
  } catch (error) {
    // Gracefully return empty array instead of throwing
    console.warn('Notifications not available:', error instanceof Error ? error.message : 'Unknown error')
    return { success: true, data: [] }
  }
}

/**
 * Mark notification as read
 */
export async function markNotificationAsRead(
  notificationId: string
): Promise<{ success: boolean; error?: string }> {
  try {
    const { userId } = await auth()
    if (!userId) {
      return { success: false, error: 'Unauthorized' }
    }

    const response = await api.post(`/api/notifications/${notificationId}/read`)

    if (!response.success) {
      const errorMessage = typeof response.error === 'object'
        ? response.error.message
        : response.error || 'Failed to mark notification as read'
      throw new Error(errorMessage)
    }

    revalidatePath('/dashboard/notifications')

    return { success: true }
  } catch (error) {
    console.error('Error marking notification as read:', error)
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to mark notification as read',
    }
  }
}

/**
 * Mark all notifications as read for user
 */
export async function markAllNotificationsAsRead(
  userId?: string
): Promise<{ success: boolean; error?: string }> {
  try {
    const { userId: currentUserId } = await auth()
    if (!currentUserId) {
      return { success: false, error: 'Unauthorized' }
    }

    const targetUserId = userId || currentUserId

    const response = await api.post(`/api/notifications/user/${targetUserId}/read-all`)

    if (!response.success) {
      const errorMessage = typeof response.error === 'object'
        ? response.error.message
        : response.error || 'Failed to mark all notifications as read'
      throw new Error(errorMessage)
    }

    revalidatePath('/dashboard/notifications')

    return { success: true }
  } catch (error) {
    console.error('Error marking all notifications as read:', error)
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to mark all notifications as read',
    }
  }
}

/**
 * Delete notification
 */
export async function deleteNotification(
  notificationId: string
): Promise<{ success: boolean; error?: string }> {
  try {
    const { userId } = await auth()
    if (!userId) {
      return { success: false, error: 'Unauthorized' }
    }

    const response = await api.delete(`/api/notifications/${notificationId}`)

    if (!response.success) {
      const errorMessage = typeof response.error === 'object'
        ? response.error.message
        : response.error || 'Failed to delete notification'
      throw new Error(errorMessage)
    }

    revalidatePath('/dashboard/notifications')

    return { success: true }
  } catch (error) {
    console.error('Error deleting notification:', error)
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to delete notification',
    }
  }
}

/**
 * Clear all notifications for user
 */
export async function clearAllNotifications(
  userId?: string
): Promise<{ success: boolean; error?: string }> {
  try {
    const { userId: currentUserId } = await auth()
    if (!currentUserId) {
      return { success: false, error: 'Unauthorized' }
    }

    const targetUserId = userId || currentUserId

    const response = await api.delete(`/api/notifications/user/${targetUserId}/clear-all`)

    if (!response.success) {
      const errorMessage = typeof response.error === 'object'
        ? response.error.message
        : response.error || 'Failed to clear all notifications'
      throw new Error(errorMessage)
    }

    revalidatePath('/dashboard/notifications')

    return { success: true }
  } catch (error) {
    console.error('Error clearing all notifications:', error)
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to clear all notifications',
    }
  }
}
