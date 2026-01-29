'use client'

import * as React from 'react'
import { FormWizard, type WizardStep } from '@/components/ui/form-wizard'
import { DocumentTypeStep } from './document-type-step'
import { DocumentDetailsStep } from './document-details-step'
import { DocumentItemsStep } from './document-items-step'
import { DocumentPreviewStep } from './document-preview-step'
import { createDocument } from '@/lib/actions/documents'
import { useRouter } from 'next/navigation'
import { toast } from 'sonner'
import { z } from 'zod'

const documentTypeSchema = z.object({
  document_type: z.enum(['transfer', 'return', 'waste', 'factory_order', 'invoice', 'expense', 'warehouse_request', 'receipt']),
})

const documentDetailsSchema = z.object({
  document_date: z.date(),
  branch_id: z.string().min(1, 'Branch is required'),
  destination_branch_id: z.string().optional(),
  notes: z.string().optional(),
  external_reference: z.string().optional(),
  payment_method: z.string().optional(),
  supplier_id: z.string().optional(),
})

const documentItemsSchema = z.object({
  items: z
    .array(
      z.object({
        product_id: z.string().min(1, 'Product is required'),
        quantity: z.number().positive('Quantity must be positive'),
        unit_price: z.number().nonnegative('Price must be non-negative'),
        notes: z.string().optional(),
      })
    )
    .min(1, 'At least one item is required'),
})

interface DocumentWizardProps {
  onCancel?: () => void
}

export function DocumentWizard({ onCancel }: DocumentWizardProps) {
  const router = useRouter()

  const steps: WizardStep[] = [
    {
      title: 'Document Type',
      description: 'Select the type of document you want to create',
      component: DocumentTypeStep,
      validation: documentTypeSchema,
    },
    {
      title: 'Document Details',
      description: 'Enter document information',
      component: DocumentDetailsStep,
      validation: documentDetailsSchema,
    },
    {
      title: 'Add Items',
      description: 'Add products to the document',
      component: DocumentItemsStep,
      validation: documentItemsSchema,
    },
    {
      title: 'Preview',
      description: 'Review and confirm the document',
      component: DocumentPreviewStep,
    },
  ]

  const handleComplete = async (data: any) => {
    try {
      // For Factory Requests, map quantity to requested_quantity
      const items = data.document_type === 'factory_order'
        ? data.items.map((item: any) => ({
          ...item,
          requested_quantity: item.quantity
        }))
        : data.items;

      const result = await createDocument({
        document_type: data.document_type,
        document_date: data.document_date,
        branch_id: data.branch_id,
        destination_branch_id: data.destination_branch_id,
        notes: data.notes,
        external_reference: data.external_reference,
        payment_method: data.payment_method,
        supplier_id: data.supplier_id,
        items: items,
      })

      if (result.success && result.data?.id) {
        toast.success('Document created successfully')
        router.push(`/dashboard/documents/${result.data.id}`)
      } else if (result.success) {
        // Fallback if ID invalid
        toast.success('Document created successfully')
        router.push('/dashboard/documents')
      } else {
        toast.error(result.error || 'Failed to create document')
      }
    } catch (error) {
      console.error('Error creating document:', error)
      toast.error('An unexpected error occurred')
    }
  }

  return (
    <FormWizard
      steps={steps}
      onComplete={handleComplete}
      onCancel={onCancel}
    />
  )
}
