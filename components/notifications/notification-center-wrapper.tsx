import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { NotificationCenter, type Notification } from '@/components/ui/notification-center'
import {
  getUserNotifications,
  markNotificationAsRead,
  markAllNotificationsAsRead,
  clearAllNotifications,
} from '@/lib/actions/notifications'
import { useCurrentUser } from '@/lib/hooks/use-auth'

/**
 * NotificationCenterWrapper - Fetches and manages real notifications
 * Requirements: 39.1-39.10
 */
export function NotificationCenterWrapper() {
  const { user, isLoaded } = useCurrentUser()
  const router = useRouter()
  const [notifications, setNotifications] = useState<Notification[]>([])
  const [loading, setLoading] = useState(true)

  // Fetch notifications on mount and periodically
  useEffect(() => {
    if (!isLoaded || !user) return

    const fetchNotifications = async () => {
      const result = await getUserNotifications(user.id)
      if (result && result.success && result.data) {
        setNotifications(result.data as Notification[])
      }
      setLoading(false)
    }

    fetchNotifications()

    // Poll for new notifications every 30 seconds
    const interval = setInterval(fetchNotifications, 30000)

    return () => clearInterval(interval)
  }, [user, isLoaded])

  const handleNotificationClick = async (notification: Notification) => {
    // Mark as read
    if (!notification.is_read) {
      await markNotificationAsRead(notification.id)
      setNotifications((prev) =>
        prev.map((n) =>
          n.id === notification.id ? { ...n, is_read: true, read_at: new Date() } : n
        )
      )
    }

    // Navigate to related entity
    if (notification.related_entity_type && notification.related_entity_id) {
      const routes: Record<string, string> = {
        snapshot: `/dashboard/inventory/snapshots`,
        product: `/dashboard/products`,
        document: `/dashboard/documents/${notification.related_entity_id}`,
        shift: `/dashboard/shifts/${notification.related_entity_id}`,
        task: `/dashboard/tasks`,
      }

      const route = routes[notification.related_entity_type]
      if (route) {
        router.push(route)
      }
    }
  }

  const handleMarkAsRead = async (notificationId: string) => {
    await markNotificationAsRead(notificationId)
    setNotifications((prev) =>
      prev.map((n) =>
        n.id === notificationId ? { ...n, is_read: true, read_at: new Date() } : n
      )
    )
  }

  const handleMarkAllAsRead = async () => {
    if (!user) return

    await markAllNotificationsAsRead(user.id)
    setNotifications((prev) =>
      prev.map((n) => ({ ...n, is_read: true, read_at: new Date() }))
    )
  }

  const handleClearAll = async () => {
    if (!user) return

    await clearAllNotifications(user.id)
    setNotifications([])
  }

  if (loading) {
    return null // Or a loading skeleton
  }

  return (
    <NotificationCenter
      notifications={notifications}
      onNotificationClick={handleNotificationClick}
      onMarkAsRead={handleMarkAsRead}
      onMarkAllAsRead={handleMarkAllAsRead}
      onClearAll={handleClearAll}
    />
  )
}
