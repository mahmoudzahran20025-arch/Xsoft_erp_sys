'use client'

import { useState, useMemo, useRef } from 'react'
import { Card } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import {
  BarChart,
  Bar,
  LineChart,
  Line,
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
import { Download, FileSpreadsheet, FileText, Image as ImageIcon, TrendingUp, TrendingDown, AlertTriangle } from 'lucide-react'
import { format } from 'date-fns'
import { toast } from 'sonner'
import { exportToExcel, exportToPDF, exportChartAsPNG } from '@/lib/utils/export-utils'

// ============================================================================
// TYPES
// ============================================================================

export interface VarianceData {
  date: string
  product_name: string
  product_code: string
  variance: number
  variance_percentage: number
  expected_closing: number
  evening_count: number
  status: 'normal' | 'warning' | 'critical'
}

interface VarianceReportProps {
  data: VarianceData[]
  dateRange: { from: Date; to: Date }
  onExport?: () => void
}

// ============================================================================
// CONSTANTS
// ============================================================================

const COLORS = {
  normal: '#22C55E',
  warning: '#FBBF24',
  critical: '#EF4444',
}

// ============================================================================
// MAIN COMPONENT
// ============================================================================

export function VarianceReport({
  data,
  dateRange,
  onExport,
}: VarianceReportProps) {
  const [viewMode, setViewMode] = useState<'chart' | 'table'>('chart')
  const [chartType, setChartType] = useState<'bar' | 'line' | 'pie'>('bar')
  const [isExporting, setIsExporting] = useState(false)
  const chartRef = useRef<HTMLDivElement>(null)

  // Calculate summary statistics
  const summary = useMemo(() => {
    const totalVariance = data.reduce((sum, item) => sum + Math.abs(item.variance), 0)
    const avgVariancePercentage =
      data.length > 0
        ? data.reduce((sum, item) => sum + Math.abs(item.variance_percentage), 0) /
          data.length
        : 0

    const criticalCount = data.filter((item) => item.status === 'critical').length
    const warningCount = data.filter((item) => item.status === 'warning').length
    const normalCount = data.filter((item) => item.status === 'normal').length

    const topVariances = [...data]
      .sort((a, b) => Math.abs(b.variance_percentage) - Math.abs(a.variance_percentage))
      .slice(0, 5)

    return {
      totalVariance,
      avgVariancePercentage,
      criticalCount,
      warningCount,
      normalCount,
      topVariances,
    }
  }, [data])

  // Prepare chart data
  const chartData = useMemo(() => {
    // Group by date for trend analysis
    const byDate = data.reduce(
      (acc, item) => {
        if (!acc[item.date]) {
          acc[item.date] = {
            date: item.date,
            totalVariance: 0,
            avgVariancePercentage: 0,
            count: 0,
            critical: 0,
            warning: 0,
            normal: 0,
          }
        }

        acc[item.date].totalVariance += Math.abs(item.variance)
        acc[item.date].avgVariancePercentage += Math.abs(item.variance_percentage)
        acc[item.date].count += 1

        if (item.status === 'critical') acc[item.date].critical += 1
        else if (item.status === 'warning') acc[item.date].warning += 1
        else acc[item.date].normal += 1

        return acc
      },
      {} as Record<string, any>
    )

    return Object.values(byDate).map((item: any) => ({
      ...item,
      avgVariancePercentage: item.avgVariancePercentage / item.count,
    }))
  }, [data])

  // Prepare pie chart data
  const pieData = [
    { name: 'Normal', value: summary.normalCount, color: COLORS.normal },
    { name: 'Warning', value: summary.warningCount, color: COLORS.warning },
    { name: 'Critical', value: summary.criticalCount, color: COLORS.critical },
  ].filter((item) => item.value > 0)

  const handleExport = () => {
    if (onExport) {
      onExport()
      return
    }

    // Default CSV export
    const csv = [
      [
        'Date',
        'Product Code',
        'Product Name',
        'Expected Closing',
        'Evening Count',
        'Variance',
        'Variance %',
        'Status',
      ],
      ...data.map((item) => [
        item.date,
        item.product_code,
        item.product_name,
        item.expected_closing,
        item.evening_count,
        item.variance,
        item.variance_percentage,
        item.status,
      ]),
    ]
      .map((row) => row.join(','))
      .join('\n')

    const blob = new Blob([csv], { type: 'text/csv' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `variance-report-${format(dateRange.from, 'yyyy-MM-dd')}-to-${format(dateRange.to, 'yyyy-MM-dd')}.csv`
    a.click()
    URL.revokeObjectURL(url)
  }

  const handleExportExcel = async () => {
    setIsExporting(true)
    try {
      const filename = `variance-report-${format(dateRange.from, 'yyyy-MM-dd')}-to-${format(dateRange.to, 'yyyy-MM-dd')}`
      
      await exportToExcel({
        data,
        filename,
        sheetName: 'Variance Report',
        summary: {
          totalItems: data.length,
          avgVariancePercentage: summary.avgVariancePercentage,
          criticalCount: summary.criticalCount,
          warningCount: summary.warningCount,
          normalCount: summary.normalCount,
        },
        dateRange,
      })
      
      toast.success('Excel file exported successfully')
    } catch (error) {
      console.error('Export error:', error)
      toast.error('Failed to export Excel file')
    } finally {
      setIsExporting(false)
    }
  }

  const handleExportPDF = async () => {
    setIsExporting(true)
    try {
      const filename = `variance-report-${format(dateRange.from, 'yyyy-MM-dd')}-to-${format(dateRange.to, 'yyyy-MM-dd')}`
      
      await exportToPDF({
        data,
        filename,
        title: 'Variance Report & Analytics',
        summary: {
          totalItems: data.length,
          avgVariancePercentage: summary.avgVariancePercentage,
          criticalCount: summary.criticalCount,
          warningCount: summary.warningCount,
          normalCount: summary.normalCount,
        },
        dateRange,
        topVariances: summary.topVariances,
      })
      
      toast.success('PDF file exported successfully')
    } catch (error) {
      console.error('Export error:', error)
      toast.error('Failed to export PDF file')
    } finally {
      setIsExporting(false)
    }
  }

  const handleExportChartImage = async () => {
    if (!chartRef.current) {
      toast.error('Chart not available for export')
      return
    }

    setIsExporting(true)
    try {
      const filename = `variance-chart-${chartType}-${format(dateRange.from, 'yyyy-MM-dd')}-to-${format(dateRange.to, 'yyyy-MM-dd')}`
      
      await exportChartAsPNG(chartRef.current, filename)
      
      toast.success('Chart image exported successfully')
    } catch (error) {
      console.error('Export error:', error)
      toast.error('Failed to export chart image')
    } finally {
      setIsExporting(false)
    }
  }

  return (
    <div className="space-y-6">
      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card className="p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600">Total Items</p>
              <p className="text-2xl font-bold">{data.length}</p>
            </div>
            <div className="h-12 w-12 rounded-full bg-blue-100 flex items-center justify-center">
              <TrendingUp className="h-6 w-6 text-blue-600" />
            </div>
          </div>
        </Card>

        <Card className="p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600">Avg Variance %</p>
              <p className="text-2xl font-bold">
                {summary.avgVariancePercentage.toFixed(2)}%
              </p>
            </div>
            <div className="h-12 w-12 rounded-full bg-yellow-100 flex items-center justify-center">
              <TrendingDown className="h-6 w-6 text-yellow-600" />
            </div>
          </div>
        </Card>

        <Card className="p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600">Critical Issues</p>
              <p className="text-2xl font-bold text-red-600">
                {summary.criticalCount}
              </p>
            </div>
            <div className="h-12 w-12 rounded-full bg-red-100 flex items-center justify-center">
              <AlertTriangle className="h-6 w-6 text-red-600" />
            </div>
          </div>
        </Card>

        <Card className="p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600">Warnings</p>
              <p className="text-2xl font-bold text-yellow-600">
                {summary.warningCount}
              </p>
            </div>
            <div className="h-12 w-12 rounded-full bg-yellow-100 flex items-center justify-center">
              <AlertTriangle className="h-6 w-6 text-yellow-600" />
            </div>
          </div>
        </Card>
      </div>

      {/* Controls */}
      <Card className="p-4">
        <div className="flex items-center justify-between flex-wrap gap-4">
          <div className="flex items-center gap-4">
            <Select value={viewMode} onValueChange={(v: any) => setViewMode(v)}>
              <SelectTrigger className="w-[180px]">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="chart">Chart View</SelectItem>
                <SelectItem value="table">Table View</SelectItem>
              </SelectContent>
            </Select>

            {viewMode === 'chart' && (
              <Select value={chartType} onValueChange={(v: any) => setChartType(v)}>
                <SelectTrigger className="w-[180px]">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="bar">Bar Chart</SelectItem>
                  <SelectItem value="line">Line Chart</SelectItem>
                  <SelectItem value="pie">Pie Chart</SelectItem>
                </SelectContent>
              </Select>
            )}
          </div>

          <div className="flex items-center gap-2">
            <Button 
              variant="outline" 
              onClick={handleExport}
              disabled={isExporting}
            >
              <Download className="h-4 w-4 mr-2" />
              CSV
            </Button>
            
            <Button 
              variant="outline" 
              onClick={handleExportExcel}
              disabled={isExporting}
              className="text-green-600 hover:text-green-700"
            >
              <FileSpreadsheet className="h-4 w-4 mr-2" />
              Excel
            </Button>
            
            <Button 
              variant="outline" 
              onClick={handleExportPDF}
              disabled={isExporting}
              className="text-red-600 hover:text-red-700"
            >
              <FileText className="h-4 w-4 mr-2" />
              PDF
            </Button>

            {viewMode === 'chart' && (
              <Button 
                variant="outline" 
                onClick={handleExportChartImage}
                disabled={isExporting}
              >
                <ImageIcon className="h-4 w-4 mr-2" />
                Chart PNG
              </Button>
            )}
          </div>
        </div>
      </Card>

      {/* Chart View */}
      {viewMode === 'chart' && (
        <Card className="p-6">
          <h3 className="text-lg font-semibold mb-4">Variance Trend Analysis</h3>

          <div ref={chartRef}>
            {chartType === 'bar' && (
              <ResponsiveContainer width="100%" height={400}>
                <BarChart data={chartData}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="date" />
                  <YAxis />
                  <Tooltip />
                  <Legend />
                  <Bar dataKey="critical" fill={COLORS.critical} name="Critical" />
                  <Bar dataKey="warning" fill={COLORS.warning} name="Warning" />
                  <Bar dataKey="normal" fill={COLORS.normal} name="Normal" />
                </BarChart>
              </ResponsiveContainer>
            )}

            {chartType === 'line' && (
              <ResponsiveContainer width="100%" height={400}>
                <LineChart data={chartData}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="date" />
                  <YAxis />
                  <Tooltip />
                  <Legend />
                  <Line
                    type="monotone"
                    dataKey="avgVariancePercentage"
                    stroke="#1E40AF"
                    name="Avg Variance %"
                    strokeWidth={2}
                  />
                </LineChart>
              </ResponsiveContainer>
            )}

            {chartType === 'pie' && (
              <ResponsiveContainer width="100%" height={400}>
                <PieChart>
                  <Pie
                    data={pieData}
                    cx="50%"
                    cy="50%"
                    labelLine={false}
                    label={(entry) => `${entry.name}: ${entry.value}`}
                    outerRadius={120}
                    fill="#8884d8"
                    dataKey="value"
                  >
                    {pieData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip />
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            )}
          </div>
        </Card>
      )}

      {/* Table View */}
      {viewMode === 'table' && (
        <Card className="p-6">
          <h3 className="text-lg font-semibold mb-4">Top Variances</h3>

          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-700 uppercase">
                    Date
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-700 uppercase">
                    Product
                  </th>
                  <th className="px-4 py-3 text-right text-xs font-medium text-gray-700 uppercase">
                    Expected
                  </th>
                  <th className="px-4 py-3 text-right text-xs font-medium text-gray-700 uppercase">
                    Actual
                  </th>
                  <th className="px-4 py-3 text-right text-xs font-medium text-gray-700 uppercase">
                    Variance
                  </th>
                  <th className="px-4 py-3 text-right text-xs font-medium text-gray-700 uppercase">
                    Variance %
                  </th>
                  <th className="px-4 py-3 text-center text-xs font-medium text-gray-700 uppercase">
                    Status
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {summary.topVariances.map((item, index) => (
                  <tr key={index} className="hover:bg-gray-50">
                    <td className="px-4 py-3 text-sm">{item.date}</td>
                    <td className="px-4 py-3">
                      <div>
                        <div className="font-medium">{item.product_name}</div>
                        <div className="text-sm text-gray-500">
                          {item.product_code}
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-right font-mono text-sm">
                      {item.expected_closing.toFixed(2)}
                    </td>
                    <td className="px-4 py-3 text-right font-mono text-sm">
                      {item.evening_count.toFixed(2)}
                    </td>
                    <td className="px-4 py-3 text-right font-mono text-sm font-semibold">
                      {item.variance.toFixed(2)}
                    </td>
                    <td className="px-4 py-3 text-right font-mono text-sm font-semibold">
                      {item.variance_percentage.toFixed(2)}%
                    </td>
                    <td className="px-4 py-3 text-center">
                      <Badge
                        variant={
                          item.status === 'critical'
                            ? 'destructive'
                            : item.status === 'warning'
                              ? 'default'
                              : 'secondary'
                        }
                      >
                        {item.status}
                      </Badge>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}
    </div>
  )
}
