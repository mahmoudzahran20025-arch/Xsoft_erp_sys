'use client'

import { useState, useEffect } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { format } from 'date-fns'
import { Download, Printer } from 'lucide-react'
import { getShiftById } from '@/lib/actions/shifts'
import { getSalesByShift } from '@/lib/actions/sales'
import { toast } from 'sonner'

interface ShiftReportProps {
  shiftId: string
}

export function ShiftReport({ shiftId }: ShiftReportProps) {
  const [shift, setShift] = useState<any>(null)
  const [sales, setSales] = useState<any[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    loadShiftData()
  }, [shiftId])

  const loadShiftData = async () => {
    setLoading(true)

    try {
      const [shiftResult, salesResult] = await Promise.all([
        getShiftById(shiftId),
        getSalesByShift(shiftId),
      ])

      if (shiftResult.success) {
        setShift(shiftResult.data)
      } else {
        toast.error(shiftResult.error || 'Failed to load shift')
      }

      if (salesResult.success && salesResult.data) {
        setSales(salesResult.data)
      }
    } catch (error) {
      toast.error('Failed to load shift data')
    } finally {
      setLoading(false)
    }
  }

  const handlePrint = () => {
    window.print()
  }

  const handleExport = () => {
    // TODO: Implement CSV export
    toast.info('Export functionality coming soon')
  }

  if (loading) {
    return (
      <Card>
        <CardContent className="py-8">
          <div className="text-center text-muted-foreground">Loading shift report...</div>
        </CardContent>
      </Card>
    )
  }

  if (!shift) {
    return (
      <Card>
        <CardContent className="py-8">
          <div className="text-center text-muted-foreground">Shift not found</div>
        </CardContent>
      </Card>
    )
  }

  return (
    <div className="space-y-6">
      {/* Header with actions */}
      <div className="flex justify-between items-center print:hidden">
        <h2 className="text-2xl font-bold">Shift Report</h2>
        <div className="flex gap-2">
          <Button variant="outline" onClick={handleExport}>
            <Download className="mr-2 h-4 w-4" />
            Export
          </Button>
          <Button variant="outline" onClick={handlePrint}>
            <Printer className="mr-2 h-4 w-4" />
            Print
          </Button>
        </div>
      </div>

      {/* Shift Information */}
      <Card>
        <CardHeader>
          <CardTitle>Shift Information</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div>
              <div className="text-sm text-muted-foreground">Date</div>
              <div className="font-medium">
                {format(new Date(shift.shift_date), 'PPP')}
              </div>
            </div>
            <div>
              <div className="text-sm text-muted-foreground">Status</div>
              <Badge
                variant={
                  shift.status === 'open'
                    ? 'default'
                    : shift.status === 'closed'
                    ? 'secondary'
                    : 'outline'
                }
              >
                {shift.status}
              </Badge>
            </div>
            <div>
              <div className="text-sm text-muted-foreground">Opened At</div>
              <div className="font-medium">
                {format(new Date(shift.opened_at), 'p')}
              </div>
            </div>
            {shift.closed_at && (
              <div>
                <div className="text-sm text-muted-foreground">Closed At</div>
                <div className="font-medium">
                  {format(new Date(shift.closed_at), 'p')}
                </div>
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Financial Summary */}
      <Card>
        <CardHeader>
          <CardTitle>Financial Summary</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            <div className="flex justify-between py-2 border-b">
              <span className="text-muted-foreground">Opening Balance</span>
              <span className="font-medium">${shift.opening_balance.toFixed(2)}</span>
            </div>
            {shift.total_sales !== null && (
              <div className="flex justify-between py-2 border-b">
                <span className="text-muted-foreground">Total Sales</span>
                <span className="font-medium text-green-600">
                  +${shift.total_sales.toFixed(2)}
                </span>
              </div>
            )}
            {shift.total_expenses !== null && (
              <div className="flex justify-between py-2 border-b">
                <span className="text-muted-foreground">Total Expenses</span>
                <span className="font-medium text-red-600">
                  -${shift.total_expenses.toFixed(2)}
                </span>
              </div>
            )}
            {shift.expected_closing !== null && (
              <div className="flex justify-between py-2 border-b">
                <span className="font-semibold">Expected Closing</span>
                <span className="font-semibold">
                  ${shift.expected_closing.toFixed(2)}
                </span>
              </div>
            )}
            {shift.closing_balance !== null && (
              <div className="flex justify-between py-2 border-b">
                <span className="font-semibold">Actual Closing</span>
                <span className="font-semibold">
                  ${shift.closing_balance.toFixed(2)}
                </span>
              </div>
            )}
            {shift.variance !== null && (
              <div className="flex justify-between py-3 bg-muted/50 px-4 rounded-lg">
                <span className="font-bold">Variance</span>
                <span
                  className={`font-bold text-lg ${
                    Math.abs(shift.variance) > 10
                      ? 'text-destructive'
                      : shift.variance !== 0
                      ? 'text-yellow-600'
                      : 'text-green-600'
                  }`}
                >
                  ${shift.variance.toFixed(2)}
                </span>
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Sales Breakdown */}
      {sales.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Sales Breakdown ({sales.length} transactions)</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              {sales.map((sale: any) => (
                <div
                  key={sale.id}
                  className="flex justify-between items-center p-3 bg-muted/50 rounded-lg"
                >
                  <div>
                    <div className="font-medium">{sale.sale_number}</div>
                    <div className="text-sm text-muted-foreground">
                      {format(new Date(sale.sale_date), 'p')} • {sale.payment_method}
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="font-bold">${sale.total_amount.toFixed(2)}</div>
                    {sale.payment_method === 'mixed' && (
                      <div className="text-xs text-muted-foreground">
                        Cash: ${sale.cash_amount.toFixed(2)} | Card: $
                        {sale.card_amount.toFixed(2)}
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>

            {/* Payment method summary */}
            <div className="mt-6 pt-4 border-t">
              <h4 className="font-semibold mb-3">Payment Method Summary</h4>
              <div className="grid grid-cols-3 gap-4">
                <div className="text-center p-3 bg-muted/50 rounded-lg">
                  <div className="text-sm text-muted-foreground">Cash</div>
                  <div className="font-bold">
                    $
                    {sales
                      .reduce((sum, sale) => sum + (sale.cash_amount || 0), 0)
                      .toFixed(2)}
                  </div>
                </div>
                <div className="text-center p-3 bg-muted/50 rounded-lg">
                  <div className="text-sm text-muted-foreground">Card</div>
                  <div className="font-bold">
                    $
                    {sales
                      .reduce((sum, sale) => sum + (sale.card_amount || 0), 0)
                      .toFixed(2)}
                  </div>
                </div>
                <div className="text-center p-3 bg-muted/50 rounded-lg">
                  <div className="text-sm text-muted-foreground">Total</div>
                  <div className="font-bold">
                    ${sales.reduce((sum, sale) => sum + sale.total_amount, 0).toFixed(2)}
                  </div>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Expenses Breakdown */}
      {shift.expenses && shift.expenses.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Expenses Breakdown ({shift.expenses.length} items)</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              {shift.expenses.map((expense: any) => (
                <div
                  key={expense.id}
                  className="flex justify-between items-start p-3 bg-muted/50 rounded-lg"
                >
                  <div className="flex-1">
                    <div className="font-medium">{expense.category}</div>
                    <div className="text-sm text-muted-foreground">{expense.notes}</div>
                    <div className="text-xs text-muted-foreground mt-1">
                      {format(new Date(expense.created_at), 'PPp')}
                    </div>
                  </div>
                  <div className="font-bold">${expense.amount.toFixed(2)}</div>
                </div>
              ))}
            </div>

            <div className="mt-4 pt-4 border-t flex justify-between">
              <span className="font-semibold">Total Expenses</span>
              <span className="font-bold">
                $
                {shift.expenses
                  .reduce((sum: number, exp: any) => sum + exp.amount, 0)
                  .toFixed(2)}
              </span>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Notes */}
      {shift.notes && (
        <Card>
          <CardHeader>
            <CardTitle>Notes</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-muted-foreground whitespace-pre-wrap">{shift.notes}</p>
          </CardContent>
        </Card>
      )}
    </div>
  )
}
