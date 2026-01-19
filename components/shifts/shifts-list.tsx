'use client'

import { useState, useEffect } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Eye, Plus, FileText } from 'lucide-react'
import { format } from 'date-fns'
import { toast } from 'sonner'
import { getShifts } from '@/lib/actions/shifts'
import { useCurrentUser } from '@/lib/hooks/use-auth'
import { CashShift } from '@/db/schema'
import { ShiftDialog } from '@/components/pos/shift-dialog'
import { ShiftDetailsDialog } from './shift-details-dialog'
import { useRouter } from 'next/navigation'

export function ShiftsList() {
  const { user } = useCurrentUser()
  const router = useRouter()
  const [shifts, setShifts] = useState<CashShift[]>([])
  const [loading, setLoading] = useState(false)
  const [showOpenDialog, setShowOpenDialog] = useState(false)
  const [selectedShift, setSelectedShift] = useState<CashShift | null>(null)
  const [showDetails, setShowDetails] = useState(false)

  useEffect(() => {
    loadShifts()
  }, [])

  const loadShifts = async () => {
    setLoading(true)

    try {
      const result = await getShifts({
        cashier_id: user?.id,
      })

      if (result.success && result.data) {
        setShifts(result.data)
      } else {
        toast.error(result.error || 'Failed to load shifts')
      }
    } catch (error) {
      toast.error('Failed to load shifts')
    } finally {
      setLoading(false)
    }
  }

  const handleShiftOpened = (shift: any) => {
    setShowOpenDialog(false)
    loadShifts()
    toast.success('Shift opened successfully')
  }

  const handleViewDetails = (shift: CashShift) => {
    setSelectedShift(shift)
    setShowDetails(true)
  }

  const handleViewReport = (shiftId: string) => {
    router.push(`/dashboard/shifts/${shiftId}`)
  }

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'open':
        return <Badge variant="default">Open</Badge>
      case 'closed':
        return <Badge variant="secondary">Closed</Badge>
      case 'reconciled':
        return <Badge variant="outline">Reconciled</Badge>
      default:
        return <Badge>{status}</Badge>
    }
  }

  return (
    <>
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle>My Shifts</CardTitle>
            <Button onClick={() => setShowOpenDialog(true)}>
              <Plus className="mr-2 h-4 w-4" />
              Open Shift
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="text-center py-8 text-muted-foreground">
              Loading shifts...
            </div>
          ) : shifts.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              No shifts found
            </div>
          ) : (
            <ScrollArea className="h-[600px]">
              <div className="space-y-3">
                {shifts.map((shift) => (
                  <div
                    key={shift.id}
                    className="flex items-center justify-between p-4 border rounded-lg hover:bg-muted/50 transition-colors"
                  >
                    <div className="space-y-1">
                      <div className="font-medium">
                        {format(new Date(shift.shift_date), 'PPP')}
                      </div>
                      <div className="text-sm text-muted-foreground">
                        Opened: {format(new Date(shift.opened_at), 'p')}
                        {shift.closed_at && (
                          <> • Closed: {format(new Date(shift.closed_at), 'p')}</>
                        )}
                      </div>
                      <div className="text-sm">
                        Opening: ${shift.opening_balance.toFixed(2)}
                        {shift.closing_balance !== null && (
                          <> • Closing: ${shift.closing_balance.toFixed(2)}</>
                        )}
                      </div>
                      {shift.variance !== null && (
                        <div
                          className={`text-sm font-medium ${
                            Math.abs(shift.variance) > 10
                              ? 'text-destructive'
                              : shift.variance !== 0
                              ? 'text-yellow-600'
                              : 'text-green-600'
                          }`}
                        >
                          Variance: ${shift.variance.toFixed(2)}
                        </div>
                      )}
                    </div>
                    <div className="flex items-center gap-4">
                      {getStatusBadge(shift.status)}
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleViewDetails(shift)}
                      >
                        <Eye className="h-4 w-4" />
                      </Button>
                      {shift.status !== 'open' && (
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleViewReport(shift.id)}
                        >
                          <FileText className="h-4 w-4" />
                        </Button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </ScrollArea>
          )}
        </CardContent>
      </Card>

      {showOpenDialog && (
        <ShiftDialog
          open={showOpenDialog}
          onClose={() => setShowOpenDialog(false)}
          onShiftOpened={handleShiftOpened}
        />
      )}

      {selectedShift && (
        <ShiftDetailsDialog
          open={showDetails}
          onClose={() => setShowDetails(false)}
          shiftId={selectedShift.id}
          onShiftClosed={loadShifts}
        />
      )}
    </>
  )
}
