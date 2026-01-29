'use client'

import * as React from 'react'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Calendar } from '@/components/ui/calendar'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { Button } from '@/components/ui/button'
import { CalendarIcon } from 'lucide-react'
import { format } from 'date-fns'
import { cn } from '@/lib/utils'
import { useClientApi } from '@/lib/hooks/use-client-api'
import { useSuppliers } from '@/lib/hooks/use-suppliers'

interface DocumentDetailsStepProps {
  data: any
  onChange: (data: any) => void
  errors?: Record<string, string>
}

// Internal Component for Supplier Selection
function SupplierSelect({ value, onChange }: { value: string, onChange: (val: string) => void }) {
  const { useActiveSuppliers } = useSuppliers()
  const { data: suppliers = [], isLoading } = useActiveSuppliers()

  return (
    <Select value={value} onValueChange={onChange}>
      <SelectTrigger>
        <SelectValue placeholder={isLoading ? "Loading..." : "Select Supplier"} />
      </SelectTrigger>
      <SelectContent>
        {suppliers.map((s: any) => (
          <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>
        ))}
      </SelectContent>
    </Select>
  )
}

export function DocumentDetailsStep({ data, onChange, errors }: DocumentDetailsStepProps) {
  const [branches, setBranches] = React.useState<Array<{ id: string; name: string; code: string }>>([])
  const { api, isLoaded } = useClientApi()

  React.useEffect(() => {
    if (!isLoaded) return

    // Fetch branches with authenticated token
    api.get('/api/branches')
      .then((response) => {
        const branches = response.data || (response as any).branches || []
        setBranches(branches)
      })
      .catch((error) => {
        console.error('Error fetching branches:', error)
      })
  }, [api, isLoaded])

  const isFinancial = ['invoice', 'expense'].includes(data.document_type)
  const isInvoice = data.document_type === 'invoice'
  const isTransfer = data.document_type === 'transfer'

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Document Date */}
        <div className="space-y-2">
          <Label htmlFor="document_date">Document Date</Label>
          <Popover>
            <PopoverTrigger asChild>
              <Button
                variant="outline"
                className={cn(
                  'w-full justify-start text-left font-normal',
                  !data.document_date && 'text-muted-foreground'
                )}
              >
                <CalendarIcon className="mr-2 h-4 w-4" />
                {data.document_date ? format(data.document_date, 'PPP') : 'Pick a date'}
              </Button>
            </PopoverTrigger>
            <PopoverContent className="w-auto p-0">
              <Calendar
                mode="single"
                selected={data.document_date}
                onSelect={(date) => onChange({ document_date: date })}
                initialFocus
              />
            </PopoverContent>
          </Popover>
          {errors?.document_date && (
            <p className="text-sm text-destructive">{errors.document_date}</p>
          )}
        </div>

        {/* Source Branch */}
        <div className="space-y-2">
          <Label htmlFor="branch_id">
            {isTransfer ? 'Source Branch' : 'Effective Branch'}
          </Label>
          <Select
            value={data.branch_id}
            onValueChange={(value) => onChange({ branch_id: value })}
          >
            <SelectTrigger>
              <SelectValue placeholder="Select branch" />
            </SelectTrigger>
            <SelectContent>
              {branches.map((branch) => (
                <SelectItem key={branch.id} value={branch.id}>
                  {branch.code} - {branch.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          {errors?.branch_id && (
            <p className="text-sm text-destructive">{errors.branch_id}</p>
          )}
        </div>
      </div>

      {/* Financial Fields */}
      {isFinancial && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 p-4 bg-muted/30 rounded-lg border border-muted">
          <div className="space-y-2">
            <Label htmlFor="external_reference">
              {isInvoice ? 'Invoice Number' : 'Reference Number'}
            </Label>
            <div className="relative">
              <input
                className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                id="external_reference"
                placeholder={isInvoice ? "e.g. INV-2024-001" : "e.g. Receipt #123"}
                value={data.external_reference || ''}
                onChange={(e) => onChange({ external_reference: e.target.value })}
              />
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="payment_method">Payment Method</Label>
            <Select
              value={data.payment_method}
              onValueChange={(value) => onChange({ payment_method: value })}
            >
              <SelectTrigger>
                <SelectValue placeholder="Select payment method" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="cash">Cash</SelectItem>
                <SelectItem value="bank_transfer">Bank Transfer</SelectItem>
                <SelectItem value="check">Check</SelectItem>
                <SelectItem value="credit">Credit / Payable</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="md:col-span-2 space-y-2">
            <Label htmlFor="supplier_id">Supplier (Optional)</Label>
            <SupplierSelect
              value={data.supplier_id}
              onChange={(val) => onChange({ supplier_id: val })}
            />
          </div>
        </div>
      )}

      {/* Destination Branch (only for transfers) */}
      {isTransfer && (
        <div className="space-y-2">
          <Label htmlFor="destination_branch_id">Destination Branch</Label>
          <Select
            value={data.destination_branch_id}
            onValueChange={(value) => onChange({ destination_branch_id: value })}
          >
            <SelectTrigger>
              <SelectValue placeholder="Select destination branch" />
            </SelectTrigger>
            <SelectContent>
              {branches
                .filter((branch) => branch.id !== data.branch_id)
                .map((branch) => (
                  <SelectItem key={branch.id} value={branch.id}>
                    {branch.code} - {branch.name}
                  </SelectItem>
                ))}
            </SelectContent>
          </Select>
          {errors?.destination_branch_id && (
            <p className="text-sm text-destructive">{errors.destination_branch_id}</p>
          )}
        </div>
      )}

      {/* Notes */}
      <div className="space-y-2">
        <Label htmlFor="notes">Notes (Optional)</Label>
        <Textarea
          id="notes"
          value={data.notes || ''}
          onChange={(e) => onChange({ notes: e.target.value })}
          placeholder="Add any additional notes..."
          rows={4}
        />
        {errors?.notes && (
          <p className="text-sm text-destructive">{errors.notes}</p>
        )}
      </div>
    </div>
  )
}
