'use client'

import * as React from 'react'
import { Card, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { ArrowLeftRight, RotateCcw, Trash2, Factory, FileText, Receipt, Archive } from 'lucide-react'
import { cn } from '@/lib/utils'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'

interface DocumentTypeStepProps {
  data: any
  onChange: (data: any) => void
  errors?: Record<string, string>
}

// Grouped Document Types
const DOCUMENT_GROUPS = {
  logistics_in: {
    title: "Logistics (Inbound)",
    types: [
      {
        value: 'factory_order',
        label: 'Factory Request',
        description: 'Order stock from Central Factory',
        icon: Factory,
      },
      {
        value: 'warehouse_request',
        label: 'Warehouse Request',
        description: 'Request non-perishables from Main Warehouse',
        icon: Archive,
      },
    ]
  },
  logistics_out: {
    title: "Logistics (Internal/Out)",
    types: [
      {
        value: 'transfer',
        label: 'Branch Transfer',
        description: 'Move stock to another branch',
        icon: ArrowLeftRight,
      },
      {
        value: 'return',
        label: 'Return to Source',
        description: 'Return bad stock to Factory/Warehouse',
        icon: RotateCcw,
      },
      {
        value: 'waste',
        label: 'Waste Report',
        description: 'Record damages, spoilage, or loss',
        icon: Trash2,
      },
    ]
  },
  financial: {
    title: "Financial Operations",
    types: [
      {
        value: 'invoice',
        label: 'Vendor Invoice',
        description: 'Register external purchase invoice',
        icon: FileText,
      },
      {
        value: 'receipt',
        label: 'Purchase Receipt',
        description: 'Simple receipt for direct purchases',
        icon: Receipt,
      },
      {
        value: 'expense',
        label: 'Expense Voucher',
        description: 'Petty cash or operational expense',
        icon: Receipt,
      },
    ]
  }
}

export function DocumentTypeStep({ data, onChange, errors }: DocumentTypeStepProps) {
  // Default to logistics tab if not set - handled by Tabs defaultValue


  return (
    <div className="space-y-6">
      <div className="text-center space-y-2">
        <h2 className="text-lg font-semibold">Select Operation Type</h2>
        <p className="text-muted-foreground text-sm">Choose the category of document you want to create</p>
      </div>

      <Tabs defaultValue="logistics_in" className="w-full">
        <TabsList className="grid w-full grid-cols-3 mb-6">
          <TabsTrigger value="logistics_in">Inbound Logistics</TabsTrigger>
          <TabsTrigger value="logistics_out">Internal / Outbound</TabsTrigger>
          <TabsTrigger value="financial">Financials</TabsTrigger>
        </TabsList>

        {Object.entries(DOCUMENT_GROUPS).map(([key, group]) => (
          <TabsContent key={key} value={key} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {group.types.map((type) => {
                const Icon = type.icon
                const isSelected = data.document_type === type.value
                return (
                  <React.Fragment key={type.value}>
                    <Card
                      className={cn(
                        'cursor-pointer transition-all hover:border-primary/50 hover:shadow-md',
                        isSelected && 'border-primary bg-primary/5 ring-1 ring-primary'
                      )}
                      onClick={() => onChange({ document_type: type.value })}
                    >
                      <CardHeader>
                        <div className="flex items-start gap-4">
                          <div
                            className={cn(
                              'flex h-10 w-10 items-center justify-center rounded-lg border',
                              isSelected
                                ? 'border-primary bg-primary text-primary-foreground'
                                : 'border-muted bg-background text-muted-foreground'
                            )}
                          >
                            <Icon className="h-5 w-5" />
                          </div>
                          <div className="flex-1 space-y-1">
                            <CardTitle className="text-base font-medium leading-none">
                              {type.label}
                            </CardTitle>
                            <CardDescription className="text-xs">
                              {type.description}
                            </CardDescription>
                          </div>
                          {isSelected && (
                            <div className="h-2 w-2 rounded-full bg-primary animate-pulse" />
                          )}
                        </div>
                      </CardHeader>
                    </Card>

                    {/* Sub-options for Factory Order */}
                    {isSelected && type.value === 'factory_order' && (
                      <div className="col-span-1 md:col-span-2 mt-2 p-4 border border-dashed rounded-lg bg-muted/30">
                        <h4 className="text-sm font-medium mb-3">Order Specifics</h4>
                        <div className="grid grid-cols-2 gap-4">
                          <div
                            className={cn(
                              "p-3 rounded-md border text-sm cursor-pointer hover:bg-muted",
                              data.metadata?.factory_order_type === 'standard' && "border-primary bg-primary/10"
                            )}
                            onClick={() => onChange({ ...data, metadata: { ...data.metadata, factory_order_type: 'standard' } })}
                          >
                            <span className="font-semibold block">Standard Resupply</span>
                            <span className="text-muted-foreground text-xs">Regular stock replenishment</span>
                          </div>
                          <div
                            className={cn(
                              "p-3 rounded-md border text-sm cursor-pointer hover:bg-muted",
                              data.metadata?.factory_order_type === 'custom' && "border-primary bg-primary/10"
                            )}
                            onClick={() => onChange({ ...data, metadata: { ...data.metadata, factory_order_type: 'custom' } })}
                          >
                            <span className="font-semibold block">Custom / Special</span>
                            <span className="text-muted-foreground text-xs">Specific customer request</span>
                          </div>
                        </div>
                      </div>
                    )}
                  </React.Fragment>
                )
              })}
            </div>
          </TabsContent>
        ))}
      </Tabs>

      {errors?.document_type && (
        <p className="text-sm text-destructive text-center font-medium bg-destructive/10 p-2 rounded">
          Please select a document type to proceed
        </p>
      )}
    </div>
  )
}
