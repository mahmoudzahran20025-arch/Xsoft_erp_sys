'use client'

import * as React from 'react'
import { Bell, Check, X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { ScrollArea } from '@/components/ui/scroll-area'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { cn } from '@/lib/utils'
import { formatDistanceToNow } from 'date-fns'

export interface Notification {
  id: string
  notification_type: 'approval_required' | 'variance_alert' | 'low_stock' | 'task_assigned' | 'shift_variance'
  title: string
  message: string
  is_read: boolean
  created_at: string | Date
  related_entity_type?: string
  related_entity_id?: string
}

interface NotificationCenterProps {
  notifications?: Notification[]
  onNotificationClick?: (notification: Notification) => void
  onMarkAsRead?: (notificationId: string) => void
  onMarkAllAsRead?: () => void
  onClearAll?: () => void
}

export function NotificationCenter({
  notifications = [],
  onNotificationClick,
  onMarkAsRead,
  onMarkAllAsRead,
  onClearAll,
}: NotificationCenterProps) {
  const unreadCount = notifications.filter((n) => !n.is_read).length

  const getNotificationIcon = (type: Notification['notification_type']) => {
    switch (type) {
      case 'approval_required':
        return '📋'
      case 'variance_alert':
        return '⚠️'
      case 'low_stock':
        return '📦'
      case 'task_assigned':
        return '✅'
      case 'shift_variance':
        return '💰'
      default:
        return '🔔'
    }
  }

  const getNotificationColor = (type: Notification['notification_type']) => {
    switch (type) {
      case 'approval_required':
        return 'text-blue-600'
      case 'variance_alert':
        return 'text-yellow-600'
      case 'low_stock':
        return 'text-red-600'
      case 'task_assigned':
        return 'text-green-600'
      case 'shift_variance':
        return 'text-orange-600'
      default:
        return 'text-gray-600'
    }
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon" className="relative">
          <Bell className="h-5 w-5" />
          {unreadCount > 0 && (
            <Badge
              variant="destructive"
              className="absolute -right-1 -top-1 h-5 w-5 rounded-full p-0 text-xs"
            >
              {unreadCount > 9 ? '9+' : unreadCount}
            </Badge>
          )}
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-80">
        <DropdownMenuLabel className="flex items-center justify-between">
          <span>Notifications</span>
          {unreadCount > 0 && (
            <Badge variant="secondary" className="ml-2">
              {unreadCount} new
            </Badge>
          )}
        </DropdownMenuLabel>
        <DropdownMenuSeparator />

        {notifications.length === 0 ? (
          <div className="py-8 text-center text-sm text-muted-foreground">
            No notifications
          </div>
        ) : (
          <>
            <ScrollArea className="h-[400px]">
              {notifications.map((notification) => (
                <NotificationItem
                  key={notification.id}
                  notification={notification}
                  onClick={() => {
                    onNotificationClick?.(notification)
                    if (!notification.is_read) {
                      onMarkAsRead?.(notification.id)
                    }
                  }}
                  onMarkAsRead={() => onMarkAsRead?.(notification.id)}
                  getIcon={getNotificationIcon}
                  getColor={getNotificationColor}
                />
              ))}
            </ScrollArea>

            <DropdownMenuSeparator />

            <div className="flex gap-2 p-2">
              {unreadCount > 0 && (
                <Button
                  variant="outline"
                  size="sm"
                  className="flex-1"
                  onClick={onMarkAllAsRead}
                >
                  <Check className="mr-2 h-4 w-4" />
                  Mark all read
                </Button>
              )}
              {notifications.length > 0 && (
                <Button
                  variant="outline"
                  size="sm"
                  className="flex-1"
                  onClick={onClearAll}
                >
                  <X className="mr-2 h-4 w-4" />
                  Clear all
                </Button>
              )}
            </div>
          </>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

interface NotificationItemProps {
  notification: Notification
  onClick: () => void
  onMarkAsRead: () => void
  getIcon: (type: Notification['notification_type']) => string
  getColor: (type: Notification['notification_type']) => string
}

function NotificationItem({
  notification,
  onClick,
  getIcon,
}: NotificationItemProps) {
  return (
    <div
      className={cn(
        'flex cursor-pointer gap-3 border-b p-3 transition-colors hover:bg-accent',
        !notification.is_read && 'bg-blue-50/50'
      )}
      onClick={onClick}
    >
      <div className="flex-shrink-0 text-2xl">
        {getIcon(notification.notification_type)}
      </div>
      <div className="flex-1 space-y-1">
        <div className="flex items-start justify-between gap-2">
          <p className="text-sm font-medium leading-none">
            {notification.title}
          </p>
          {!notification.is_read && (
            <div className="h-2 w-2 rounded-full bg-blue-600" />
          )}
        </div>
        <p className="text-sm text-muted-foreground line-clamp-2">
          {notification.message}
        </p>
        <p className="text-xs text-muted-foreground">
          {formatDistanceToNow(new Date(notification.created_at), {
            addSuffix: true,
          })}
        </p>
      </div>
    </div>
  )
}

// Notification Badge Component (for use in header)
interface NotificationBadgeProps {
  count: number
  onClick?: () => void
}

export function NotificationBadge({ count, onClick }: NotificationBadgeProps) {
  return (
    <Button
      variant="ghost"
      size="icon"
      className="relative"
      onClick={onClick}
    >
      <Bell className="h-5 w-5" />
      {count > 0 && (
        <Badge
          variant="destructive"
          className="absolute -right-1 -top-1 h-5 w-5 rounded-full p-0 text-xs"
        >
          {count > 9 ? '9+' : count}
        </Badge>
      )}
    </Button>
  )
}
