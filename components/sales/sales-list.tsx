'use client'

import { useState, useEffect } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { ScrollArea } from '@/components/ui/scroll-area'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Eye, Download } from 'lucide-react'
import { format } from 'date-fns'
import { toast } from 'sonner'
import { getSales } from '@/lib/actions/sales'
import { getBranches } from '@/lib/actions/branches'
import { exportToCSV } from '@/lib/utils/export-utils'
import { useCurrentUser } from '@/lib/hooks/use-auth'
import { Sale, Branch } from '@/db/schema'
import { SaleDetailsDialog } from './sale-details-dialog'

export function SalesList() {
  const { user } = useCurrentUser()
  const [sales, setSales] = useState<Sale[]>([])
  const [totalSales, setTotalSales] = useState(0)
  const [branches, setBranches] = useState<Branch[]>([])
  const [loading, setLoading] = useState(false)
  const [selectedBranch, setSelectedBranch] = useState<string>('all')
  const [selectedSale, setSelectedSale] = useState<Sale | null>(null)
  const [showDetails, setShowDetails] = useState(false)

  useEffect(() => {
    loadBranches()
  }, [])

  useEffect(() => {
    loadSales()
  }, [selectedBranch])

  const loadBranches = async () => {
    const result = await getBranches()
    if (result.success) {
      setBranches(result.data ?? [])
    }
  }

  const loadSales = async () => {
    setLoading(true)

    try {
      const result = await getSales({
        branch_id: selectedBranch === 'all' ? undefined : selectedBranch,
      })

      if (result.success) {
        setSales(result.data ?? [])
        setTotalSales(result.meta?.total ?? (result.data?.length ?? 0))
      } else {
        toast.error(result.error || 'Failed to load sales')
      }
    } catch (error) {
      toast.error('Failed to load sales')
    } finally {
      setLoading(false)
    }
  }

  const handleViewDetails = (sale: Sale) => {
    setSelectedSale(sale)
    setShowDetails(true)
  }

  const handleExport = () => {
    const data = sales.map((sale) => ({
      'Sale Number': sale.sale_number,
      'Date': format(new Date(sale.sale_date), 'yyyy-MM-dd HH:mm'),
      'Branch': sale.branch_id,
      'Cashier': sale.cashier_id,
      'Customer': sale.customer_name || 'N/A',
      'Payment Method': sale.payment_method,
      'Cash Amount': sale.cash_amount.toFixed(2),
      'Card Amount': sale.card_amount.toFixed(2),
      'Total Amount': sale.total_amount.toFixed(2),
    }))

    exportToCSV(data, `sales-${format(new Date(), 'yyyy-MM-dd')}`)
    toast.success('Sales exported successfully')
  }

  return (
    <>
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle>All Sales</CardTitle>
            <div className="flex gap-2">
              <Select value={selectedBranch} onValueChange={setSelectedBranch}>
                <SelectTrigger className="w-[200px]">
                  <SelectValue placeholder="Select branch" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Branches</SelectItem>
                  {branches.map((branch) => (
                    <SelectItem key={branch.id} value={branch.id}>
                      {branch.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Button onClick={handleExport} disabled={sales.length === 0}>
                <Download className="mr-2 h-4 w-4" />
                Export
              </Button>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="text-center py-8 text-muted-foreground">
              Loading sales...
            </div>
          ) : sales.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              No sales found
            </div>
          ) : (
            <ScrollArea className="h-[600px]">
              <div className="space-y-3">
                {sales.map((sale) => (
                  <div
                    key={sale.id}
                    className="flex items-center justify-between p-4 border rounded-lg hover:bg-muted/50 transition-colors"
                  >
                    <div className="space-y-1">
                      <div className="font-medium">{sale.sale_number}</div>
                      <div className="text-sm text-muted-foreground">
                        {format(new Date(sale.sale_date), 'PPp')}
                      </div>
                      {sale.customer_name && (
                        <div className="text-sm text-muted-foreground">
                          Customer: {sale.customer_name}
                        </div>
                      )}
                    </div>
                    <div className="flex items-center gap-4">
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
                      <div className="text-right">
                        <div className="font-bold text-lg">
                          ${sale.total_amount.toFixed(2)}
                        </div>
                        {sale.payment_method === 'mixed' && (
                          <div className="text-xs text-muted-foreground">
                            Cash: ${sale.cash_amount.toFixed(2)} | Card: $
                            {sale.card_amount.toFixed(2)}
                          </div>
                        )}
                      </div>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleViewDetails(sale)}
                      >
                        <Eye className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            </ScrollArea>
          )}
          <div className="pt-4 text-sm text-muted-foreground">
            Showing {sales.length} of {totalSales} sales
          </div>
        </CardContent>
      </Card>

      {selectedSale && (
        <SaleDetailsDialog
          open={showDetails}
          onClose={() => setShowDetails(false)}
          saleId={selectedSale.id}
        />
      )}
    </>
  )
}
