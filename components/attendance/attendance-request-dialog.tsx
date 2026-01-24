
'use client'

import { useState } from 'react'
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogDescription,
    DialogFooter,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { useAttendanceRequests } from '@/lib/hooks/use-attendance-requests'
import { Loader2 } from 'lucide-react'
import { getOperationalDate } from '@/lib/utils'

interface AttendanceRequestDialogProps {
    open: boolean
    onOpenChange: (open: boolean) => void
    onSuccess?: () => void
}

export function AttendanceRequestDialog({
    open,
    onOpenChange,
    onSuccess,
}: AttendanceRequestDialogProps) {
    const { createRequest } = useAttendanceRequests()
    const [type, setType] = useState<string>('late_entry')
    const [date, setDate] = useState<string>(new Date().toISOString().split('T')[0])
    const [reason, setReason] = useState('')

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault()

        try {
            await createRequest.mutateAsync({
                type: type as any,
                request_date: date,
                reason,
                // branch_id is inferred from user context in backend
            })

            onOpenChange(false)
            setType('late_entry')
            setReason('')
            if (onSuccess) onSuccess()
        } catch (error) {
            // Error handled by hook toast
        }
    }

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="sm:max-w-[425px]">
                <DialogHeader>
                    <DialogTitle>Request Attendance Exemption</DialogTitle>
                    <DialogDescription>
                        Submit a request for late entry, early exit, or leave.
                        If approved, this will override your attendance status.
                    </DialogDescription>
                </DialogHeader>

                <form onSubmit={handleSubmit} className="grid gap-4 py-4">
                    <div className="grid grid-cols-4 items-center gap-4">
                        <Label htmlFor="type" className="text-right">
                            Type
                        </Label>
                        <div className="col-span-3">
                            <Select value={type} onValueChange={setType}>
                                <SelectTrigger id="type">
                                    <SelectValue placeholder="Select type" />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="late_entry">Late Entry</SelectItem>
                                    <SelectItem value="early_exit">Early Exit</SelectItem>
                                    <SelectItem value="leave">Leave / Day Off</SelectItem>
                                    <SelectItem value="remote_work">Remote Work</SelectItem>
                                </SelectContent>
                            </Select>
                        </div>
                    </div>

                    <div className="grid grid-cols-4 items-center gap-4">
                        <Label htmlFor="date" className="text-right">
                            Date
                        </Label>
                        <Input
                            id="date"
                            type="date"
                            value={date}
                            onChange={(e) => setDate(e.target.value)}
                            className="col-span-3"
                        />
                    </div>

                    <div className="grid grid-cols-4 items-center gap-4">
                        <Label htmlFor="reason" className="text-right">
                            Reason
                        </Label>
                        <Textarea
                            id="reason"
                            value={reason}
                            onChange={(e) => setReason(e.target.value)}
                            className="col-span-3"
                            placeholder="Please explain why..."
                            required
                        />
                    </div>

                    <DialogFooter>
                        <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
                            Cancel
                        </Button>
                        <Button type="submit" disabled={createRequest.isPending}>
                            {createRequest.isPending && (
                                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                            )}
                            Submit Request
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    )
}
