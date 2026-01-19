'use client'

import { useState, useEffect } from 'react'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Badge } from '@/components/ui/badge'
import { ScrollArea } from '@/components/ui/scroll-area'
import { format } from 'date-fns'
import { toast } from 'sonner'
import { getSaleById } from '@/lib/actions/sales'

interface SaleDetailsDialogProps {
  open: boolean
  onClose: () => void
  saleId: string
}

export function SaleDetailsDialog({
  open,
  onClose,
  saleId,
}: SaleDetailsDialogProps) {
  const [sale, setSale] = useState<any>(null)
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    if (open && saleId) {
      loadSaleDetails()
    }
  }, [open, saleId])

  const loadSaleDetails = async () => {
    setLoading(true)

    try {
      const result = await getSaleById(saleId)

      if (result.success) {
        setSale(result.data)
      } else {
        toast.error(result.error || 'Failed to load sale details')
      }
    } catch (error) {
      toast.error('Failed to load sale details')
    } finally {
      setLoading(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>Sale Details</DialogTitle>
        </DialogHeader>

        {loading ? (
          <div className="text-center py-8 text-muted-foreground">
            Loading...
          </div>
        ) : sale ? (
          <div className="space-y-6">
            {/* Sale info */}
            <div className="grid grid-cols-2 gap-4">
              <div>
                <div className="text-sm text-muted-foreground">Sale Number</div>
                <div className="font-medium">{sale.sale_number}</div>
              </div>
              <div>
                <div className="text-sm text-muted-foreground">Date</div>
                <div className="font-medium">
                  {format(new Date(sale.sale_date), 'PPp')}
                </div>
              </div>
              <div>
                <div className="text-sm text-muted-foreground">Payment Method</div>
                <Badge
                  variant={
                    sale.payment_method === 'cash'
                      ? 'default'
                      : sale.payment_method === 'card'
                      ? 'secondary'
                      : 'outline'
                  }
                >
                  {sale.payment_method}
                </Badge>
              </div>
              {sale.customer_name && (
                <div>
                  <div className="text-sm text-muted-foreground">Customer</div>
                  <div className="font-medium">{sale.customer_name}</div>
                </div>
              )}
            </div>

            {/* Payment breakdown */}
            <div className="border-t pt-4">
              <h3 className="font-semibold mb-3">Payment Breakdown</h3>
              <div className="space-y-2">
                {sale.cash_amount > 0 && (
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Cash Amount</span>
                    <span className="font-medium">
                      ${sale.cash_amount.toFixed(2)}
                    </span>
                  </div>
                )}
                {sale.card_amount > 0 && (
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Card Amount</span>
                    <span className="font-medium">
                      ${sale.card_amount.toFixed(2)}
                    </span>
                  </div>
                )}
                <div className="flex justify-between text-lg font-bold border-t pt-2">
                  <span>Total</span>
                  <span>${sale.total_amount.toFixed(2)}</span>
                </div>
              </div>
            </div>

            {/* Sale items */}
            {sale.items && sale.items.length > 0 && (
              <div className="border-t pt-4">
                <h3 className="font-semibold mb-3">Items</h3>
                <ScrollArea className="h-[200px]">
                  <div className="space-y-2">
                    {sale.items.map((item: any) => (
                      <div
                        key={item.id}
                        className="flex justify-between items-center p-3 bg-muted/50 rounded-lg"
                      >
                        <div>
                          <div className="font-medium">{item.product_id}</div>
                          <div className="text-sm text-muted-foreground">
                            ${item.unit_price.toFixed(2)} × {item.quantity}
                          </div>
                        </div>
                        <div className="font-bold">
                          ${item.total_price.toFixed(2)}
                        </div>
                      </div>
                    ))}
                  </div>
                </ScrollArea>
              </div>
            )}
          </div>
        ) : (
          <div className="text-center py-8 text-muted-foreground">
            Sale not found
          </div>
        )}
      </DialogContent>
    </Dialog>
  )
}
