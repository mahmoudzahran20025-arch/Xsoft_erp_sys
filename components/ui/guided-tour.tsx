'use client'

import { useState, useEffect } from 'react'
import { X } from 'lucide-react'
import { Button } from './button'
import { cn } from '@/lib/utils'

/**
 * Guided tour component for first-time users
 * Requirements: 30.3, 30.4, 30.10
 */

export interface TourStep {
  target: string // CSS selector
  title: string
  content: string
  placement?: 'top' | 'bottom' | 'left' | 'right'
}

interface GuidedTourProps {
  steps: TourStep[]
  tourId: string // Unique ID for tracking if user has seen this tour
  onComplete?: () => void
  onSkip?: () => void
}

export function GuidedTour({ steps, tourId, onComplete, onSkip }: GuidedTourProps) {
  const [currentStep, setCurrentStep] = useState(0)
  const [isVisible, setIsVisible] = useState(false)
  const [position, setPosition] = useState({ top: 0, left: 0 })

  useEffect(() => {
    // Check if user has already seen this tour
    const hasSeenTour = localStorage.getItem(`tour-${tourId}-completed`)
    if (!hasSeenTour) {
      setIsVisible(true)
    }
  }, [tourId])

  useEffect(() => {
    if (!isVisible || !steps[currentStep]) return

    const targetElement = document.querySelector(steps[currentStep].target)
    if (targetElement) {
      const rect = targetElement.getBoundingClientRect()
      const placement = steps[currentStep].placement || 'bottom'

      let top = 0
      let left = 0

      switch (placement) {
        case 'top':
          top = rect.top - 10
          left = rect.left + rect.width / 2
          break
        case 'bottom':
          top = rect.bottom + 10
          left = rect.left + rect.width / 2
          break
        case 'left':
          top = rect.top + rect.height / 2
          left = rect.left - 10
          break
        case 'right':
          top = rect.top + rect.height / 2
          left = rect.right + 10
          break
      }

      setPosition({ top, left })

      // Highlight the target element
      targetElement.classList.add('ring-2', 'ring-primary', 'ring-offset-2')

      return () => {
        targetElement.classList.remove('ring-2', 'ring-primary', 'ring-offset-2')
      }
    }
  }, [currentStep, isVisible, steps])

  const handleNext = () => {
    if (currentStep < steps.length - 1) {
      setCurrentStep(currentStep + 1)
    } else {
      handleComplete()
    }
  }

  const handlePrevious = () => {
    if (currentStep > 0) {
      setCurrentStep(currentStep - 1)
    }
  }

  const handleComplete = () => {
    localStorage.setItem(`tour-${tourId}-completed`, 'true')
    setIsVisible(false)
    onComplete?.()
  }

  const handleSkip = () => {
    localStorage.setItem(`tour-${tourId}-completed`, 'true')
    setIsVisible(false)
    onSkip?.()
  }

  if (!isVisible || !steps[currentStep]) return null

  return (
    <>
      {/* Overlay */}
      <div
        className="fixed inset-0 bg-black/50 z-40"
        onClick={handleSkip}
        aria-hidden="true"
      />

      {/* Tour tooltip */}
      <div
        className={cn(
          'fixed z-50 bg-card border rounded-lg shadow-lg p-4',
          'max-w-sm w-full'
        )}
        style={{
          top: `${position.top}px`,
          left: `${position.left}px`,
          transform: 'translate(-50%, 0)',
        }}
        role="dialog"
        aria-labelledby="tour-title"
        aria-describedby="tour-content"
      >
        <div className="flex items-start justify-between mb-2">
          <h3 id="tour-title" className="font-semibold">
            {steps[currentStep].title}
          </h3>
          <Button
            variant="ghost"
            size="icon"
            onClick={handleSkip}
            className="h-6 w-6 -mt-1 -mr-1"
            aria-label="Close tour"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </Button>
        </div>

        <p id="tour-content" className="text-sm text-muted-foreground mb-4">
          {steps[currentStep].content}
        </p>

        <div className="flex items-center justify-between">
          <span className="text-xs text-muted-foreground">
            {currentStep + 1} of {steps.length}
          </span>

          <div className="flex gap-2">
            {currentStep > 0 && (
              <Button variant="outline" size="sm" onClick={handlePrevious}>
                Previous
              </Button>
            )}
            <Button size="sm" onClick={handleNext}>
              {currentStep < steps.length - 1 ? 'Next' : 'Finish'}
            </Button>
          </div>
        </div>
      </div>
    </>
  )
}

/**
 * Hook to check if user has seen a tour
 * Requirements: 30.10
 */
export function useHasSeenTour(tourId: string): [boolean, () => void] {
  const [hasSeen, setHasSeen] = useState(true)

  useEffect(() => {
    const seen = localStorage.getItem(`tour-${tourId}-completed`)
    setHasSeen(!!seen)
  }, [tourId])

  const markAsSeen = () => {
    localStorage.setItem(`tour-${tourId}-completed`, 'true')
    setHasSeen(true)
  }

  return [hasSeen, markAsSeen]
}
