'use client'

import { useState, useEffect } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { Badge } from '@/components/ui/badge'
import { format, formatDistanceToNow } from 'date-fns'
import { getAuditLogs } from '@/lib/actions/audit'
import {
  FileText,
  Package,
  ShoppingCart,
  Camera,
  CheckSquare,
  Clock,
  Building,
  User,
} from 'lucide-react'

/**
 * Audit Timeline Component
 * Requirements: 25.1-25.10
 * 
 * Displays recent activity in a timeline format with:
 * - User avatars
 * - Action descriptions
 * - Relative timestamps for recent activities
 * - Absolute timestamps for older activities
 * - Entity-specific icons
 */
export function AuditTimeline({ limit = 10 }: { limit?: number }) {
  const [activities, setActivities] = useState<any[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    loadActivities()
  }, [limit])

  async function loadActivities() {
    try {
      setLoading(true)
      const result = await getAuditLogs({}, limit, 0)
      setActivities(result.logs)
    } catch (error) {
      console.error('Failed to load activities:', error)
    } finally {
      setLoading(false)
    }
  }

  function getEntityIcon(entityType: string) {
    switch (entityType) {
      case 'document':
        return <FileText className="h-4 w-4" />
      case 'product':
        return <Package className="h-4 w-4" />
      case 'sale':
        return <ShoppingCart className="h-4 w-4" />
      case 'snapshot':
        return <Camera className="h-4 w-4" />
      case 'task':
        return <CheckSquare className="h-4 w-4" />
      case 'attendance':
        return <Clock className="h-4 w-4" />
      case 'branch':
        return <Building className="h-4 w-4" />
      case 'user':
        return <User className="h-4 w-4" />
      default:
        return <FileText className="h-4 w-4" />
    }
  }

  function getActionColor(action: string) {
    switch (action) {
      case 'create':
        return 'text-green-600 bg-green-50'
      case 'update':
        return 'text-blue-600 bg-blue-50'
      case 'delete':
        return 'text-red-600 bg-red-50'
      case 'approve':
        return 'text-purple-600 bg-purple-50'
      case 'post':
        return 'text-orange-600 bg-orange-50'
      default:
        return 'text-gray-600 bg-gray-50'
    }
  }

  function getActionDescription(log: any) {
    const action = log.action
    const entityType = log.entity_type
    const userName = log.user_name || 'Unknown user'

    switch (action) {
      case 'create':
        return `${userName} created a ${entityType}`
      case 'update':
        return `${userName} updated a ${entityType}`
      case 'delete':
        return `${userName} deleted a ${entityType}`
      case 'approve':
        return `${userName} approved a ${entityType}`
      case 'post':
        return `${userName} posted a ${entityType}`
      default:
        return `${userName} performed ${action} on ${entityType}`
    }
  }

  function formatTimestamp(date: Date | null) {
    if (!date) return 'Unknown time'

    const now = new Date()
    const diffInHours = (now.getTime() - new Date(date).getTime()) / (1000 * 60 * 60)

    // Use relative time for activities within last 24 hours
    if (diffInHours < 24) {
      return formatDistanceToNow(new Date(date), { addSuffix: true })
    }

    // Use absolute time for older activities
    return format(new Date(date), 'MMM dd, yyyy \'at\' h:mm a')
  }

  if (loading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Recent Activity</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-center py-8 text-muted-foreground">
            Loading activities...
          </div>
        </CardContent>
      </Card>
    )
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Recent Activity</CardTitle>
      </CardHeader>
      <CardContent>
        {activities.length === 0 ? (
          <div className="text-center py-8 text-muted-foreground">
            No recent activity
          </div>
        ) : (
          <div className="space-y-4">
            {activities.map((log) => (
              <div
                key={log.id}
                className="flex items-start gap-4 pb-4 border-b last:border-0 last:pb-0"
              >
                {/* Avatar */}
                <Avatar className="h-10 w-10">
                  <AvatarFallback className={getActionColor(log.action)}>
                    {getEntityIcon(log.entity_type)}
                  </AvatarFallback>
                </Avatar>

                {/* Content */}
                <div className="flex-1 space-y-1">
                  <p className="text-sm font-medium leading-none">
                    {getActionDescription(log)}
                  </p>
                  <p className="text-sm text-muted-foreground">
                    {formatTimestamp(log.created_at)}
                  </p>
                  <div className="flex items-center gap-2 mt-2">
                    <Badge variant="outline" className="text-xs capitalize">
                      {log.entity_type}
                    </Badge>
                    <Badge
                      variant="outline"
                      className={`text-xs ${getActionColor(log.action)}`}
                    >
                      {log.action}
                    </Badge>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  )
}
