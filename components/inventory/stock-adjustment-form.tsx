'use client'

import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Button } from '@/components/ui/button'
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { createInventoryMovement } from '@/lib/actions/inventory'
import { toast } from 'sonner'
import { Loader2 } from 'lucide-react'

// ============================================================================
// SCHEMA
// ============================================================================

const stockAdjustmentSchema = z.object({
  product_id: z.string().min(1, 'Product is required'),
  branch_id: z.string().min(1, 'Branch is required'),
  movement_type: z.enum(['adjustment', 'waste', 'return', 'opening_balance']),
  quantity: z.coerce.number().refine((val) => val !== 0, 'Quantity cannot be zero'),
  notes: z.string().optional(),
})

type StockAdjustmentFormData = z.infer<typeof stockAdjustmentSchema>

// ============================================================================
// TYPES
// ============================================================================

interface Product {
  id: string
  code: string
  name: string
}

interface Branch {
  id: string
  code: string
  name: string
}

interface StockAdjustmentFormProps {
  products: Product[]
  branches: Branch[]
  userId: string
  defaultBranchId?: string
  onSuccess?: () => void
}

// ============================================================================
// COMPONENT
// ============================================================================

/**
 * Stock Adjustment Form Component
 * Requirements: 4.1, 4.2, 4.3, 4.4, 4.9
 * 
 * Allows manual inventory adjustments with:
 * - Movement type selection
 * - Quantity input with sign validation
 * - Notes for traceability
 */
export function StockAdjustmentForm({
  products,
  branches,
  userId,
  defaultBranchId,
  onSuccess,
}: StockAdjustmentFormProps) {
  const [isSubmitting, setIsSubmitting] = useState(false)

  const form = useForm<StockAdjustmentFormData>({
    resolver: zodResolver(stockAdjustmentSchema),
    defaultValues: {
      branch_id: defaultBranchId || '',
      movement_type: 'adjustment',
      quantity: 0,
      notes: '',
    },
  })

  const onSubmit = async (data: StockAdjustmentFormData) => {
    setIsSubmitting(true)

    try {
      // SMART MAPPING: Convert simple adjustment to Formal Document Type
      // detailed in Audit Gap 1 remediation.
      let docType = 'other';
      let docTitle = 'Manual Adjustment';

      // Map based on selection and sign
      if (data.movement_type === 'waste') {
        docType = 'waste';
        docTitle = 'Waste Report';
      } else if (data.movement_type === 'return') {
        docType = 'return';
        docTitle = 'Customer Return';
      } else if (data.movement_type === 'adjustment') {
        const isLoss = data.quantity < 0;
        docType = isLoss ? 'waste' : 'return'; // "Return" here acts as "Found Stock" (Inbound)
        docTitle = isLoss ? 'Stock Adjustment (Loss)' : 'Stock Adjustment (Found)';
      }

      // Create Draft Document
      const { createDocument } = await import('@/lib/actions/documents');

      const result = await createDocument({
        document_type: docType,
        document_date: new Date(),
        branch_id: data.branch_id,
        title: docTitle,
        notes: data.notes,
        items: [{
          product_id: data.product_id,
          quantity: Math.abs(data.quantity), // Always positive for document items
          unit_price: 0, // Rate 0 for now, or fetch cost if possible.
          notes: 'Auto-generated from Stock Adjustment Form'
        }]
      })

      if (result.success) {
        toast.success(`Draft ${docTitle} created. Please submit for approval.`)
        form.reset()
        onSuccess?.()
        // Optional: Redirect
        // import { useRouter } from 'next/navigation' logic needed if we want redirect.
        // For now, toast guidance is sufficient or user stays to add more.
      } else {
        toast.error(result.error || 'Failed to create adjustment document')
      }
    } catch (error) {
      console.error('Error submitting stock adjustment:', error)
      toast.error('An unexpected error occurred')
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
        <FormField
          control={form.control}
          name="branch_id"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Branch</FormLabel>
              <Select onValueChange={field.onChange} defaultValue={field.value}>
                <FormControl>
                  <SelectTrigger>
                    <SelectValue placeholder="Select branch" />
                  </SelectTrigger>
                </FormControl>
                <SelectContent>
                  {branches.map((branch) => (
                    <SelectItem key={branch.id} value={branch.id}>
                      {branch.name} ({branch.code})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="product_id"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Product</FormLabel>
              <Select onValueChange={field.onChange} defaultValue={field.value}>
                <FormControl>
                  <SelectTrigger>
                    <SelectValue placeholder="Select product" />
                  </SelectTrigger>
                </FormControl>
                <SelectContent>
                  {products.map((product) => (
                    <SelectItem key={product.id} value={product.id}>
                      {product.name} ({product.code})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="movement_type"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Adjustment Type</FormLabel>
              <Select onValueChange={field.onChange} defaultValue={field.value}>
                <FormControl>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                </FormControl>
                <SelectContent>
                  <SelectItem value="adjustment">Adjustment</SelectItem>
                  <SelectItem value="waste">Waste</SelectItem>
                  <SelectItem value="return">Return</SelectItem>
                  <SelectItem value="opening_balance">Opening Balance</SelectItem>
                </SelectContent>
              </Select>
              <FormDescription>
                Adjustment: any correction | Waste: damaged/expired | Return: customer return
              </FormDescription>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="quantity"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Quantity</FormLabel>
              <FormControl>
                <Input
                  type="number"
                  step="0.01"
                  placeholder="Enter quantity (positive to add, negative to subtract)"
                  {...field}
                />
              </FormControl>
              <FormDescription>
                Use positive numbers to increase stock, negative to decrease
              </FormDescription>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="notes"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Notes</FormLabel>
              <FormControl>
                <Textarea
                  placeholder="Reason for adjustment (optional)"
                  className="resize-none"
                  {...field}
                />
              </FormControl>
              <FormDescription>
                Provide details about why this adjustment is being made
              </FormDescription>
              <FormMessage />
            </FormItem>
          )}
        />

        <div className="flex justify-end gap-2">
          <Button
            type="button"
            variant="outline"
            onClick={() => form.reset()}
            disabled={isSubmitting}
          >
            Reset
          </Button>
          <Button type="submit" disabled={isSubmitting}>
            {isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            Record Adjustment
          </Button>
        </div>
      </form>
    </Form>
  )
}
