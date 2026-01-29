'use client'

import { useState } from 'react'
import { DocumentWizard } from '@/components/documents/document-wizard'
import { FinancialDocumentForm } from '@/components/documents/forms/financial-document-form'
import { DocumentTypeSelector } from '@/components/documents/document-type-selector'
import { useRouter } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { ArrowLeft } from 'lucide-react'

export default function NewDocumentPage() {
  const router = useRouter()
  const [wizardMode, setWizardMode] = useState<'inventory' | 'financial' | 'order' | null>(null)

  const handleCancel = () => {
    if (wizardMode) {
      setWizardMode(null) // Go back to selector
    } else {
      router.push('/dashboard/documents') // Go back to list
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <Button variant="ghost" size="sm" onClick={handleCancel}>
          <ArrowLeft className="mr-2 h-4 w-4" />
          {wizardMode ? 'Back to Selection' : 'Back to List'}
        </Button>
        <div>
          <h1 className="text-2xl font-bold">Create New Document</h1>
          <p className="text-muted-foreground">
            {wizardMode === 'financial' ? 'Record Expense or Receipt' :
              wizardMode === 'inventory' ? 'Logistics & Inventory Movement' :
                wizardMode === 'order' ? 'Commercial Order' :
                  'Select the type of document you want to create'}
          </p>
        </div>
      </div>

      {!wizardMode ? (
        <DocumentTypeSelector onSelect={(type) => setWizardMode(type)} />
      ) : (
        <div className="bg-slate-50 rounded-xl border border-slate-200">
          {wizardMode === 'financial' && (
            <FinancialDocumentForm onCancel={() => setWizardMode(null)} />
          )}
          {(wizardMode === 'inventory' || wizardMode === 'order') && (
            <DocumentWizard onCancel={() => setWizardMode(null)} />
          )}
        </div>
      )}
    </div>
  )
}
