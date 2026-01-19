'use client'

import * as React from 'react'
import { cn } from '@/lib/utils'

export interface SwipeAction {
  label: string
  icon: React.ComponentType<{ className?: string }>
  onClick: () => void
  color: 'red' | 'blue' | 'green' | 'yellow'
}

interface SwipeableCardProps {
  children: React.ReactNode
  leftActions?: SwipeAction[]
  rightActions?: SwipeAction[]
  className?: string
  threshold?: number
}

const colorClasses = {
  red: 'bg-red-500 text-white',
  blue: 'bg-blue-500 text-white',
  green: 'bg-green-500 text-white',
  yellow: 'bg-yellow-500 text-white',
}

export function SwipeableCard({
  children,
  leftActions = [],
  rightActions = [],
  className,
  threshold = 80,
}: SwipeableCardProps) {
  const [swipeDistance, setSwipeDistance] = React.useState(0)
  const [startX, setStartX] = React.useState(0)
  const [isSwiping, setIsSwiping] = React.useState(false)
  const cardRef = React.useRef<HTMLDivElement>(null)

  const handleTouchStart = (e: React.TouchEvent) => {
    setStartX(e.touches[0].clientX)
    setIsSwiping(true)
  }

  const handleTouchMove = (e: React.TouchEvent) => {
    if (!isSwiping) return

    const currentX = e.touches[0].clientX
    const distance = currentX - startX

    // Limit swipe distance
    const maxDistance = 150
    setSwipeDistance(Math.max(-maxDistance, Math.min(maxDistance, distance)))
  }

  const handleTouchEnd = () => {
    // If swiped past threshold, trigger action
    if (Math.abs(swipeDistance) >= threshold) {
      if (swipeDistance > 0 && leftActions.length > 0) {
        leftActions[0].onClick()
      } else if (swipeDistance < 0 && rightActions.length > 0) {
        rightActions[0].onClick()
      }
    }

    // Reset
    setSwipeDistance(0)
    setStartX(0)
    setIsSwiping(false)
  }

  return (
    <div className="relative overflow-hidden lg:overflow-visible">
      {/* Left actions */}
      {leftActions.length > 0 && (
        <div
          className="absolute left-0 top-0 bottom-0 flex items-center justify-start pl-4 lg:hidden"
          style={{
            width: `${Math.max(0, swipeDistance)}px`,
          }}
        >
          {leftActions.map((action, index) => {
            const Icon = action.icon
            return (
              <div
                key={index}
                className={cn(
                  'flex items-center gap-2 px-4 py-2 rounded-lg transition-opacity',
                  colorClasses[action.color],
                  swipeDistance < threshold && 'opacity-50'
                )}
              >
                <Icon className="h-5 w-5" />
                <span className="text-sm font-medium">{action.label}</span>
              </div>
            )
          })}
        </div>
      )}

      {/* Right actions */}
      {rightActions.length > 0 && (
        <div
          className="absolute right-0 top-0 bottom-0 flex items-center justify-end pr-4 lg:hidden"
          style={{
            width: `${Math.max(0, -swipeDistance)}px`,
          }}
        >
          {rightActions.map((action, index) => {
            const Icon = action.icon
            return (
              <div
                key={index}
                className={cn(
                  'flex items-center gap-2 px-4 py-2 rounded-lg transition-opacity',
                  colorClasses[action.color],
                  -swipeDistance < threshold && 'opacity-50'
                )}
              >
                <Icon className="h-5 w-5" />
                <span className="text-sm font-medium">{action.label}</span>
              </div>
            )
          })}
        </div>
      )}

      {/* Card content */}
      <div
        ref={cardRef}
        className={cn(
          'relative bg-background transition-transform touch-manipulation',
          className
        )}
        style={{
          transform: `translateX(${swipeDistance}px)`,
        }}
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
      >
        {children}
      </div>
    </div>
  )
}
