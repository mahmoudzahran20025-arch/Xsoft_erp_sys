'use client'

import { useState, useEffect } from 'react'
import { Filter, Calendar as CalendarIcon, Download, RefreshCcw, ArrowUpRight, ArrowDownRight, DollarSign, CreditCard } from 'lucide-react'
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
    BarChart,
    Bar,
    XAxis,
    YAxis,
    CartesianGrid,
    Tooltip,
    Legend,
    ResponsiveContainer,
    PieChart,
    Pie,
    Cell,
} from 'recharts'
import { useBranches } from '@/lib/hooks/use-branches'
import {
    getReportSummary,
    getInventoryReport,
    getSalesReport,
    getVarianceReport,
    type DashboardKPIs,
    type InventoryReportItem,
    type SalesReportItem,
    type VarianceReportItem
} from '@/lib/actions/reports'
import { EmptyState } from '@/components/ui/empty-state'

import { format } from 'date-fns'

const COLORS = ['#0088FE', '#00C49F', '#FFBB28', '#FF8042', '#8884d8']

export function ReportsDashboard() {
    const [dateFrom, setDateFrom] = useState<Date>()
    const [dateTo, setDateTo] = useState<Date>()
    const [selectedBranches, setSelectedBranches] = useState<string[]>([])
    const [selectedCategories] = useState<string[]>([]) // Removed unused setter
    const [activeTab, setActiveTab] = useState('summary')
    const [loading, setLoading] = useState(false)

    const [summaryData, setSummaryData] = useState<DashboardKPIs | null>(null)
    const [inventoryData, setInventoryData] = useState<InventoryReportItem[]>([])
    const [salesData, setSalesData] = useState<SalesReportItem[]>([])
    const [varianceData, setVarianceData] = useState<VarianceReportItem[]>([])

    // Use hook for branches - simpler and cached
    const { data: branches = [] } = useBranches()

    useEffect(() => {
        loadData()
    }, [activeTab, dateFrom, dateTo, selectedBranches, selectedCategories])

    // Removed manual loadBranches since we use the hook now

    const loadData = async () => {
        setLoading(true)
        try {
            const filters = {
                date_from: dateFrom,
                date_to: dateTo,
                branch_ids: selectedBranches.length > 0 ? selectedBranches : undefined,
                category_ids: selectedCategories.length > 0 ? selectedCategories : undefined,
            }

            if (activeTab === 'summary') {
                const result = await getReportSummary(filters)
                if (result.success && result.data) setSummaryData(result.data)
            } else if (activeTab === 'inventory') {
                const result = await getInventoryReport(filters)
                if (result.success && result.data) setInventoryData(result.data)
            } else if (activeTab === 'sales') {
                const result = await getSalesReport(filters)
                if (result.success && result.data) setSalesData(result.data)
            } else if (activeTab === 'variance') {
                const result = await getVarianceReport(filters)
                if (result.success && result.data) setVarianceData(result.data)
            }
        } catch (error) {
            toast.error('Failed to load report data')
            console.error(error)
        } finally {
            setLoading(false)
        }
    }

    const handleBranchChange = (value: string) => {
        setSelectedBranches(value === 'all' ? [] : [value])
    }

    // Helper for simple chart data transformation
    const getInventoryChartData = () => {
        // Group by category for pie chart
        const categoryMap = new Map<string, number>()
        inventoryData.forEach(item => {
            const current = categoryMap.get(item.category_name) || 0
            categoryMap.set(item.category_name, current + item.inventory_value)
        })
        return Array.from(categoryMap.entries()).map(([name, value]) => ({ name, value }))
    }

    const getSalesChartData = () => {
        return salesData.slice(0, 10).map(item => ({
            name: item.product_name,
            revenue: item.revenue,
            profit: item.profit
        }))
    }

    return (
        <div className="space-y-6">
            <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
                <h2 className="text-3xl font-bold tracking-tight">Reports Dashboard</h2>
                <div className="flex items-center gap-2">
                    <Popover>
                        <PopoverTrigger asChild>
                            <Button
                                variant={'outline'}
                                className={`w-[240px] justify-start text-left font-normal ${!dateFrom && 'text-muted-foreground'}`}
                            >
                                <CalendarIcon className="mr-2 h-4 w-4" />
                                {dateFrom ? format(dateFrom, 'PPP') : <span>Pick a start date</span>}
                            </Button>
                        </PopoverTrigger>
                        <PopoverContent className="w-auto p-0" align="end">
                            <Calendar mode="single" selected={dateFrom} onSelect={setDateFrom} initialFocus />
                        </PopoverContent>
                    </Popover>
                    <Popover>
                        <PopoverTrigger asChild>
                            <Button
                                variant={'outline'}
                                className={`w-[240px] justify-start text-left font-normal ${!dateTo && 'text-muted-foreground'}`}
                            >
                                <CalendarIcon className="mr-2 h-4 w-4" />
                                {dateTo ? format(dateTo, 'PPP') : <span>Pick an end date</span>}
                            </Button>
                        </PopoverTrigger>
                        <PopoverContent className="w-auto p-0" align="end">
                            <Calendar mode="single" selected={dateTo} onSelect={setDateTo} initialFocus />
                        </PopoverContent>
                    </Popover>
                </div>
            </div>

            {/* Branch Filter */}
            <Card>
                <CardHeader className="pb-3">
                    <CardTitle className="flex items-center gap-2 text-base">
                        <Filter className="h-4 w-4" />
                        Filters
                    </CardTitle>
                </CardHeader>
                <CardContent>
                    <div className="flex flex-wrap gap-4">
                        <div className="w-[200px]">
                            <Select
                                value={selectedBranches[0] || 'all'}
                                onValueChange={handleBranchChange}
                            >
                                <SelectTrigger>
                                    <SelectValue placeholder="Select Branch" />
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
                    </div>
                </CardContent>
            </Card>

            <Tabs defaultValue="summary" value={activeTab} onValueChange={setActiveTab} className="space-y-4">
                <TabsList>
                    <TabsTrigger value="summary">Summary</TabsTrigger>
                    <TabsTrigger value="inventory">Inventory</TabsTrigger>
                    <TabsTrigger value="sales">Sales</TabsTrigger>
                    <TabsTrigger value="variance">Variance</TabsTrigger>
                </TabsList>

                <TabsContent value="summary" className="space-y-4">
                    {summaryData && (
                        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
                            <Card>
                                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                                    <CardTitle className="text-sm font-medium">Total Sales Today</CardTitle>
                                    <DollarSign className="h-4 w-4 text-muted-foreground" />
                                </CardHeader>
                                <CardContent>
                                    <div className="text-2xl font-bold">${summaryData.today_sales?.toFixed(2) ?? '0.00'}</div>
                                    <p className="text-xs text-muted-foreground">
                                        {summaryData.today_transactions ?? 0} transactions
                                    </p>
                                </CardContent>
                            </Card>
                            <Card>
                                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                                    <CardTitle className="text-sm font-medium">Active Shifts</CardTitle>
                                    <Users className="h-4 w-4 text-muted-foreground" />
                                </CardHeader>
                                <CardContent>
                                    <div className="text-2xl font-bold">{summaryData.active_shifts ?? 0}</div>
                                    <p className="text-xs text-muted-foreground">Currently open</p>
                                </CardContent>
                            </Card>
                            <Card>
                                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                                    <CardTitle className="text-sm font-medium">Low Stock Alerts</CardTitle>
                                    <Package className="h-4 w-4 text-muted-foreground" />
                                </CardHeader>
                                <CardContent>
                                    <div className="text-2xl font-bold">{summaryData.low_stock_alerts ?? 0}</div>
                                    <p className="text-xs text-muted-foreground">Items below reorder point</p>
                                </CardContent>
                            </Card>
                            <Card>
                                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                                    <CardTitle className="text-sm font-medium">Pending Approvals</CardTitle>
                                    <FileText className="h-4 w-4 text-muted-foreground" />
                                </CardHeader>
                                <CardContent>
                                    <div className="text-2xl font-bold">{summaryData.pending_approvals ?? 0}</div>
                                    <p className="text-xs text-muted-foreground">Requires action</p>
                                </CardContent>
                            </Card>
                        </div>
                    )}
                </TabsContent>

                <TabsContent value="inventory" className="space-y-4">
                    <Card>
                        <CardHeader>
                            <CardTitle>Inventory Valuation by Category</CardTitle>
                        </CardHeader>
                        <CardContent className="h-[300px]">
                            <ResponsiveContainer width="100%" height="100%">
                                <PieChart>
                                    <Pie
                                        data={getInventoryChartData()}
                                        cx="50%"
                                        cy="50%"
                                        labelLine={false}
                                        outerRadius={80}
                                        fill="#8884d8"
                                        dataKey="value"
                                    >
                                        {getInventoryChartData().map((_, index) => (
                                            <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                                        ))}
                                    </Pie>
                                    <Tooltip />
                                    <Legend />
                                </PieChart>
                            </ResponsiveContainer>
                        </CardContent>
                    </Card>

                    <Card>
                        <CardHeader>
                            <CardTitle>Inventory Details</CardTitle>
                        </CardHeader>
                        <CardContent>
                            {inventoryData.length === 0 ? (
                                <EmptyState
                                    title="No inventory data"
                                    description="No inventory items match your current filters."
                                    icon={Package}
                                />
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
                                            </TableRow>
                                        </TableHeader>
                                        <TableBody>
                                            {inventoryData.map((item) => (
                                                <TableRow key={item.product_id + item.branch_id}>
                                                    <TableCell className="font-medium">{item.product_name}</TableCell>
                                                    <TableCell>{item.category_name}</TableCell>
                                                    <TableCell>{item.branch_name}</TableCell>
                                                    <TableCell className="text-right">
                                                        {item.current_balance} {item.unit}
                                                        {item.below_reorder && (
                                                            <Badge variant="destructive" className="ml-2">Low</Badge>
                                                        )}
                                                    </TableCell>
                                                    <TableCell className="text-right">${item.inventory_value.toFixed(2)}</TableCell>
                                                </TableRow>
                                            ))}
                                        </TableBody>
                                    </Table>
                                </ScrollArea>
                            )}
                        </CardContent>
                    </Card>
                </TabsContent>

                <TabsContent value="sales" className="space-y-4">
                    <Card>
                        <CardHeader>
                            <CardTitle>Top Sales by Product</CardTitle>
                        </CardHeader>
                        <CardContent className="h-[300px]">
                            <ResponsiveContainer width="100%" height="100%">
                                <BarChart data={getSalesChartData()}>
                                    <CartesianGrid strokeDasharray="3 3" />
                                    <XAxis dataKey="name" />
                                    <YAxis />
                                    <Tooltip />
                                    <Legend />
                                    <Bar dataKey="revenue" fill="#8884d8" />
                                    <Bar dataKey="profit" fill="#82ca9d" />
                                </BarChart>
                            </ResponsiveContainer>
                        </CardContent>
                    </Card>

                    <Card>
                        <CardHeader>
                            <CardTitle>Sales Details</CardTitle>
                        </CardHeader>
                        <CardContent>
                            {salesData.length === 0 ? (
                                <EmptyState
                                    title="No sales data"
                                    description="No sales records found for this period."
                                    icon={BarChart}
                                />
                            ) : (
                                <ScrollArea className="h-[400px]">
                                    <Table>
                                        <TableHeader>
                                            <TableRow>
                                                <TableHead>Date</TableHead>
                                                <TableHead>Product</TableHead>
                                                <TableHead>Branch</TableHead>
                                                <TableHead className="text-right">Qty</TableHead>
                                                <TableHead className="text-right">Revenue</TableHead>
                                                <TableHead className="text-right">Profit</TableHead>
                                            </TableRow>
                                        </TableHeader>
                                        <TableBody>
                                            {salesData.map((item, i) => (
                                                <TableRow key={i}>
                                                    <TableCell>{safeFormatDate(item.date, 'MMM d')}</TableCell>
                                                    <TableCell>{item.product_name}</TableCell>
                                                    <TableCell>{item.branch_name}</TableCell>
                                                    <TableCell className="text-right">{item.quantity_sold}</TableCell>
                                                    <TableCell className="text-right">${item.revenue.toFixed(2)}</TableCell>
                                                    <TableCell className="text-right">${item.profit.toFixed(2)}</TableCell>
                                                </TableRow>
                                            ))}
                                        </TableBody>
                                    </Table>
                                </ScrollArea>
                            )}
                        </CardContent>
                    </Card>
                </TabsContent>

                <TabsContent value="variance" className="space-y-4">
                    <Card>
                        <CardHeader>
                            <CardTitle>Variance Reports</CardTitle>
                        </CardHeader>
                        <CardContent>
                            {varianceData.length === 0 ? (
                                <EmptyState
                                    title="No variance data"
                                    description="No variance records found for this period."
                                    icon={BarChart}
                                />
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
                                            </TableRow>
                                        </TableHeader>
                                        <TableBody>
                                            {varianceData.map((item, i) => (
                                                <TableRow key={i}>
                                                    <TableCell>{safeFormatDate(item.snapshot_date, 'MMM d')}</TableCell>
                                                    <TableCell>{item.product_name}</TableCell>
                                                    <TableCell>{item.branch_name}</TableCell>
                                                    <TableCell className="text-right">{item.expected_closing}</TableCell>
                                                    <TableCell className="text-right">{item.actual_closing}</TableCell>
                                                    <TableCell className={`text-right ${item.variance < 0 ? 'text-red-500 font-bold' : ''}`}>
                                                        {item.variance}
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
