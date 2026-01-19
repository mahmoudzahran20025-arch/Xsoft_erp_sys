'use client'

import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { CreditCard, Banknote, Wallet } from 'lucide-react'

interface PaymentDialogProps {
  open: boolean
  onClose: () => void
  totalAmount: number
  onComplete: (data: {
    payment_method: 'cash' | 'card' | 'mixed'
    cash_amount: number
    card_amount: number
    customer_name?: string
  }) => void
  loading?: boolean
}

export function PaymentDialog({
  open,
  onClose,
  totalAmount,
  onComplete,
  loading,
}: PaymentDialogProps) {
  const [paymentMethod, setPaymentMethod] = useState<'cash' | 'card' | 'mixed'>('cash')
  const [cashAmount, setCashAmount] = useState(totalAmount)
  const [cardAmount, setCardAmount] = useState(0)
  const [customerName, setCustomerName] = useState('')
  const [cashReceived, setCashReceived] = useState(totalAmount)

  const handlePaymentMethodChange = (method: 'cash' | 'card' | 'mixed') => {
    setPaymentMethod(method)
    
    if (method === 'cash') {
      setCashAmount(totalAmount)
      setCardAmount(0)
      setCashReceived(totalAmount)
    } else if (method === 'card') {
      setCashAmount(0)
      setCardAmount(totalAmount)
    } else {
      // Mixed - split evenly by default
      const half = totalAmount / 2
      setCashAmount(half)
      setCardAmount(half)
      setCashReceived(half)
    }
  }

  const handleCashAmountChange = (value: number) => {
    setCashAmount(value)
    if (paymentMethod === 'mixed') {
      setCardAmount(totalAmount - value)
    }
  }

  const handleCardAmountChange = (value: number) => {
    setCardAmount(value)
    if (paymentMethod === 'mixed') {
      setCashAmount(totalAmount - value)
    }
  }

  const change = cashReceived - cashAmount

  const handleComplete = () => {
    onComplete({
      payment_method: paymentMethod,
      cash_amount: cashAmount,
      card_amount: cardAmount,
      customer_name: customerName || undefined,
    })
  }

  const isValid = () => {
    if (paymentMethod === 'cash') {
      return cashAmount === totalAmount && cashReceived >= cashAmount
    } else if (paymentMethod === 'card') {
      return cardAmount === totalAmount
    } else {
      return cashAmount + cardAmount === totalAmount && cashAmount > 0 && cardAmount > 0
    }
  }

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Payment</DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          {/* Total amount */}
          <div className="p-4 bg-primary/10 rounded-lg">
            <div className="text-sm text-muted-foreground">Total Amount</div>
            <div className="text-3xl font-bold">${totalAmount.toFixed(2)}</div>
          </div>

          {/* Customer name (optional) */}
          <div className="space-y-2">
            <Label htmlFor="customer_name">Customer Name (Optional)</Label>
            <Input
              id="customer_name"
              value={customerName}
              onChange={(e) => setCustomerName(e.target.value)}
              placeholder="Enter customer name"
            />
          </div>

          {/* Payment method tabs */}
          <Tabs value={paymentMethod} onValueChange={(v) => handlePaymentMethodChange(v as any)}>
            <TabsList className="grid w-full grid-cols-3">
              <TabsTrigger value="cash">
                <Banknote className="h-4 w-4 mr-2" />
                Cash
              </TabsTrigger>
              <TabsTrigger value="card">
                <CreditCard className="h-4 w-4 mr-2" />
                Card
              </TabsTrigger>
              <TabsTrigger value="mixed">
                <Wallet className="h-4 w-4 mr-2" />
                Mixed
              </TabsTrigger>
            </TabsList>

            <TabsContent value="cash" className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="cash_received">Cash Received</Label>
                <Input
                  id="cash_received"
                  type="number"
                  step="0.01"
                  value={cashReceived}
                  onChange={(e) => setCashReceived(parseFloat(e.target.value) || 0)}
                  placeholder="0.00"
                />
              </div>
              
              {change >= 0 && (
                <div className="p-3 bg-muted rounded-lg">
                  <div className="text-sm text-muted-foreground">Change</div>
                  <div className="text-2xl font-bold text-green-600">
                    ${change.toFixed(2)}
                  </div>
                </div>
              )}
            </TabsContent>

            <TabsContent value="card" className="space-y-4">
              <div className="p-3 bg-muted rounded-lg text-center">
                <div className="text-sm text-muted-foreground mb-2">
                  Card Payment
                </div>
                <div className="text-2xl font-bold">
                  ${cardAmount.toFixed(2)}
                </div>
              </div>
            </TabsContent>

            <TabsContent value="mixed" className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="cash_amount">Cash Amount</Label>
                <Input
                  id="cash_amount"
                  type="number"
                  step="0.01"
                  value={cashAmount}
                  onChange={(e) => handleCashAmountChange(parseFloat(e.target.value) || 0)}
                  placeholder="0.00"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="card_amount">Card Amount</Label>
                <Input
                  id="card_amount"
                  type="number"
                  step="0.01"
                  value={cardAmount}
                  onChange={(e) => handleCardAmountChange(parseFloat(e.target.value) || 0)}
                  placeholder="0.00"
                />
              </div>

              {cashAmount + cardAmount !== totalAmount && (
                <div className="text-sm text-destructive">
                  Total must equal ${totalAmount.toFixed(2)}
                </div>
              )}
            </TabsContent>
          </Tabs>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={onClose} disabled={loading}>
            Cancel
          </Button>
          <Button onClick={handleComplete} disabled={!isValid() || loading}>
            {loading ? 'Processing...' : 'Complete Sale'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
