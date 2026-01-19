'use client'

import * as React from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { MoreVertical } from 'lucide-react'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { cn } from '@/lib/utils'

export interface MobileCardAction {
  label: string
  icon?: React.ComponentType<{ className?: string }>
  onClick: () => void
  variant?: 'default' | 'destructive'
}

export interface MobileCardField {
  label: string
  value: React.ReactNode
  className?: string
}

interface MobileCardProps {
  title: string
  subtitle?: string
  fields: MobileCardField[]
  actions?: MobileCardAction[]
  onClick?: () => void
  className?: string
}

export function MobileCard({
  title,
  subtitle,
  fields,
  actions,
  onClick,
  className,
}: MobileCardProps) {
  return (
    <Card
      className={cn(
        'cursor-pointer hover:shadow-md transition-shadow touch-manipulation',
        className
      )}
      onClick={onClick}
    >
      <CardHeader className="pb-3">
        <div className="flex items-start justify-between">
          <div className="flex-1">
            <CardTitle className="text-base">{title}</CardTitle>
            {subtitle && (
              <p className="text-sm text-muted-foreground mt-1">{subtitle}</p>
            )}
          </div>
          {actions && actions.length > 0 && (
            <DropdownMenu>
              <DropdownMenuTrigger asChild onClick={(e) => e.stopPropagation()}>
                <Button variant="ghost" size="icon" className="h-8 w-8">
                  <MoreVertical className="h-4 w-4" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                {actions.map((action, index) => {
                  const Icon = action.icon
                  return (
                    <DropdownMenuItem
                      key={index}
                      onClick={(e) => {
                        e.stopPropagation()
                        action.onClick()
                      }}
                      className={cn(
                        action.variant === 'destructive' &&
                          'text-destructive focus:text-destructive'
                      )}
                    >
                      {Icon && <Icon className="mr-2 h-4 w-4" />}
                      {action.label}
                    </DropdownMenuItem>
                  )
                })}
              </DropdownMenuContent>
            </DropdownMenu>
          )}
        </div>
      </CardHeader>
      <CardContent className="space-y-2">
        {fields.map((field, index) => (
          <div key={index} className="flex justify-between items-center">
            <span className="text-sm text-muted-foreground">{field.label}</span>
            <span className={cn('text-sm font-medium', field.className)}>
              {field.value}
            </span>
          </div>
        ))}
      </CardContent>
    </Card>
  )
}

interface MobileCardGridProps {
  children: React.ReactNode
  className?: string
}

export function MobileCardGrid({ children, className }: MobileCardGridProps) {
  return (
    <div className={cn('grid gap-4 sm:grid-cols-2 lg:hidden', className)}>
      {children}
    </div>
  )
}
