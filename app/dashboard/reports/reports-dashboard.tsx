'use client'

import { useState, useEffect } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Calendar } from '@/components/ui/calendar'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { Badge } from '@/components/ui/badge'
import { ScrollArea } from '@/components/ui/scroll-area'
import {
  CalendarIcon,
  Download,
  Package,
  DollarSign,
  TrendingDown,
  Banknote,
  Filter,
} from 'lucide-react'
import { format } from 'date-fns'
import { toast } from 'sonner'
import {
  getInventoryReport,
  getSalesReport,
  getVarianceReport,
  getCashFlowReport,
  ReportFilters,
} from '@/lib/actions/reports'
import { getBranches } from '@/lib/actions/branches'
import { getCategories } from '@/lib/actions/categories'
import { exportToCSV } from '@/lib/utils/export-utils'
import { Branch, Category } from '@/db/schema'
import {
  BarChart,
  Bar,
  LineChart,
  Line,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from 'recharts'

const COLORS = ['#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#ec4899']

export function ReportsDashboard() {
  const [activeTab, setActiveTab] = useState('inventory')
  const [branches, setBranches] = useState<Branch[]>([])
  const [categories, setCategories] = useState<Category[]>([])
  const [loading, setLoading] = useState(false)

  // Filters
  const [selectedBranches, setSelectedBranches] = useState<string[]>([])
  const [selectedCategories, setSelectedCategories] = useState<string[]>([])
  const [dateFrom, setDateFrom] = useState<Date>(
    new Date(new Date().setDate(new Date().getDate() - 30))
  )
  const [dateTo, setDateTo] = useState<Date>(new Date())

  // Report data
  const [inventoryData, setInventoryData] = useState<any[]>([])
  const [salesData, setSalesData] = useState<any[]>([])
  const [varianceData, setVarianceData] = useState<any[]>([])
  const [cashFlowData, setCashFlowData] = useState<any[]>([])

  useEffect(() => {
    loadFilters()
  }, [])

  useEffect(() => {
    loadReportData()
  }, [activeTab, selectedBranches, selectedCategories, dateFrom, dateTo])

  const loadFilters = async () => {
    const branchesData = await getBranches()
    const categoriesData = await getCategories()

    setBranches(branchesData)
    setCategories(categoriesData)
  }

  const loadReportData = async () => {
    setLoading(true)

    const filters: ReportFilters = {
      date_from: dateFrom,
      date_to: dateTo,
      branch_ids: selectedBranches.length > 0 ? selectedBranches : undefined,
      category_ids: selectedCategories.length > 0 ? selectedCategories : undefined,
    }

    try {
      switch (activeTab) {
        case 'inventory':
          const inventoryResult = await getInventoryReport(filters)
          if (inventoryResult.success && inventoryResult.data) {
            setInventoryData(inventoryResult.data || [])
          }
          break

        case 'sales':
          const salesResult = await getSalesReport(filters)
          if (salesResult.success && salesResult.data) {
            setSalesData(salesResult.data || [])
          }
          break

        case 'variance':
          const varianceResult = await getVarianceReport(filters)
          if (varianceResult.success && varianceResult.data) {
            setVarianceData(varianceResult.data || [])
          }
          break

        case 'cashflow':
          const cashFlowResult = await getCashFlowReport(filters)
          if (cashFlowResult.success && cashFlowResult.data) {
            setCashFlowData(cashFlowResult.data || [])
          }
          break
      }
    } catch (error) {
      console.error('Error loading report data:', error)
      toast.error('Failed to load report data')
    } finally {
      setLoading(false)
    }
  }

  const handleExport = () => {
    let data: any[] = []
    let filename = ''

    switch (activeTab) {
      case 'inventory':
        data = inventoryData
        filename = 'inventory-report'
        break
      case 'sales':
        data = salesData
        filename = 'sales-report'
        break
      case 'variance':
        data = varianceData
        filename = 'variance-report'
        break
      case 'cashflow':
        data = cashFlowData
        filename = 'cashflow-report'
        break
    }

    if (data.length === 0) {
      toast.error('No data to export')
      return
    }

    exportToCSV(data, `${filename}-${format(new Date(), 'yyyy-MM-dd')}`)
    toast.success('Report exported successfully')
  }

  // Prepare chart data
  const getInventoryChartData = () => {
    const categoryTotals = inventoryData.reduce((acc, item) => {
      const category = item.category_name
      if (!acc[category]) {
        acc[category] = 0
      }
      acc[category] += item.inventory_value
      return acc
    }, {} as Record<string, number>)

    return Object.entries(categoryTotals).map(([name, value]) => ({
      name,
      value,
    }))
  }

  const getSalesChartData = () => {
    const dateTotals = salesData.reduce((acc, item) => {
      const date = item.date
      if (!acc[date]) {
        acc[date] = { date, revenue: 0, profit: 0 }
      }
      acc[date].revenue += item.revenue
      acc[date].profit += item.profit
      return acc
    }, {} as Record<string, any>)

    return Object.values(dateTotals).sort((a: any, b: any) =>
      a.date.localeCompare(b.date)
    )
  }

  const getVarianceChartData = () => {
    return varianceData
      .slice(0, 10)
      .map((item) => ({
        product: item.product_name.substring(0, 15),
        variance: Math.abs(item.variance_percentage),
      }))
  }

  return (
    <div className="space-y-6">
      {/* Filters */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Filter className="h-5 w-5" />
            Filters
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex flex-wrap gap-4">
            {/* Branch filter */}
            <div className="flex-1 min-w-[200px]">
              <Select
                value={selectedBranches[0] || 'all'}
                onValueChange={(value) =>
                  setSelectedBranches(value === 'all' ? [] : [value])
                }
              >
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

            {/* Category filter */}
            <div className="flex-1 min-w-[200px]">
              <Select
                value={selectedCategories[0] || 'all'}
                onValueChange={(value) =>
                  setSelectedCategories(value === 'all' ? [] : [value])
                }
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select category" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Categories</SelectItem>
                  {categories.map((category) => (
                    <SelectItem key={category.id} value={category.id}>
                      {category.name}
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
            <Button onClick={handleExport}>
              <Download className="mr-2 h-4 w-4" />
              Export CSV
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Report Tabs */}
      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList className="grid w-full grid-cols-4">
          <TabsTrigger value="inventory">
            <Package className="mr-2 h-4 w-4" />
            Inventory
          </TabsTrigger>
          <TabsTrigger value="sales">
            <DollarSign className="mr-2 h-4 w-4" />
            Sales
          </TabsTrigger>
          <TabsTrigger value="variance">
            <TrendingDown className="mr-2 h-4 w-4" />
            Variance
          </TabsTrigger>
          <TabsTrigger value="cashflow">
            <Banknote className="mr-2 h-4 w-4" />
            Cash Flow
          </TabsTrigger>
        </TabsList>

        {/* Inventory Report */}
        <TabsContent value="inventory" className="space-y-6">
          {/* Chart */}
          <Card>
            <CardHeader>
              <CardTitle>Inventory Value by Category</CardTitle>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={300}>
                <PieChart>
                  <Pie
                    data={getInventoryChartData()}
                    cx="50%"
                    cy="50%"
                    labelLine={false}
                    label={(_entry) => `${_entry.name}: $${_entry.value.toFixed(0)}`}
                    outerRadius={80}
                    fill="#8884d8"
                    dataKey="value"
                  >
                    {getInventoryChartData().map((_entry, index) => (
                      <Cell
                        key={`cell-${index}`}
                        fill={COLORS[index % COLORS.length]}
                      />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>

          {/* Table */}
          <Card>
            <CardHeader>
              <CardTitle>Inventory Details</CardTitle>
            </CardHeader>
            <CardContent>
              {loading ? (
                <div className="text-center py-8">Loading...</div>
              ) : inventoryData.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground">
                  No inventory data found
                </div>
              ) : (
                <ScrollArea className="h-[400px]">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Product</TableHead>
                        <TableHead>Category</TableHead>
                        <TableHead>Branch</TableHead>
                        <TableHead className="text-right">Balance</TableHead>
                        <TableHead className="text-right">Value</TableHead>
                        <TableHead>Status</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {inventoryData.map((item, index) => (
                        <TableRow key={index}>
                          <TableCell className="font-medium">
                            {item.product_name}
                          </TableCell>
                          <TableCell>{item.category_name}</TableCell>
                          <TableCell>{item.branch_name}</TableCell>
                          <TableCell className="text-right">
                            {item.current_balance.toFixed(2)} {item.unit}
                          </TableCell>
                          <TableCell className="text-right">
                            ${item.inventory_value.toFixed(2)}
                          </TableCell>
                          <TableCell>
                            {item.below_reorder ? (
                              <Badge variant="destructive">Low Stock</Badge>
                            ) : (
                              <Badge variant="default">Normal</Badge>
                            )}
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </ScrollArea>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Sales Report */}
        <TabsContent value="sales" className="space-y-6">
          {/* Chart */}
          <Card>
            <CardHeader>
              <CardTitle>Sales Trend</CardTitle>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={300}>
                <LineChart data={getSalesChartData()}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="date" />
                  <YAxis />
                  <Tooltip />
                  <Legend />
                  <Line
                    type="monotone"
                    dataKey="revenue"
                    stroke="#3b82f6"
                    name="Revenue"
                  />
                  <Line
                    type="monotone"
                    dataKey="profit"
                    stroke="#10b981"
                    name="Profit"
                  />
                </LineChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>

          {/* Table */}
          <Card>
            <CardHeader>
              <CardTitle>Sales Details</CardTitle>
            </CardHeader>
            <CardContent>
              {loading ? (
                <div className="text-center py-8">Loading...</div>
              ) : salesData.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground">
                  No sales data found
                </div>
              ) : (
                <ScrollArea className="h-[400px]">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Date</TableHead>
                        <TableHead>Product</TableHead>
                        <TableHead>Branch</TableHead>
                        <TableHead className="text-right">Quantity</TableHead>
                        <TableHead className="text-right">Revenue</TableHead>
                        <TableHead className="text-right">Profit</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {salesData.map((item, index) => (
                        <TableRow key={index}>
                          <TableCell>{item.date}</TableCell>
                          <TableCell className="font-medium">
                            {item.product_name}
                          </TableCell>
                          <TableCell>{item.branch_name}</TableCell>
                          <TableCell className="text-right">
                            {item.quantity_sold}
                          </TableCell>
                          <TableCell className="text-right">
                            ${item.revenue.toFixed(2)}
                          </TableCell>
                          <TableCell className="text-right">
                            ${item.profit.toFixed(2)}
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </ScrollArea>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Variance Report */}
        <TabsContent value="variance" className="space-y-6">
          {/* Chart */}
          <Card>
            <CardHeader>
              <CardTitle>Top Variances</CardTitle>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={300}>
                <BarChart data={getVarianceChartData()}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="product" />
                  <YAxis />
                  <Tooltip />
                  <Legend />
                  <Bar dataKey="variance" fill="#ef4444" name="Variance %" />
                </BarChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>

          {/* Table */}
          <Card>
            <CardHeader>
              <CardTitle>Variance Details</CardTitle>
            </CardHeader>
            <CardContent>
              {loading ? (
                <div className="text-center py-8">Loading...</div>
              ) : varianceData.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground">
                  No variance data found
                </div>
              ) : (
                <ScrollArea className="h-[400px]">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Date</TableHead>
                        <TableHead>Product</TableHead>
                        <TableHead>Branch</TableHead>
                        <TableHead className="text-right">Expected</TableHead>
                        <TableHead className="text-right">Actual</TableHead>
                        <TableHead className="text-right">Variance</TableHead>
                        <TableHead>Status</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {varianceData.map((item, index) => (
                        <TableRow key={index}>
                          <TableCell>{item.snapshot_date}</TableCell>
                          <TableCell className="font-medium">
                            {item.product_name}
                          </TableCell>
                          <TableCell>{item.branch_name}</TableCell>
                          <TableCell className="text-right">
                            {item.expected_closing.toFixed(2)}
                          </TableCell>
                          <TableCell className="text-right">
                            {item.evening_count.toFixed(2)}
                          </TableCell>
                          <TableCell className="text-right">
                            {item.variance_percentage.toFixed(2)}%
                          </TableCell>
                          <TableCell>
                            {Math.abs(item.variance_percentage) > 5 ? (
                              <Badge variant="destructive">Critical</Badge>
                            ) : Math.abs(item.variance_percentage) > 2 ? (
                              <Badge className="bg-yellow-500">Warning</Badge>
                            ) : (
                              <Badge variant="default">Normal</Badge>
                            )}
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </ScrollArea>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Cash Flow Report */}
        <TabsContent value="cashflow" className="space-y-6">
          {/* Chart */}
          <Card>
            <CardHeader>
              <CardTitle>Cash Flow Trend</CardTitle>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={300}>
                <BarChart data={cashFlowData}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="shift_date" />
                  <YAxis />
                  <Tooltip />
                  <Legend />
                  <Bar dataKey="total_sales" fill="#3b82f6" name="Sales" />
                  <Bar dataKey="total_expenses" fill="#ef4444" name="Expenses" />
                </BarChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>

          {/* Table */}
          <Card>
            <CardHeader>
              <CardTitle>Cash Flow Details</CardTitle>
            </CardHeader>
            <CardContent>
              {loading ? (
                <div className="text-center py-8">Loading...</div>
              ) : cashFlowData.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground">
                  No cash flow data found
                </div>
              ) : (
                <ScrollArea className="h-[400px]">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Date</TableHead>
                        <TableHead>Branch</TableHead>
                        <TableHead className="text-right">Opening</TableHead>
                        <TableHead className="text-right">Sales</TableHead>
                        <TableHead className="text-right">Expenses</TableHead>
                        <TableHead className="text-right">Closing</TableHead>
                        <TableHead className="text-right">Variance</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {cashFlowData.map((item, index) => (
                        <TableRow key={index}>
                          <TableCell>{item.shift_date}</TableCell>
                          <TableCell className="font-medium">
                            {item.branch_name}
                          </TableCell>
                          <TableCell className="text-right">
                            ${item.opening_balance.toFixed(2)}
                          </TableCell>
                          <TableCell className="text-right">
                            ${item.total_sales.toFixed(2)}
                          </TableCell>
                          <TableCell className="text-right">
                            ${item.total_expenses.toFixed(2)}
                          </TableCell>
                          <TableCell className="text-right">
                            ${item.closing_balance.toFixed(2)}
                          </TableCell>
                          <TableCell className="text-right">
                            <span
                              className={
                                item.variance > 0
                                  ? 'text-green-600'
                                  : item.variance < 0
                                  ? 'text-red-600'
                                  : ''
                              }
                            >
                              ${item.variance.toFixed(2)}
                            </span>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </ScrollArea>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  )
}
