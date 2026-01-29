'use client'

import { useState } from 'react'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { useOpenShift } from '@/lib/hooks/use-shifts'
import { Loader2, PlayCircle } from 'lucide-react'

interface StartShiftDialogProps {
    open: boolean
    onOpenChange: (open: boolean) => void
    branchId: string // We usually need to know which branch, or default to user's branch
}

export function StartShiftDialog({ open, onOpenChange, branchId }: StartShiftDialogProps) {
    const [openingBalance, setOpeningBalance] = useState('')
    const { mutate: openShift, isPending } = useOpenShift()

    const handleSubmit = () => {
        const balance = parseFloat(openingBalance)
        if (isNaN(balance)) return

        openShift({
            branch_id: branchId,
            opening_balance: balance
        }, {
            onSuccess: () => {
                setOpeningBalance('')
                onOpenChange(false)
            }
        })
    }

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent>
                <DialogHeader>
                    <DialogTitle>Start New Shift</DialogTitle>
                    <DialogDescription>
                        Enter the opening cash float amount to begin your shift.
                    </DialogDescription>
                </DialogHeader>

                <div className="space-y-4 py-4">
                    <div className="space-y-2">
                        <Label>Opening Cash Balance (Float)</Label>
                        <Input
                            type="number"
                            min="0"
                            step="0.5"
                            placeholder="e.g. 500.00"
                            value={openingBalance}
                            onChange={(e) => setOpeningBalance(e.target.value)}
                            autoFocus
                        />
                    </div>
                </div>

                <DialogFooter>
                    <Button variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
                    <Button
                        onClick={handleSubmit}
                        disabled={!openingBalance || isPending}
                    >
                        {isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                        <PlayCircle className="mr-2 h-4 w-4" />
                        Start Shift
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    )
}
