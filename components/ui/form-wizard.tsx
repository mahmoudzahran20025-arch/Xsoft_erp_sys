'use client'

import * as React from 'react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { cn } from '@/lib/utils'
import { Check, ChevronLeft, ChevronRight } from 'lucide-react'
import { z } from 'zod'

export interface WizardStep {
  title: string
  description?: string
  component: React.ComponentType<any>
  validation?: z.ZodSchema
}

interface FormWizardProps {
  steps: WizardStep[]
  onComplete: (data: any) => void
  onCancel?: () => void
  className?: string
}

export function FormWizard({
  steps,
  onComplete,
  onCancel,
  className,
}: FormWizardProps) {
  const [currentStep, setCurrentStep] = React.useState(0)
  const [formData, setFormData] = React.useState<Record<string, any>>({})
  const [errors, setErrors] = React.useState<Record<string, string>>({})

  const isFirstStep = currentStep === 0
  const isLastStep = currentStep === steps.length - 1

  const handleNext = async () => {
    const step = steps[currentStep]

    // Validate current step if validation schema provided
    if (step.validation) {
      try {
        step.validation.parse(formData)
        setErrors({})
      } catch (err) {
        if (err instanceof z.ZodError) {
          const newErrors: Record<string, string> = {}
          err.errors.forEach((error) => {
            const path = error.path.join('.')
            newErrors[path] = error.message
          })
          setErrors(newErrors)
          return
        }
      }
    }

    if (isLastStep) {
      onComplete(formData)
    } else {
      setCurrentStep(currentStep + 1)
    }
  }

  const handlePrevious = () => {
    if (!isFirstStep) {
      setCurrentStep(currentStep - 1)
      setErrors({})
    }
  }

  const handleStepClick = (stepIndex: number) => {
    if (stepIndex < currentStep) {
      setCurrentStep(stepIndex)
      setErrors({})
    }
  }

  const updateFormData = (data: Record<string, any>) => {
    setFormData((prev) => ({ ...prev, ...data }))
  }

  const CurrentStepComponent = steps[currentStep].component

  return (
    <div className={cn('space-y-6', className)}>
      {/* Step Indicator */}
      <div className="flex items-center justify-between">
        {steps.map((step, index) => (
          <React.Fragment key={index}>
            <div
              className={cn(
                'flex items-center gap-2',
                index <= currentStep ? 'cursor-pointer' : 'cursor-not-allowed'
              )}
              onClick={() => handleStepClick(index)}
            >
              <div
                className={cn(
                  'flex h-10 w-10 items-center justify-center rounded-full border-2 transition-colors',
                  index < currentStep &&
                  'border-primary bg-primary text-primary-foreground',
                  index === currentStep &&
                  'border-primary bg-background text-primary',
                  index > currentStep &&
                  'border-muted bg-background text-muted-foreground'
                )}
              >
                {index < currentStep ? (
                  <Check className="h-5 w-5" />
                ) : (
                  <span className="text-sm font-medium">{index + 1}</span>
                )}
              </div>
              <div className="hidden md:block">
                <p
                  className={cn(
                    'text-sm font-medium',
                    index <= currentStep ? 'text-foreground' : 'text-muted-foreground'
                  )}
                >
                  {step.title}
                </p>
              </div>
            </div>
            {index < steps.length - 1 && (
              <div
                className={cn(
                  'h-0.5 flex-1 transition-colors',
                  index < currentStep ? 'bg-primary' : 'bg-muted'
                )}
              />
            )}
          </React.Fragment>
        ))}
      </div>

      {/* Step Content */}
      <Card>
        <CardHeader>
          <CardTitle>{steps[currentStep].title}</CardTitle>
          {steps[currentStep].description && (
            <CardDescription>{steps[currentStep].description}</CardDescription>
          )}
        </CardHeader>
        <CardContent className="max-h-[65vh] overflow-y-auto pr-2 custom-scrollbar">
          <CurrentStepComponent
            data={formData}
            onChange={updateFormData}
            errors={errors}
          />
        </CardContent>
      </Card>

      {/* Navigation Buttons (Sticky Footer) */}
      <div className="flex items-center justify-between sticky bottom-0 bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60 py-4 border-t mt-4 z-10">
        <div>
          {!isFirstStep && (
            <Button
              type="button"
              variant="outline"
              onClick={handlePrevious}
            >
              <ChevronLeft className="mr-2 h-4 w-4" />
              Previous
            </Button>
          )}
        </div>
        <div className="flex gap-2">
          {onCancel && (
            <Button
              type="button"
              variant="ghost"
              onClick={onCancel}
            >
              Cancel
            </Button>
          )}
          <Button
            type="button"
            onClick={handleNext}
          >
            {isLastStep ? 'Complete' : 'Next'}
            {!isLastStep && <ChevronRight className="ml-2 h-4 w-4" />}
          </Button>
        </div>
      </div>
    </div>
  )
}
