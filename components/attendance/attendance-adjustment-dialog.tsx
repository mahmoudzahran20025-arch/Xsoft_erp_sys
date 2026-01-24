'use client'

import { useState, useEffect } from 'react'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Input } from '@/components/ui/input'
import { adjustAttendance } from '@/lib/actions/attendance'
import { toast } from 'sonner'
import { format } from 'date-fns'
import type { Attendance } from '@/db/schema'

interface AttendanceAdjustmentDialogProps {
  attendance: Attendance | null
  open: boolean
  onOpenChange: (open: boolean) => void
  onSuccess: () => void
}

export function AttendanceAdjustmentDialog({
  attendance,
  open,
  onOpenChange,
  onSuccess,
}: AttendanceAdjustmentDialogProps) {
  const [checkInTime, setCheckInTime] = useState('')
  const [checkOutTime, setCheckOutTime] = useState('')
  const [status, setStatus] = useState<'present' | 'absent' | 'late' | 'half_day'>('present')
  const [notes, setNotes] = useState('')

  // Governance State
  const [managerNotes, setManagerNotes] = useState('')
  const [penaltyStatus, setPenaltyStatus] = useState<'none' | 'warning' | 'deduction'>('none')
  const [penaltyAmount, setPenaltyAmount] = useState('')

  const [isLoading, setIsLoading] = useState(false)

  useEffect(() => {
    if (attendance) {
      setCheckInTime(attendance.check_in_time ? format(attendance.check_in_time, "yyyy-MM-dd'T'HH:mm") : '')
      setCheckOutTime(
        attendance.check_out_time
          ? format(attendance.check_out_time, "yyyy-MM-dd'T'HH:mm")
          : ''
      )
      setStatus(attendance.status)
      setNotes(attendance.notes || '')

      // Governance fields
      setManagerNotes(attendance.manager_notes || '')
      setPenaltyStatus(attendance.penalty_status || 'none')
      setPenaltyAmount(attendance.penalty_amount?.toString() || '')
    }
  }, [attendance])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    if (!attendance) return

    setIsLoading(true)
    try {
      const result = await adjustAttendance(attendance.id, {
        check_in_time: new Date(checkInTime),
        check_out_time: checkOutTime ? new Date(checkOutTime) : undefined,
        status,
        notes: notes || undefined,
        manager_notes: managerNotes || undefined,
        penalty_status: penaltyStatus,
        penalty_amount: penaltyStatus === 'deduction' && penaltyAmount ? parseFloat(penaltyAmount) : undefined,
      })

      if (result.success) {
        toast.success('Attendance adjusted successfully')
        onSuccess()
        onOpenChange(false)
      } else {
        toast.error(result.error || 'Failed to adjust attendance')
      }
    } catch (error) {
      toast.error('An error occurred while adjusting attendance')
    } finally {
      setIsLoading(false)
    }
  }

  if (!attendance) return null

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle>Adjust Attendance</DialogTitle>
          <DialogDescription>
            Manually adjust attendance record for{' '}
            {format(attendance.attendance_date, 'MMMM d, yyyy')}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="check-in-time">Check-in Time *</Label>
            <Input
              id="check-in-time"
              type="datetime-local"
              value={checkInTime}
              onChange={(e) => setCheckInTime(e.target.value)}
              required
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="check-out-time">Check-out Time</Label>
            <Input
              id="check-out-time"
              type="datetime-local"
              value={checkOutTime}
              onChange={(e) => setCheckOutTime(e.target.value)}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="status">Status *</Label>
            <Select value={status} onValueChange={(value: any) => setStatus(value)}>
              <SelectTrigger id="status">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="present">Present</SelectItem>
                <SelectItem value="late">Late</SelectItem>
                <SelectItem value="half_day">Half Day</SelectItem>
                <SelectItem value="absent">Absent</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label htmlFor="notes">Notes</Label>
            <Textarea
              id="notes"
              placeholder="Add notes about this adjustment..."
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              rows={3}
            />
            <p className="text-xs text-gray-500">
              Explain the reason for this manual adjustment
            </p>
          </div>

          <div className="border-t pt-4 mt-4">
            <h4 className="text-sm font-medium mb-3">Governance & Penalties</h4>

            <div className="grid gap-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="penalty-status">Action Type</Label>
                  <Select value={penaltyStatus} onValueChange={(value: any) => setPenaltyStatus(value)}>
                    <SelectTrigger id="penalty-status">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="none">None</SelectItem>
                      <SelectItem value="warning">Warning</SelectItem>
                      <SelectItem value="deduction">Deduction</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                {penaltyStatus === 'deduction' && (
                  <div className="space-y-2">
                    <Label htmlFor="penalty-amount">Amount (SAR)</Label>
                    <Input
                      id="penalty-amount"
                      type="number"
                      min="0"
                      step="0.5"
                      value={penaltyAmount}
                      onChange={(e) => setPenaltyAmount(e.target.value)}
                      placeholder="0.00"
                    />
                  </div>
                )}
              </div>

              <div className="space-y-2">
                <Label htmlFor="manager-notes">Manager/HR Notes</Label>
                <Textarea
                  id="manager-notes"
                  placeholder="Internal notes regarding this action..."
                  value={managerNotes}
                  onChange={(e) => setManagerNotes(e.target.value)}
                  rows={2}
                  className="bg-red-50/50"
                />
              </div>
            </div>
          </div>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={isLoading}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={isLoading}>
              {isLoading ? 'Saving...' : 'Save Changes'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
