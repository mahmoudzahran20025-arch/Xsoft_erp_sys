'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { useUser } from '@clerk/nextjs'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Check, CheckCheck, Trash2, Bell, AlertCircle, Package, FileText, ClipboardCheck, DollarSign } from 'lucide-react'
import { formatDistanceToNow } from 'date-fns'
import {
  getUserNotifications,
  markNotificationAsRead,
  markAllNotificationsAsRead,
  deleteNotification,
  clearAllNotifications,
} from '@/lib/actions/notifications'
import { cn } from '@/lib/utils'

interface Notification {
  id: string
  user_id: string
  notification_type: 'approval_required' | 'variance_alert' | 'low_stock' | 'task_assigned' | 'shift_variance'
  title: string
  message: string
  related_entity_type: string | null
  related_entity_id: string | null
  is_read: boolean
  read_at: Date | null
  created_at: Date
}

/**
 * NotificationsView - Full page view for managing notifications
 * Requirements: 39.1-39.10
 */
export function NotificationsView() {
  const { user } = useUser()
  const router = useRouter()
  const [notifications, setNotifications] = useState<Notification[]>([])
  const [loading, setLoading] = useState(true)
  const [filter, setFilter] = useState<'all' | 'unread'>('all')

  useEffect(() => {
    if (!user) return

    const fetchNotifications = async () => {
      const result = await getUserNotifications(user.id)
      if (result.success && result.data) {
        setNotifications(result.data as Notification[])
      }
      setLoading(false)
    }

    fetchNotifications()
  }, [user])

  const filteredNotifications = notifications.filter((n) =>
    filter === 'all' ? true : !n.is_read
  )

  const unreadCount = notifications.filter((n) => !n.is_read).length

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

  const handleMarkAsRead = async (notificationId: string, e: React.MouseEvent) => {
    e.stopPropagation()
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

  const handleDelete = async (notificationId: string, e: React.MouseEvent) => {
    e.stopPropagation()
    await deleteNotification(notificationId)
    setNotifications((prev) => prev.filter((n) => n.id !== notificationId))
  }

  const handleClearAll = async () => {
    if (!user) return

    await clearAllNotifications(user.id)
    setNotifications([])
  }

  const getNotificationIcon = (type: Notification['notification_type']) => {
    switch (type) {
      case 'approval_required':
        return <FileText className="h-5 w-5 text-blue-600" />
      case 'variance_alert':
        return <AlertCircle className="h-5 w-5 text-yellow-600" />
      case 'low_stock':
        return <Package className="h-5 w-5 text-red-600" />
      case 'task_assigned':
        return <ClipboardCheck className="h-5 w-5 text-green-600" />
      case 'shift_variance':
        return <DollarSign className="h-5 w-5 text-orange-600" />
      default:
        return <Bell className="h-5 w-5 text-gray-600" />
    }
  }

  const getNotificationColor = (type: Notification['notification_type']) => {
    switch (type) {
      case 'approval_required':
        return 'bg-blue-50 border-blue-200'
      case 'variance_alert':
        return 'bg-yellow-50 border-yellow-200'
      case 'low_stock':
        return 'bg-red-50 border-red-200'
      case 'task_assigned':
        return 'bg-green-50 border-green-200'
      case 'shift_variance':
        return 'bg-orange-50 border-orange-200'
      default:
        return 'bg-gray-50 border-gray-200'
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="text-center">
          <Bell className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
          <p className="text-muted-foreground">Loading notifications...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Notifications</h1>
          <p className="text-muted-foreground">
            Stay updated with important events and alerts
          </p>
        </div>
        <div className="flex gap-2">
          {unreadCount > 0 && (
            <Button variant="outline" onClick={handleMarkAllAsRead}>
              <CheckCheck className="mr-2 h-4 w-4" />
              Mark all as read
            </Button>
          )}
          {notifications.length > 0 && (
            <Button variant="outline" onClick={handleClearAll}>
              <Trash2 className="mr-2 h-4 w-4" />
              Clear all
            </Button>
          )}
        </div>
      </div>

      <Tabs value={filter} onValueChange={(v) => setFilter(v as 'all' | 'unread')}>
        <TabsList>
          <TabsTrigger value="all">
            All ({notifications.length})
          </TabsTrigger>
          <TabsTrigger value="unread">
            Unread ({unreadCount})
          </TabsTrigger>
        </TabsList>

        <TabsContent value={filter} className="space-y-4 mt-6">
          {filteredNotifications.length === 0 ? (
            <Card>
              <CardContent className="flex flex-col items-center justify-center py-12">
                <Bell className="h-12 w-12 text-muted-foreground mb-4" />
                <p className="text-lg font-medium">No notifications</p>
                <p className="text-sm text-muted-foreground">
                  {filter === 'unread'
                    ? "You're all caught up!"
                    : 'Notifications will appear here'}
                </p>
              </CardContent>
            </Card>
          ) : (
            filteredNotifications.map((notification) => (
              <Card
                key={notification.id}
                className={cn(
                  'cursor-pointer transition-all hover:shadow-md',
                  !notification.is_read && getNotificationColor(notification.notification_type)
                )}
                onClick={() => handleNotificationClick(notification)}
              >
                <CardContent className="p-4">
                  <div className="flex items-start gap-4">
                    <div className="flex-shrink-0 mt-1">
                      {getNotificationIcon(notification.notification_type)}
                    </div>
                    <div className="flex-1 space-y-1">
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <p className="font-medium">{notification.title}</p>
                          {!notification.is_read && (
                            <Badge variant="default" className="h-5">
                              New
                            </Badge>
                          )}
                        </div>
                        <div className="flex items-center gap-2">
                          {!notification.is_read && (
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={(e) => handleMarkAsRead(notification.id, e)}
                            >
                              <Check className="h-4 w-4" />
                            </Button>
                          )}
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={(e) => handleDelete(notification.id, e)}
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </div>
                      <p className="text-sm text-muted-foreground">
                        {notification.message}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {formatDistanceToNow(new Date(notification.created_at), {
                          addSuffix: true,
                        })}
                      </p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))
          )}
        </TabsContent>
      </Tabs>
    </div>
  )
}
