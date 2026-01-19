'use client'

import { useState, useEffect } from 'react'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Badge } from '@/components/ui/badge'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Plus, Trash2 } from 'lucide-react'
import { format } from 'date-fns'
import { toast } from 'sonner'
import { getShiftById, closeShift, addShiftExpense, deleteShiftExpense } from '@/lib/actions/shifts'
import { getSalesByShift } from '@/lib/actions/sales'

interface ShiftDetailsDialogProps {
  open: boolean
  onClose: () => void
  shiftId: string
  onShiftClosed?: () => void
}

export function ShiftDetailsDialog({
  open,
  onClose,
  shiftId,
  onShiftClosed,
}: ShiftDetailsDialogProps) {
  const [shift, setShift] = useState<any>(null)
  const [sales, setSales] = useState<any[]>([])
  const [loading, setLoading] = useState(false)
  const [closing, setClosing] = useState(false)
  const [closingBalance, setClosingBalance] = useState('')
  const [notes, setNotes] = useState('')
  
  // Expense form state
  const [showExpenseForm, setShowExpenseForm] = useState(false)
  const [expenseAmount, setExpenseAmount] = useState('')
  const [expenseCategory, setExpenseCategory] = useState('')
  const [expenseNotes, setExpenseNotes] = useState('')
  const [addingExpense, setAddingExpense] = useState(false)

  useEffect(() => {
    if (open && shiftId) {
      loadShiftDetails()
      loadShiftSales()
    }
  }, [open, shiftId])

  const loadShiftDetails = async () => {
    setLoading(true)

    try {
      const result = await getShiftById(shiftId)

      if (result.success && result.data) {
        setShift(result.data)
        setNotes(result.data.notes || '')
      } else {
        toast.error(result.error || 'Failed to load shift details')
      }
    } catch (error) {
      toast.error('Failed to load shift details')
    } finally {
      setLoading(false)
    }
  }

  const loadShiftSales = async () => {
    try {
      const result = await getSalesByShift(shiftId)

      if (result.success && result.data) {
        setSales(result.data)
      }
    } catch (error) {
      console.error('Failed to load shift sales:', error)
    }
  }

  const handleCloseShift = async () => {
    const balance = parseFloat(closingBalance)
    if (isNaN(balance) || balance < 0) {
      toast.error('Please enter a valid closing balance')
      return
    }

    setClosing(true)

    try {
      const result = await closeShift(shiftId, {
        closing_balance: balance,
        notes: notes || undefined,
      })

      if (result.success) {
        toast.success('Shift closed successfully')
        onShiftClosed?.()
        onClose()
      } else {
        toast.error(result.error || 'Failed to close shift')
      }
    } catch (error) {
      toast.error('Failed to close shift')
    } finally {
      setClosing(false)
    }
  }

  const handleAddExpense = async () => {
    const amount = parseFloat(expenseAmount)
    if (isNaN(amount) || amount <= 0) {
      toast.error('Please enter a valid amount')
      return
    }

    if (!expenseCategory.trim()) {
      toast.error('Please enter a category')
      return
    }

    if (!expenseNotes.trim()) {
      toast.error('Please enter notes')
      return
    }

    setAddingExpense(true)

    try {
      const result = await addShiftExpense(shiftId, {
        amount,
        category: expenseCategory,
        notes: expenseNotes,
      })

      if (result.success) {
        toast.success('Expense added successfully')
        setExpenseAmount('')
        setExpenseCategory('')
        setExpenseNotes('')
        setShowExpenseForm(false)
        loadShiftDetails()
      } else {
        toast.error(result.error || 'Failed to add expense')
      }
    } catch (error) {
      toast.error('Failed to add expense')
    } finally {
      setAddingExpense(false)
    }
  }

  const handleDeleteExpense = async (expenseId: string) => {
    if (!confirm('Are you sure you want to delete this expense?')) {
      return
    }

    try {
      const result = await deleteShiftExpense(expenseId)

      if (result.success) {
        toast.success('Expense deleted successfully')
        loadShiftDetails()
      } else {
        toast.error(result.error || 'Failed to delete expense')
      }
    } catch (error) {
      toast.error('Failed to delete expense')
    }
  }

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>Shift Details</DialogTitle>
        </DialogHeader>

        {loading ? (
          <div className="text-center py-8 text-muted-foreground">
            Loading...
          </div>
        ) : shift ? (
          <Tabs defaultValue="overview" className="w-full">
            <TabsList className="grid w-full grid-cols-3">
              <TabsTrigger value="overview">Overview</TabsTrigger>
              <TabsTrigger value="sales">Sales</TabsTrigger>
              <TabsTrigger value="expenses">Expenses</TabsTrigger>
            </TabsList>

            <TabsContent value="overview" className="space-y-6">
              {/* Shift info */}
              <div className="grid grid-cols-2 gap-4">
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

              {/* Financial summary */}
              <div className="border-t pt-4">
                <h3 className="font-semibold mb-3">Financial Summary</h3>
                <div className="space-y-2">
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Opening Balance</span>
                    <span className="font-medium">
                      ${shift.opening_balance.toFixed(2)}
                    </span>
                  </div>
                  {shift.total_sales !== null && (
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Total Sales</span>
                      <span className="font-medium">
                        ${shift.total_sales.toFixed(2)}
                      </span>
                    </div>
                  )}
                  {shift.total_expenses !== null && (
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Total Expenses</span>
                      <span className="font-medium">
                        ${shift.total_expenses.toFixed(2)}
                      </span>
                    </div>
                  )}
                  {shift.expected_closing !== null && (
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Expected Closing</span>
                      <span className="font-medium">
                        ${shift.expected_closing.toFixed(2)}
                      </span>
                    </div>
                  )}
                  {shift.closing_balance !== null && (
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Actual Closing</span>
                      <span className="font-medium">
                        ${shift.closing_balance.toFixed(2)}
                      </span>
                    </div>
                  )}
                  {shift.variance !== null && (
                    <div className="flex justify-between border-t pt-2">
                      <span className="font-semibold">Variance</span>
                      <span
                        className={`font-bold ${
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
              </div>

              {/* Close shift form */}
              {shift.status === 'open' && (
                <div className="border-t pt-4 space-y-4">
                  <h3 className="font-semibold">Close Shift</h3>
                  <div className="space-y-2">
                    <Label htmlFor="closing_balance">Closing Balance *</Label>
                    <Input
                      id="closing_balance"
                      type="number"
                      step="0.01"
                      value={closingBalance}
                      onChange={(e) => setClosingBalance(e.target.value)}
                      placeholder="0.00"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="notes">Notes</Label>
                    <Textarea
                      id="notes"
                      value={notes}
                      onChange={(e) => setNotes(e.target.value)}
                      placeholder="Any notes about this shift..."
                      rows={3}
                    />
                  </div>
                </div>
              )}
            </TabsContent>

            <TabsContent value="sales" className="space-y-4">
              {sales.length > 0 ? (
                <>
                  <div className="flex justify-between items-center">
                    <h3 className="font-semibold">Sales ({sales.length})</h3>
                    <div className="text-sm text-muted-foreground">
                      Total: ${sales.reduce((sum, sale) => sum + sale.total_amount, 0).toFixed(2)}
                    </div>
                  </div>
                  <ScrollArea className="h-[400px]">
                    <div className="space-y-2">
                      {sales.map((sale: any) => (
                        <div
                          key={sale.id}
                          className="flex justify-between items-center p-3 bg-muted/50 rounded-lg"
                        >
                          <div>
                            <div className="font-medium">{sale.sale_number}</div>
                            <div className="text-sm text-muted-foreground">
                              {format(new Date(sale.sale_date), 'p')}
                            </div>
                            <div className="text-xs text-muted-foreground">
                              {sale.payment_method}
                            </div>
                          </div>
                          <div className="text-right">
                            <div className="font-bold">
                              ${sale.total_amount.toFixed(2)}
                            </div>
                            {sale.payment_method === 'mixed' && (
                              <div className="text-xs text-muted-foreground">
                                Cash: ${sale.cash_amount.toFixed(2)} | Card: ${sale.card_amount.toFixed(2)}
                              </div>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  </ScrollArea>
                </>
              ) : (
                <div className="text-center py-8 text-muted-foreground">
                  No sales recorded for this shift
                </div>
              )}
            </TabsContent>

            <TabsContent value="expenses" className="space-y-4">
              {shift.status === 'open' && (
                <div className="flex justify-end">
                  <Button
                    size="sm"
                    onClick={() => setShowExpenseForm(!showExpenseForm)}
                  >
                    <Plus className="mr-2 h-4 w-4" />
                    Add Expense
                  </Button>
                </div>
              )}

              {showExpenseForm && shift.status === 'open' && (
                <div className="border rounded-lg p-4 space-y-4">
                  <h4 className="font-semibold">New Expense</h4>
                  <div className="space-y-2">
                    <Label htmlFor="expense_amount">Amount *</Label>
                    <Input
                      id="expense_amount"
                      type="number"
                      step="0.01"
                      value={expenseAmount}
                      onChange={(e) => setExpenseAmount(e.target.value)}
                      placeholder="0.00"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="expense_category">Category *</Label>
                    <Input
                      id="expense_category"
                      value={expenseCategory}
                      onChange={(e) => setExpenseCategory(e.target.value)}
                      placeholder="e.g., Supplies, Utilities, etc."
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="expense_notes">Notes *</Label>
                    <Textarea
                      id="expense_notes"
                      value={expenseNotes}
                      onChange={(e) => setExpenseNotes(e.target.value)}
                      placeholder="Description of the expense..."
                      rows={2}
                    />
                  </div>
                  <div className="flex gap-2">
                    <Button
                      variant="outline"
                      onClick={() => {
                        setShowExpenseForm(false)
                        setExpenseAmount('')
                        setExpenseCategory('')
                        setExpenseNotes('')
                      }}
                      disabled={addingExpense}
                    >
                      Cancel
                    </Button>
                    <Button onClick={handleAddExpense} disabled={addingExpense}>
                      {addingExpense ? 'Adding...' : 'Add Expense'}
                    </Button>
                  </div>
                </div>
              )}

              {shift.expenses && shift.expenses.length > 0 ? (
                <>
                  <div className="flex justify-between items-center">
                    <h3 className="font-semibold">Expenses ({shift.expenses.length})</h3>
                    <div className="text-sm text-muted-foreground">
                      Total: ${shift.expenses.reduce((sum: number, exp: any) => sum + exp.amount, 0).toFixed(2)}
                    </div>
                  </div>
                  <ScrollArea className="h-[400px]">
                    <div className="space-y-2">
                      {shift.expenses.map((expense: any) => (
                        <div
                          key={expense.id}
                          className="flex justify-between items-start p-3 bg-muted/50 rounded-lg"
                        >
                          <div className="flex-1">
                            <div className="font-medium">{expense.category}</div>
                            <div className="text-sm text-muted-foreground">
                              {expense.notes}
                            </div>
                            <div className="text-xs text-muted-foreground mt-1">
                              {format(new Date(expense.created_at), 'PPp')}
                            </div>
                          </div>
                          <div className="flex items-center gap-2">
                            <div className="font-bold">
                              ${expense.amount.toFixed(2)}
                            </div>
                            {shift.status === 'open' && (
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => handleDeleteExpense(expense.id)}
                              >
                                <Trash2 className="h-4 w-4 text-destructive" />
                              </Button>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  </ScrollArea>
                </>
              ) : (
                <div className="text-center py-8 text-muted-foreground">
                  No expenses recorded for this shift
                </div>
              )}
            </TabsContent>
          </Tabs>
        ) : (
          <div className="text-center py-8 text-muted-foreground">
            Shift not found
          </div>
        )}

        <DialogFooter>
          <Button variant="outline" onClick={onClose}>
            Close
          </Button>
          {shift?.status === 'open' && (
            <Button onClick={handleCloseShift} disabled={closing}>
              {closing ? 'Closing...' : 'Close Shift'}
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
