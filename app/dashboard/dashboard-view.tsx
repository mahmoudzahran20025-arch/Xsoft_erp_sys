'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { KPICard } from '@/components/ui/kpi-card'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import {
  Package,
  TrendingDown,
  CheckCircle,
  Users,
  ClipboardList,
  Plus,
  FileText,
  ShoppingCart,
  DollarSign,
  AlertTriangle,
} from 'lucide-react'
import { getReportSummary } from '@/lib/actions/reports'
import { getAuditLogs } from '@/lib/actions/audit'
import { getTasks } from '@/lib/actions/tasks'
import { format, formatDistanceToNow } from 'date-fns'
import { toast } from 'sonner'

interface DashboardKPIs {
  total_inventory_value: number
  average_variance_percentage: number
  low_stock_items: number
  critical_variances: number
  total_revenue: number
  total_profit: number
}

interface ActivityItem {
  id: string
  user_id: string
  action: string
  entity_type: string
  entity_id: string
  created_at: number
  description: string
}

export function DashboardView() {
  const router = useRouter()
  const [kpis, setKpis] = useState<DashboardKPIs | null>(null)
  const [activities, setActivities] = useState<ActivityItem[]>([])
  const [pendingTasks, setPendingTasks] = useState(0)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    loadDashboardData()
  }, [])

  const loadDashboardData = async () => {
    setLoading(true)
    try {
      // Load KPIs
      const summaryResult = await getReportSummary({
        date_from: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000), // Last 30 days
        date_to: new Date(),
      })

      if (summaryResult.success) {
        setKpis(summaryResult.data)
      }

      // Load recent activities
      const auditResult = await getAuditLogs({ limit: 10 })
      if (auditResult.success) {
        const formattedActivities = auditResult.data.map((log) => ({
          id: log.id,
          user_id: log.user_id,
          action: log.action,
          entity_type: log.entity_type,
          entity_id: log.entity_id,
          created_at: log.created_at,
          description: formatActivityDescription(log),
        }))
        setActivities(formattedActivities)
      }

      // Load pending tasks count
      const tasksResult = await getTasks({ status: 'pending' })
      if (tasksResult.success) {
        setPendingTasks(tasksResult.data.length)
      }
    } catch (error) {
      console.error('Error loading dashboard data:', error)
      toast.error('Failed to load dashboard data')
    } finally {
      setLoading(false)
    }
  }

  const formatActivityDescription = (log: any): string => {
    const actionMap: Record<string, string> = {
      create: 'created',
      update: 'updated',
      delete: 'deleted',
      approve: 'approved',
      post: 'posted',
    }

    const action = actionMap[log.action] || log.action
    const entityType = log.entity_type.replace('_', ' ')

    return `${action} ${entityType}`
  }

  const getActivityIcon = (entityType: string) => {
    switch (entityType) {
      case 'sale':
        return <ShoppingCart className="h-4 w-4" />
      case 'document':
        return <FileText className="h-4 w-4" />
      case 'inventory_movement':
        return <Package className="h-4 w-4" />
      case 'cash_shift':
        return <DollarSign className="h-4 w-4" />
      case 'task':
        return <ClipboardList className="h-4 w-4" />
      default:
        return <FileText className="h-4 w-4" />
    }
  }

  const handleActivityClick = (activity: ActivityItem) => {
    // Navigate to the relevant page based on entity type
    const routes: Record<string, string> = {
      sale: '/dashboard/sales',
      document: '/dashboard/documents',
      inventory_movement: '/dashboard/inventory',
      cash_shift: '/dashboard/shifts',
      task: '/dashboard/tasks',
      product: '/dashboard/products',
      branch: '/dashboard/branches',
    }

    const route = routes[activity.entity_type]
    if (route) {
      router.push(route)
    }
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold">Dashboard</h1>
        <p className="text-muted-foreground">
          Overview of your inventory and operations
        </p>
      </div>

      {/* KPI Cards */}
      <section aria-labelledby="kpi-heading">
        <h2 id="kpi-heading" className="sr-only">Key Performance Indicators</h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <KPICard
            title="Total Inventory Value"
            value={kpis?.total_inventory_value || 0}
            icon={Package}
            format="currency"
            loading={loading}
            onClick={() => router.push('/dashboard/inventory')}
            colorClass="text-blue-600"
          />

          <KPICard
            title="Average Variance"
            value={kpis?.average_variance_percentage || 0}
            icon={TrendingDown}
            format="percentage"
            trend={
              (kpis?.average_variance_percentage || 0) > 5
                ? 'down'
                : (kpis?.average_variance_percentage || 0) > 2
                ? 'neutral'
                : 'up'
            }
            loading={loading}
            onClick={() => router.push('/dashboard/inventory/variance-report')}
            colorClass={
              (kpis?.average_variance_percentage || 0) > 5
                ? 'text-red-600'
                : (kpis?.average_variance_percentage || 0) > 2
                ? 'text-yellow-600'
                : 'text-green-600'
            }
          />

          <KPICard
            title="Low Stock Items"
            value={kpis?.low_stock_items || 0}
            icon={AlertTriangle}
            format="number"
            loading={loading}
            onClick={() => router.push('/dashboard/inventory')}
            colorClass={
              (kpis?.low_stock_items || 0) > 0 ? 'text-orange-600' : 'text-green-600'
            }
          />

          <KPICard
            title="Pending Tasks"
            value={pendingTasks}
            icon={ClipboardList}
            format="number"
            loading={loading}
            onClick={() => router.push('/dashboard/tasks')}
            colorClass="text-purple-600"
          />
        </div>
      </section>

      {/* Secondary KPIs */}
      <section aria-labelledby="secondary-kpi-heading">
        <h2 id="secondary-kpi-heading" className="sr-only">Additional Metrics</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <KPICard
            title="Total Revenue (30 days)"
            value={kpis?.total_revenue || 0}
            icon={DollarSign}
            format="currency"
            trend="up"
            loading={loading}
            onClick={() => router.push('/dashboard/reports/sales')}
            colorClass="text-green-600"
          />

          <KPICard
            title="Critical Variances"
            value={kpis?.critical_variances || 0}
            icon={AlertTriangle}
            format="number"
            loading={loading}
            onClick={() => router.push('/dashboard/inventory/variance-report')}
            colorClass={
              (kpis?.critical_variances || 0) > 0 ? 'text-red-600' : 'text-green-600'
            }
          />
        </div>
      </section>

      {/* Quick Actions and Activity Timeline */}
      <div className="grid gap-6 lg:grid-cols-2">
        {/* Quick Actions */}
        <section aria-labelledby="quick-actions-heading">
          <Card>
            <CardHeader>
              <CardTitle id="quick-actions-heading">Quick Actions</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid gap-3" role="list">
                <Button
                  variant="outline"
                  className="justify-start"
                  onClick={() => router.push('/dashboard/pos')}
                  aria-label="Create a new sale"
                >
                  <ShoppingCart className="mr-2 h-4 w-4" aria-hidden="true" />
                  New Sale
                </Button>
                <Button
                  variant="outline"
                  className="justify-start"
                  onClick={() => router.push('/dashboard/documents/new')}
                  aria-label="Create a new document"
                >
                  <FileText className="mr-2 h-4 w-4" aria-hidden="true" />
                  Create Document
                </Button>
                <Button
                  variant="outline"
                  className="justify-start"
                  onClick={() => router.push('/dashboard/inventory/snapshots')}
                  aria-label="Perform daily inventory count"
                >
                  <Package className="mr-2 h-4 w-4" aria-hidden="true" />
                  Daily Inventory Count
                </Button>
                <Button
                  variant="outline"
                  className="justify-start"
                  onClick={() => router.push('/dashboard/products/new')}
                  aria-label="Add a new product"
                >
                  <Plus className="mr-2 h-4 w-4" aria-hidden="true" />
                  Add Product
                </Button>
              </div>
            </CardContent>
          </Card>
        </section>

        {/* Activity Timeline */}
        <section aria-labelledby="activity-heading">
          <Card>
            <CardHeader>
              <CardTitle id="activity-heading">Recent Activity</CardTitle>
            </CardHeader>
            <CardContent>
              {loading ? (
                <div className="space-y-3" aria-label="Loading recent activity">
                  {[...Array(5)].map((_, i) => (
                    <div key={i} className="flex items-start gap-3 animate-pulse">
                      <div className="h-8 w-8 rounded-full bg-gray-200" />
                      <div className="flex-1 space-y-2">
                        <div className="h-4 w-3/4 rounded bg-gray-200" />
                        <div className="h-3 w-1/2 rounded bg-gray-200" />
                      </div>
                    </div>
                  ))}
                </div>
              ) : activities.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground" role="status">
                  No recent activity
                </div>
              ) : (
                <ScrollArea className="h-[300px]">
                  <div className="space-y-4" role="list" aria-label="Recent activity list">
                    {activities.map((activity) => (
                      <div
                        key={activity.id}
                        className="flex items-start gap-3 cursor-pointer hover:bg-muted/50 p-2 rounded-lg transition-colors"
                        onClick={() => handleActivityClick(activity)}
                        role="listitem"
                        tabIndex={0}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault()
                            handleActivityClick(activity)
                          }
                        }}
                        aria-label={`${activity.description}, ${
                          new Date(activity.created_at).getTime() >
                          Date.now() - 24 * 60 * 60 * 1000
                            ? formatDistanceToNow(new Date(activity.created_at), {
                                addSuffix: true,
                              })
                            : format(new Date(activity.created_at), 'PPp')
                        }`}
                      >
                        <Avatar className="h-8 w-8">
                          <AvatarFallback className="bg-primary/10">
                            {getActivityIcon(activity.entity_type)}
                          </AvatarFallback>
                        </Avatar>
                        <div className="flex-1 space-y-1">
                          <p className="text-sm font-medium leading-none">
                            {activity.description}
                          </p>
                          <p className="text-xs text-muted-foreground">
                            {new Date(activity.created_at).getTime() >
                            Date.now() - 24 * 60 * 60 * 1000
                              ? formatDistanceToNow(new Date(activity.created_at), {
                                  addSuffix: true,
                                })
                              : format(new Date(activity.created_at), 'PPp')}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                </ScrollArea>
              )}
            </CardContent>
          </Card>
        </section>
      </div>
    </div>
  )
}
