'use client'

import { useState, useEffect } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Calendar } from '@/components/ui/calendar'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Badge } from '@/components/ui/badge'
import { ScrollArea } from '@/components/ui/scroll-area'
import {
  CalendarIcon,
  Download,
  TrendingUp,
  TrendingDown,
  DollarSign,
  ShoppingCart,
  CreditCard,
  Banknote,
} from 'lucide-react'
import { format } from 'date-fns'
import { toast } from 'sonner'
import { getSales, getSalesSummary } from '@/lib/actions/sales'
import { getBranches } from '@/lib/actions/branches'
import { exportToCSV } from '@/lib/utils/export-utils'
import { useCurrentUser } from '@/lib/hooks/use-auth'
import { Sale, Branch } from '@/db/schema'
import { SalesChart } from './sales-chart'
import { cn } from '@/lib/utils'

export function SalesReport() {
  const { user } = useCurrentUser()
  const [sales, setSales] = useState<Sale[]>([])
  const [branches, setBranches] = useState<Branch[]>([])
  const [summary, setSummary] = useState<any>(null)
  const [loading, setLoading] = useState(false)
  
  // Filters
  const [selectedBranch, setSelectedBranch] = useState<string>('all')
  const [dateFrom, setDateFrom] = useState<Date>(
    new Date(new Date().setDate(new Date().getDate() - 7))
  )
  const [dateTo, setDateTo] = useState<Date>(new Date())

  useEffect(() => {
    loadBranches()
  }, [])

  useEffect(() => {
    loadSalesData()
  }, [selectedBranch, dateFrom, dateTo])

  const loadBranches = async () => {
    const result = await getBranches()
    if (result.success) {
      setBranches(result.data)
    }
  }

  const loadSalesData = async () => {
    setLoading(true)

    try {
      // Load sales
      const salesResult = await getSales({
        branch_id: selectedBranch === 'all' ? undefined : selectedBranch,
        date_from: dateFrom,
        date_to: dateTo,
      })

      if (salesResult.success) {
        setSales(salesResult.data)
      }

      // Load summary
      const summaryResult = await getSalesSummary({
        branch_id: selectedBranch === 'all' ? undefined : selectedBranch,
        date_from: dateFrom,
        date_to: dateTo,
      })

      if (summaryResult.success) {
        setSummary(summaryResult.data)
      }
    } catch (error) {
      toast.error('Failed to load sales data')
    } finally {
      setLoading(false)
    }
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

    exportToCSV(data, `sales-report-${format(new Date(), 'yyyy-MM-dd')}`)
    toast.success('Report exported successfully')
  }

  return (
    <div className="space-y-6">
      {/* Filters */}
      <Card>
        <CardHeader>
          <CardTitle>Filters</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex flex-wrap gap-4">
            {/* Branch filter */}
            <div className="flex-1 min-w-[200px]">
              <Select value={selectedBranch} onValueChange={setSelectedBranch}>
                <SelectTrigger>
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
            </div>

            {/* Date from */}
            <Popover>
              <PopoverTrigger asChild>
                <Button variant="outline" className="min-w-[200px] justify-start">
                  <CalendarIcon className="mr-2 h-4 w-4" />
                  {format(dateFrom, 'PPP')}
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-auto p-0">
                <Calendar
                  mode="single"
                  selected={dateFrom}
                  onSelect={(date) => date && setDateFrom(date)}
                  initialFocus
                />
              </PopoverContent>
            </Popover>

            {/* Date to */}
            <Popover>
              <PopoverTrigger asChild>
                <Button variant="outline" className="min-w-[200px] justify-start">
                  <CalendarIcon className="mr-2 h-4 w-4" />
                  {format(dateTo, 'PPP')}
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-auto p-0">
                <Calendar
                  mode="single"
                  selected={dateTo}
                  onSelect={(date) => date && setDateTo(date)}
                  initialFocus
                />
              </PopoverContent>
            </Popover>

            {/* Export button */}
            <Button onClick={handleExport} disabled={sales.length === 0}>
              <Download className="mr-2 h-4 w-4" />
              Export CSV
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Summary KPIs */}
      {summary && (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total Sales</CardTitle>
              <ShoppingCart className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{summary.total_sales || 0}</div>
              <p className="text-xs text-muted-foreground">
                Number of transactions
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total Revenue</CardTitle>
              <DollarSign className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">
                ${(summary.total_revenue || 0).toFixed(2)}
              </div>
              <p className="text-xs text-muted-foreground">
                All payment methods
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Cash Sales</CardTitle>
              <Banknote className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">
                ${(summary.cash_sales || 0).toFixed(2)}
              </div>
              <p className="text-xs text-muted-foreground">
                Cash payments
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Card Sales</CardTitle>
              <CreditCard className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">
                ${(summary.card_sales || 0).toFixed(2)}
              </div>
              <p className="text-xs text-muted-foreground">
                Card payments
              </p>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Sales chart */}
      <Card>
        <CardHeader>
          <CardTitle>Sales Trend</CardTitle>
        </CardHeader>
        <CardContent>
          <SalesChart sales={sales} />
        </CardContent>
      </Card>

      {/* Sales list */}
      <Card>
        <CardHeader>
          <CardTitle>Recent Sales</CardTitle>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="text-center py-8 text-muted-foreground">
              Loading sales...
            </div>
          ) : sales.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              No sales found for the selected period
            </div>
          ) : (
            <ScrollArea className="h-[400px]">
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
                    </div>
                  </div>
                ))}
              </div>
            </ScrollArea>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
