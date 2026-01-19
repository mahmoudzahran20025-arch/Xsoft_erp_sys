'use client'

import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogDescription,
} from '@/components/ui/dialog'
import { toast } from 'sonner'
import { openShift } from '@/lib/actions/shifts'
import { useCurrentUser } from '@/lib/hooks/use-auth'

interface ShiftDialogProps {
  open: boolean
  onClose: () => void
  onShiftOpened: (shift: any) => void
}

export function ShiftDialog({ open, onClose, onShiftOpened }: ShiftDialogProps) {
  const { user } = useCurrentUser()
  const [openingBalance, setOpeningBalance] = useState('')
  const [notes, setNotes] = useState('')
  const [loading, setLoading] = useState(false)

  const handleOpenShift = async () => {
    if (!user?.branch_id) {
      toast.error('User branch not found')
      return
    }

    const balance = parseFloat(openingBalance)
    if (isNaN(balance) || balance < 0) {
      toast.error('Please enter a valid opening balance')
      return
    }

    setLoading(true)

    try {
      const result = await openShift({
        shift_date: new Date(),
        branch_id: user.branch_id,
        cashier_id: user.id,
        opening_balance: balance,
        notes: notes || undefined,
      })

      if (result.success) {
        toast.success('Shift opened successfully')
        onShiftOpened(result.data)
      } else {
        toast.error(result.error || 'Failed to open shift')
      }
    } catch (error) {
      toast.error('Failed to open shift')
    } finally {
      setLoading(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Open Cash Shift</DialogTitle>
          <DialogDescription>
            Enter the opening balance to start your shift
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="opening_balance">Opening Balance *</Label>
            <Input
              id="opening_balance"
              type="number"
              step="0.01"
              value={openingBalance}
              onChange={(e) => setOpeningBalance(e.target.value)}
              placeholder="0.00"
              required
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="notes">Notes (Optional)</Label>
            <Textarea
              id="notes"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Any notes about this shift..."
              rows={3}
            />
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={onClose} disabled={loading}>
            Cancel
          </Button>
          <Button onClick={handleOpenShift} disabled={loading}>
            {loading ? 'Opening...' : 'Open Shift'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
