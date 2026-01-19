'use client'

import * as React from 'react'
import { LucideIcon, TrendingUp, TrendingDown, Minus } from 'lucide-react'
import { cn } from '@/lib/utils'
import { Card, CardContent } from '@/components/ui/card'

type TrendDirection = 'up' | 'down' | 'neutral'
type ValueFormat = 'currency' | 'number' | 'percentage'

interface KPICardProps {
  title: string
  value: number
  icon: LucideIcon
  format?: ValueFormat
  trend?: TrendDirection
  trendPercentage?: number
  loading?: boolean
  onClick?: () => void
  className?: string
  colorClass?: string
}

export function KPICard({
  title,
  value,
  icon: Icon,
  format = 'number',
  trend,
  trendPercentage,
  loading = false,
  onClick,
  className,
  colorClass,
}: KPICardProps) {
  const [displayValue, setDisplayValue] = React.useState(0)

  // Animated counter effect
  React.useEffect(() => {
    if (loading) return

    const duration = 1000 // 1 second
    const steps = 60
    const increment = value / steps
    let current = 0

    const timer = setInterval(() => {
      current += increment
      if (current >= value) {
        setDisplayValue(value)
        clearInterval(timer)
      } else {
        setDisplayValue(current)
      }
    }, duration / steps)

    return () => clearInterval(timer)
  }, [value, loading])

  const formatValue = (val: number): string => {
    switch (format) {
      case 'currency':
        return new Intl.NumberFormat('en-US', {
          style: 'currency',
          currency: 'USD',
          minimumFractionDigits: 0,
          maximumFractionDigits: 0,
        }).format(val)
      case 'percentage':
        return `${val.toFixed(1)}%`
      case 'number':
      default:
        return new Intl.NumberFormat('en-US', {
          minimumFractionDigits: 0,
          maximumFractionDigits: 0,
        }).format(val)
    }
  }

  const getTrendIcon = () => {
    switch (trend) {
      case 'up':
        return <TrendingUp className="h-4 w-4" />
      case 'down':
        return <TrendingDown className="h-4 w-4" />
      case 'neutral':
        return <Minus className="h-4 w-4" />
      default:
        return null
    }
  }

  const getTrendColor = () => {
    switch (trend) {
      case 'up':
        return 'text-green-600'
      case 'down':
        return 'text-red-600'
      case 'neutral':
        return 'text-gray-600'
      default:
        return ''
    }
  }

  if (loading) {
    return (
      <Card className={cn('overflow-hidden', className)}>
        <CardContent className="p-6">
          <div className="animate-pulse space-y-3">
            <div className="h-4 w-24 rounded bg-gray-200" />
            <div className="h-8 w-32 rounded bg-gray-200" />
            <div className="h-3 w-16 rounded bg-gray-200" />
          </div>
        </CardContent>
      </Card>
    )
  }

  return (
    <Card
      className={cn(
        'overflow-hidden transition-all hover:shadow-md',
        onClick && 'cursor-pointer',
        className
      )}
      onClick={onClick}
    >
      <CardContent className="p-6">
        <div className="flex items-start justify-between">
          <div className="space-y-2">
            <p className="text-sm font-medium text-muted-foreground">{title}</p>
            <p
              className={cn(
                'text-3xl font-bold',
                colorClass || 'text-foreground'
              )}
            >
              {formatValue(displayValue)}
            </p>
            {trend && trendPercentage !== undefined && (
              <div className={cn('flex items-center gap-1 text-sm', getTrendColor())}>
                {getTrendIcon()}
                <span>{Math.abs(trendPercentage).toFixed(1)}%</span>
              </div>
            )}
          </div>
          <div
            className={cn(
              'rounded-full p-3',
              colorClass
                ? `bg-${colorClass.split('-')[1]}-100`
                : 'bg-primary/10'
            )}
          >
            <Icon
              className={cn(
                'h-6 w-6',
                colorClass || 'text-primary'
              )}
            />
          </div>
        </div>
      </CardContent>
    </Card>
  )
}

// Loading skeleton for KPI Card
export function KPICardSkeleton({ className }: { className?: string }) {
  return (
    <Card className={cn('overflow-hidden', className)}>
      <CardContent className="p-6">
        <div className="animate-pulse space-y-3">
          <div className="h-4 w-24 rounded bg-gray-200" />
          <div className="h-8 w-32 rounded bg-gray-200" />
          <div className="h-3 w-16 rounded bg-gray-200" />
        </div>
      </CardContent>
    </Card>
  )
}
