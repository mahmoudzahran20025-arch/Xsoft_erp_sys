'use client'

import { useState, useEffect } from 'react'
import { VarianceReport, type VarianceData } from './variance-report'
import { Card } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Calendar } from '@/components/ui/calendar'
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover'
import { CalendarIcon } from 'lucide-react'
import { format, subDays } from 'date-fns'
import { cn } from '@/lib/utils'
import { toast } from 'sonner'
import { getSnapshots } from '@/lib/actions/snapshots'

export function VarianceReportView() {
  const [data, setData] = useState<VarianceData[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [dateRange, setDateRange] = useState({
    from: subDays(new Date(), 30),
    to: new Date(),
  })
  const [selectedBranch, setSelectedBranch] = useState<string>('')

  // Load variance data
  const loadData = async () => {
    if (!selectedBranch) return

    setIsLoading(true)
    try {
      const result = await getSnapshots(
        selectedBranch,
        dateRange.from,
        dateRange.to
      )

      if (result.success) {
        const formattedData: VarianceData[] = result.data.map((s) => {
          const absVariancePercentage = Math.abs(s.variance_percentage)
          let status: 'normal' | 'warning' | 'critical' = 'normal'

          if (absVariancePercentage > 5) {
            status = 'critical'
          } else if (absVariancePercentage > 2) {
            status = 'warning'
          }

          return {
            date: format(new Date(s.snapshot_date), 'yyyy-MM-dd'),
            product_name: s.product_name || '',
            product_code: s.product_code || '',
            variance: s.variance,
            variance_percentage: s.variance_percentage,
            expected_closing: s.expected_closing,
            evening_count: s.evening_count,
            status,
          }
        })

        setData(formattedData)
      } else {
        toast.error(result.error || 'Failed to load variance data')
      }
    } catch (error) {
      console.error('Error loading variance data:', error)
      toast.error('Failed to load variance data')
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    // Get user's branch from localStorage or default
    const branchId = localStorage.getItem('selectedBranch')
    if (branchId) {
      setSelectedBranch(branchId)
    }
  }, [])

  useEffect(() => {
    if (selectedBranch) {
      loadData()
    }
  }, [selectedBranch, dateRange])

  const handleExport = () => {
    toast.success('Report exported successfully')
  }

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600" />
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Date Range Selector */}
      <Card className="p-4">
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2">
            <span className="text-sm font-medium">From:</span>
            <Popover>
              <PopoverTrigger asChild>
                <Button
                  variant="outline"
                  className={cn(
                    'w-[200px] justify-start text-left font-normal',
                    !dateRange.from && 'text-muted-foreground'
                  )}
                >
                  <CalendarIcon className="mr-2 h-4 w-4" />
                  {dateRange.from ? (
                    format(dateRange.from, 'PPP')
                  ) : (
                    <span>Pick a date</span>
                  )}
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-auto p-0" align="start">
                <Calendar
                  mode="single"
                  selected={dateRange.from}
                  onSelect={(date) =>
                    date && setDateRange({ ...dateRange, from: date })
                  }
                  initialFocus
                />
              </PopoverContent>
            </Popover>
          </div>

          <div className="flex items-center gap-2">
            <span className="text-sm font-medium">To:</span>
            <Popover>
              <PopoverTrigger asChild>
                <Button
                  variant="outline"
                  className={cn(
                    'w-[200px] justify-start text-left font-normal',
                    !dateRange.to && 'text-muted-foreground'
                  )}
                >
                  <CalendarIcon className="mr-2 h-4 w-4" />
                  {dateRange.to ? (
                    format(dateRange.to, 'PPP')
                  ) : (
                    <span>Pick a date</span>
                  )}
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-auto p-0" align="start">
                <Calendar
                  mode="single"
                  selected={dateRange.to}
                  onSelect={(date) =>
                    date && setDateRange({ ...dateRange, to: date })
                  }
                  initialFocus
                />
              </PopoverContent>
            </Popover>
          </div>

          <Button onClick={loadData}>Apply</Button>
        </div>
      </Card>

      {/* Report */}
      <VarianceReport
        data={data}
        dateRange={dateRange}
        onExport={handleExport}
      />
    </div>
  )
}
