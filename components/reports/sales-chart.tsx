'use client'

import { useMemo } from 'react'
import {
  LineChart,
  Line,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from 'recharts'
import { format, parseISO, startOfDay } from 'date-fns'
import { Sale } from '@/db/schema'

interface SalesChartProps {
  sales: Sale[]
}

export function SalesChart({ sales }: SalesChartProps) {
  const chartData = useMemo(() => {
    // Group sales by date
    const salesByDate = sales.reduce((acc, sale) => {
      const date = format(startOfDay(new Date(sale.sale_date)), 'yyyy-MM-dd')
      
      if (!acc[date]) {
        acc[date] = {
          date,
          total_sales: 0,
          total_revenue: 0,
          cash_sales: 0,
          card_sales: 0,
        }
      }
      
      acc[date].total_sales += 1
      acc[date].total_revenue += sale.total_amount
      acc[date].cash_sales += sale.cash_amount
      acc[date].card_sales += sale.card_amount
      
      return acc
    }, {} as Record<string, any>)
    
    // Convert to array and sort by date
    return Object.values(salesByDate).sort((a: any, b: any) =>
      a.date.localeCompare(b.date)
    )
  }, [sales])

  if (chartData.length === 0) {
    return (
      <div className="h-[300px] flex items-center justify-center text-muted-foreground">
        No data to display
      </div>
    )
  }

  return (
    <div className="space-y-8">
      {/* Revenue chart */}
      <div>
        <h3 className="text-sm font-medium mb-4">Daily Revenue</h3>
        <ResponsiveContainer width="100%" height={300}>
          <BarChart data={chartData}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis
              dataKey="date"
              tickFormatter={(value) => format(parseISO(value), 'MMM dd')}
            />
            <YAxis />
            <Tooltip
              labelFormatter={(value) => format(parseISO(value as string), 'PPP')}
              formatter={(value: number) => `$${value.toFixed(2)}`}
            />
            <Legend />
            <Bar dataKey="total_revenue" fill="#3b82f6" name="Total Revenue" />
            <Bar dataKey="cash_sales" fill="#22c55e" name="Cash Sales" />
            <Bar dataKey="card_sales" fill="#a855f7" name="Card Sales" />
          </BarChart>
        </ResponsiveContainer>
      </div>

      {/* Transaction count chart */}
      <div>
        <h3 className="text-sm font-medium mb-4">Daily Transactions</h3>
        <ResponsiveContainer width="100%" height={200}>
          <LineChart data={chartData}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis
              dataKey="date"
              tickFormatter={(value) => format(parseISO(value), 'MMM dd')}
            />
            <YAxis />
            <Tooltip
              labelFormatter={(value) => format(parseISO(value as string), 'PPP')}
            />
            <Legend />
            <Line
              type="monotone"
              dataKey="total_sales"
              stroke="#3b82f6"
              name="Number of Sales"
              strokeWidth={2}
            />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </div>
  )
}
