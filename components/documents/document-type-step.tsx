'use client'

import * as React from 'react'
import { Label } from '@/components/ui/label'
import { Card, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { ArrowLeftRight, RotateCcw, Trash2, Factory } from 'lucide-react'
import { cn } from '@/lib/utils'

interface DocumentTypeStepProps {
  data: any
  onChange: (data: any) => void
  errors?: Record<string, string>
}

export function DocumentTypeStep({ data, onChange, errors }: DocumentTypeStepProps) {
  const documentTypes = [
    {
      value: 'transfer',
      label: 'Transfer',
      description: 'Transfer products between branches',
      icon: ArrowLeftRight,
    },
    {
      value: 'return',
      label: 'Return',
      description: 'Return products to inventory',
      icon: RotateCcw,
    },
    {
      value: 'waste',
      label: 'Waste',
      description: 'Record damaged or expired products',
      icon: Trash2,
    },
    {
      value: 'factory_request',
      label: 'Factory Request',
      description: 'Request stock from Central Factory',
      icon: Factory,
    },
  ]

  return (
    <div className="space-y-4">
      <div>
        <Label>Document Type</Label>
        {errors?.document_type && (
          <p className="text-sm text-destructive mt-1">{errors.document_type}</p>
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {documentTypes.map((type) => {
          const Icon = type.icon
          const isSelected = data.document_type === type.value
          return (
            <Card
              key={type.value}
              className={cn(
                'cursor-pointer transition-colors hover:border-primary',
                isSelected && 'border-primary bg-primary/5'
              )}
              onClick={() => onChange({ document_type: type.value })}
            >
              <CardHeader>
                <div className="flex items-start gap-3">
                  <div
                    className={cn(
                      'flex h-5 w-5 items-center justify-center rounded-full border-2',
                      isSelected
                        ? 'border-primary bg-primary'
                        : 'border-muted-foreground'
                    )}
                  >
                    {isSelected && (
                      <div className="h-2 w-2 rounded-full bg-white" />
                    )}
                  </div>
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-2">
                      <Icon className="h-5 w-5 text-primary" />
                      <CardTitle className="text-base">{type.label}</CardTitle>
                    </div>
                    <CardDescription>{type.description}</CardDescription>
                  </div>
                </div>
              </CardHeader>
            </Card>
          )
        })}
      </div>
    </div>
  )
}
