'use client'

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Clock, CheckCircle, AlertCircle, XCircle, Timer } from 'lucide-react'

interface AttendanceStatsProps {
  stats: {
    total_days: number
    present_days: number
    late_days: number
    half_days: number
    absent_days: number
    total_work_hours: number
    average_work_hours: number
  }
}

export function AttendanceStats({ stats }: AttendanceStatsProps) {
  const statCards = [
    {
      title: 'Total Days',
      value: stats.total_days,
      icon: Clock,
      color: 'text-blue-600',
      bgColor: 'bg-blue-50',
    },
    {
      title: 'Present',
      value: stats.present_days,
      icon: CheckCircle,
      color: 'text-green-600',
      bgColor: 'bg-green-50',
    },
    {
      title: 'Late',
      value: stats.late_days,
      icon: AlertCircle,
      color: 'text-yellow-600',
      bgColor: 'bg-yellow-50',
    },
    {
      title: 'Half Days',
      value: stats.half_days,
      icon: Timer,
      color: 'text-orange-600',
      bgColor: 'bg-orange-50',
    },
    {
      title: 'Absent',
      value: stats.absent_days,
      icon: XCircle,
      color: 'text-red-600',
      bgColor: 'bg-red-50',
    },
  ]

  return (
    <div className="space-y-4">
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-5">
        {statCards.map((stat) => {
          const Icon = stat.icon
          return (
            <Card key={stat.title}>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">{stat.title}</CardTitle>
                <div className={`p-2 rounded-lg ${stat.bgColor}`}>
                  <Icon className={`h-4 w-4 ${stat.color}`} />
                </div>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{stat.value}</div>
                {stat.title === 'Total Days' && stats.total_days > 0 && (
                  <p className="text-xs text-muted-foreground">
                    {((stats.present_days / stats.total_days) * 100).toFixed(1)}%
                    attendance rate
                  </p>
                )}
              </CardContent>
            </Card>
          )
        })}
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Total Work Hours</CardTitle>
            <CardDescription>Cumulative hours worked</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold">
              {stats.total_work_hours.toFixed(2)}
            </div>
            <p className="text-xs text-muted-foreground mt-1">hours</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Average Work Hours</CardTitle>
            <CardDescription>Per day average</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold">
              {stats.average_work_hours.toFixed(2)}
            </div>
            <p className="text-xs text-muted-foreground mt-1">hours/day</p>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
