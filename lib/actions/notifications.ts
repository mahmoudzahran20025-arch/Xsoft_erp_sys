'use server'

import { api } from '@/lib/api-client'
import { auth } from '@clerk/nextjs/server'
import { revalidatePath } from 'next/cache'

// ============================================================================
// Types
// ============================================================================

export interface Notification {
  id: string
  user_id: string
  title: string
  message: string
  type: 'info' | 'warning' | 'error' | 'success'
  read: boolean
  created_at: string
}

export interface CreateNotificationData {
  user_id: string
  title: string
  message: string
  type?: 'info' | 'warning' | 'error' | 'success'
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
    const { userId } = await auth()
    if (!userId) {
      return { success: false, error: 'Unauthorized' }
    }

    const response = await api.post('/api/notifications/create', {
      ...data,
    })

    if (!response.success) {
      throw new Error(response.error || 'Failed to create notification')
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
    const { userId: currentUserId } = await auth()
    if (!currentUserId) {
      return { success: false, error: 'Unauthorized' }
    }

    const targetUserId = userId || currentUserId

    const response = await api.get(`/api/notifications/user/${targetUserId}`)

    if (!response.success) {
      throw new Error(response.error || 'Failed to fetch notifications')
    }

    return { success: true, data: response.data }
  } catch (error) {
    console.error('Error fetching notifications:', error)
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to fetch notifications',
    }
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
      throw new Error(response.error || 'Failed to mark notification as read')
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
      throw new Error(response.error || 'Failed to mark all notifications as read')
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
      throw new Error(response.error || 'Failed to delete notification')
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
      throw new Error(response.error || 'Failed to clear all notifications')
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
