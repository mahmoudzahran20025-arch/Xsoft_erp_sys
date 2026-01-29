import { useShiftFinancials, useCloseShift, useShift } from '@/lib/hooks/use-shifts'
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog'
import { Loader2 } from 'lucide-react'
import { ShiftCloseReport } from './shift-close-report'

interface ShiftCloseWizardProps {
    shiftId: string
    isOpen: boolean
    onOpenChange: (open: boolean) => void
}

export function ShiftCloseWizard({
    shiftId,
    isOpen,
    onOpenChange,
}: ShiftCloseWizardProps) {
    const { data: financials, isLoading } = useShiftFinancials(shiftId)
    const { mutate: closeShift, isPending: isClosing } = useCloseShift()

    // Fetch Shift Details for Opening Balance
    const { data: shift } = useShift(shiftId)

    if (isLoading || !financials || !shift) {
        return (
            <Dialog open={isOpen} onOpenChange={onOpenChange}>
                <DialogContent>
                    <DialogTitle className="sr-only">Loading Shift Details</DialogTitle>
                    <div className="flex justify-center p-8">
                        <Loader2 className="h-8 w-8 animate-spin" />
                    </div>
                </DialogContent>
            </Dialog>
        )
    }

    return (
        <Dialog open={isOpen} onOpenChange={onOpenChange}>
            <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
                <DialogHeader>
                    <DialogTitle>End Shift Report</DialogTitle>
                    <DialogDescription>
                        Review financial summary and verify cash drawer balance.
                    </DialogDescription>
                </DialogHeader>

                <ShiftCloseReport
                    shift={shift}
                    financials={financials}
                    onCloseShift={async (data) => {
                        closeShift({
                            id: shiftId,
                            data: data
                        }, {
                            onSuccess: () => onOpenChange(false)
                        })
                    }}
                    isPending={isClosing}
                />
            </DialogContent>
        </Dialog>
    )
}
