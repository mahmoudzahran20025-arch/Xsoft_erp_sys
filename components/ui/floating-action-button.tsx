'use client'

import * as React from 'react'
import { LucideIcon } from 'lucide-react'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'

export interface FABAction {
  label: string
  icon: LucideIcon
  onClick: () => void
  variant?: 'default' | 'destructive' | 'outline' | 'secondary' | 'ghost'
}

interface FloatingActionButtonProps {
  icon: LucideIcon
  onClick?: () => void
  actions?: FABAction[]
  className?: string
  position?: 'bottom-right' | 'bottom-left' | 'bottom-center'
}

export function FloatingActionButton({
  icon: Icon,
  onClick,
  actions,
  className,
  position = 'bottom-right',
}: FloatingActionButtonProps) {
  const positionClasses = {
    'bottom-right': 'bottom-6 right-6',
    'bottom-left': 'bottom-6 left-6',
    'bottom-center': 'bottom-6 left-1/2 -translate-x-1/2',
  }

  // If there are multiple actions, show a dropdown menu
  if (actions && actions.length > 0) {
    return (
      <div
        className={cn(
          'fixed z-50 lg:hidden',
          positionClasses[position],
          className
        )}
      >
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button
              size="lg"
              className="h-14 w-14 rounded-full shadow-lg hover:shadow-xl transition-shadow touch-manipulation"
            >
              <Icon className="h-6 w-6" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-48">
            {actions.map((action, index) => {
              const ActionIcon = action.icon
              return (
                <DropdownMenuItem
                  key={index}
                  onClick={action.onClick}
                  className="cursor-pointer"
                >
                  <ActionIcon className="mr-2 h-4 w-4" />
                  {action.label}
                </DropdownMenuItem>
              )
            })}
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    )
  }

  // Single action FAB
  return (
    <Button
      size="lg"
      onClick={onClick}
      className={cn(
        'fixed z-50 h-14 w-14 rounded-full shadow-lg hover:shadow-xl transition-shadow touch-manipulation lg:hidden',
        positionClasses[position],
        className
      )}
    >
      <Icon className="h-6 w-6" />
    </Button>
  )
}
