'use client'

import { useState } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import { Clock, LogIn, LogOut } from 'lucide-react'
import { checkIn, checkOut } from '@/lib/actions/attendance'
import { toast } from 'sonner'
import { format } from 'date-fns'
import type { Attendance } from '@/db/schema'

interface CheckInOutCardProps {
  userId: string
  branchId: string
  todayAttendance: Attendance | null
  onUpdate: () => void
}

export function CheckInOutCard({
  userId,
  branchId,
  todayAttendance,
  onUpdate,
}: CheckInOutCardProps) {
  const [notes, setNotes] = useState('')
  const [isLoading, setIsLoading] = useState(false)

  const handleCheckIn = async () => {
    setIsLoading(true)
    try {
      const result = await checkIn({
        branch_id: branchId,
        notes: notes || undefined,
      })

      if (result.success) {
        toast.success('Checked in successfully')
        setNotes('')
        onUpdate()
      } else {
        toast.error(result.error || 'Failed to check in')
      }
    } catch (error) {
      toast.error('An error occurred while checking in')
    } finally {
      setIsLoading(false)
    }
  }

  const handleCheckOut = async () => {
    if (!todayAttendance) return

    setIsLoading(true)
    try {
      const result = await checkOut(todayAttendance.id, notes || undefined)

      if (result.success) {
        toast.success('Checked out successfully')
        onUpdate()
      } else {
        toast.error(result.error || 'Failed to check out')
      }
    } catch (error) {
      toast.error('An error occurred while checking out')
    } finally {
      setIsLoading(false)
    }
  }

  const isCheckedIn = todayAttendance && !todayAttendance.check_out_time
  const isCheckedOut = todayAttendance && todayAttendance.check_out_time

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Clock className="h-5 w-5" />
          Check In / Check Out
        </CardTitle>
        <CardDescription>
          {format(new Date(), 'EEEE, MMMM d, yyyy')}
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Status Display */}
        {todayAttendance && (
          <div className="rounded-lg border p-4 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium">Check-in Time:</span>
              <span className="text-sm">
                {(() => {
                  try {
                    const d = new Date(todayAttendance.check_in_time);
                    return isNaN(d.getTime()) ? '--:--' : format(d, 'h:mm a');
                  } catch { return '--:--'; }
                })()}
              </span>
            </div>
            {todayAttendance.check_out_time && (
              <>
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium">Check-out Time:</span>
                  <span className="text-sm">
                    {(() => {
                      try {
                        const d = new Date(todayAttendance.check_out_time);
                        return isNaN(d.getTime()) ? '--:--' : format(d, 'h:mm a');
                      } catch { return '--:--'; }
                    })()}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium">Work Hours:</span>
                  <span className="text-sm font-bold">
                    {todayAttendance.work_hours?.toFixed(2) || '0.00'} hours
                  </span>
                </div>
              </>
            )}
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium">Status:</span>
              <span
                className={`text-sm font-semibold ${todayAttendance.status === 'present'
                  ? 'text-green-600'
                  : todayAttendance.status === 'late'
                    ? 'text-yellow-600'
                    : todayAttendance.status === 'half_day'
                      ? 'text-orange-600'
                      : 'text-red-600'
                  }`}
              >
                {todayAttendance.status?.toUpperCase() || 'UNKNOWN'}
              </span>
            </div>
          </div>
        )}

        {/* Check-in Form */}
        {!todayAttendance && (
          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="notes">Notes (Optional)</Label>
              <Textarea
                id="notes"
                placeholder="Add any notes about your check-in..."
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                rows={3}
              />
            </div>
            <Button
              onClick={handleCheckIn}
              disabled={isLoading}
              className="w-full"
              size="lg"
            >
              <LogIn className="mr-2 h-5 w-5" />
              Check In
            </Button>
          </div>
        )}

        {/* Check-out Button */}
        {isCheckedIn && (
          <Button
            onClick={handleCheckOut}
            disabled={isLoading}
            className="w-full"
            size="lg"
            variant="outline"
          >
            <LogOut className="mr-2 h-5 w-5" />
            Check Out
          </Button>
        )}

        {/* Already Checked Out Message */}
        {isCheckedOut && (
          <div className="text-center p-4 bg-green-50 rounded-lg">
            <p className="text-sm text-green-800 font-medium">
              You have completed your shift for today!
            </p>
          </div>
        )}
      </CardContent>
    </Card>
  )
}
