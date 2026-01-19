'use client'

import { useState, useEffect } from 'react'
import { useAuth } from '@clerk/nextjs'
import { DailySnapshotGrid, type SnapshotRow } from './daily-snapshot-grid'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Calendar } from '@/components/ui/calendar'
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover'
import { CalendarIcon, Plus, Download } from 'lucide-react'
import { format } from 'date-fns'
import { cn } from '@/lib/utils'
import { toast } from 'sonner'
import {
  getSnapshots,
  updateSnapshot,
  approveSnapshot,
  createBulkSnapshots,
} from '@/lib/actions/snapshots'

export function DailySnapshotsView() {
  const { userId } = useAuth()
  const [snapshots, setSnapshots] = useState<SnapshotRow[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [selectedDate, setSelectedDate] = useState<Date>(new Date())
  const [selectedBranch, setSelectedBranch] = useState<string>('')

  // Load snapshots
  const loadSnapshots = async () => {
    if (!selectedBranch) return

    setIsLoading(true)
    try {
      const result = await getSnapshots(
        selectedBranch,
        selectedDate,
        selectedDate
      )

      if (result.success) {
        const formattedData: SnapshotRow[] = result.data.map((s) => ({
          id: s.id,
          product_id: s.product_id,
          product_code: s.product_code || '',
          product_name: s.product_name || '',
          morning_count: s.morning_count,
          shift_handover: s.shift_handover,
          evening_count: s.evening_count,
          sales_reported: s.sales_reported,
          expected_closing: s.expected_closing,
          variance: s.variance,
          variance_percentage: s.variance_percentage,
          notes: s.notes,
          status: s.status,
        }))
        setSnapshots(formattedData)
      } else {
        toast.error(result.error || 'Failed to load snapshots')
      }
    } catch (error) {
      console.error('Error loading snapshots:', error)
      toast.error('Failed to load snapshots')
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
      loadSnapshots()
    }
  }, [selectedBranch, selectedDate])

  const handleUpdate = async (id: string, field: string, value: any) => {
    try {
      const result = await updateSnapshot({
        id,
        [field]: value,
      })

      if (!result.success) {
        toast.error(result.error || 'Failed to update snapshot')
      }
    } catch (error) {
      console.error('Error updating snapshot:', error)
      toast.error('Failed to update snapshot')
    }
  }

  const handleSave = async () => {
    toast.success('Changes saved successfully')
    await loadSnapshots()
  }

  const handleApprove = async (id: string) => {
    if (!userId) {
      toast.error('You must be logged in to approve snapshots')
      return
    }

    try {
      const result = await approveSnapshot(id, userId, '0.0.0.0')

      if (result.success) {
        toast.success('Snapshot approved successfully')
        await loadSnapshots()
      } else {
        toast.error(result.error || 'Failed to approve snapshot')
      }
    } catch (error) {
      console.error('Error approving snapshot:', error)
      toast.error('Failed to approve snapshot')
    }
  }

  const handleCreateSnapshots = async () => {
    if (!selectedBranch || !userId) {
      toast.error('Please select a branch')
      return
    }

    setIsLoading(true)
    try {
      const result = await createBulkSnapshots(
        selectedBranch,
        selectedDate,
        userId
      )

      if (result.success) {
        toast.success(`Created ${result.count} snapshots successfully`)
        await loadSnapshots()
      } else {
        toast.error(result.error || 'Failed to create snapshots')
      }
    } catch (error) {
      console.error('Error creating snapshots:', error)
      toast.error('Failed to create snapshots')
    } finally {
      setIsLoading(false)
    }
  }

  const handleExport = () => {
    // Export to CSV
    const csv = [
      [
        'Product Code',
        'Product Name',
        'Morning Count',
        'Shift Handover',
        'Sales Reported',
        'Expected Closing',
        'Evening Count',
        'Variance',
        'Variance %',
        'Status',
      ],
      ...snapshots.map((s) => [
        s.product_code,
        s.product_name,
        s.morning_count,
        s.shift_handover,
        s.sales_reported,
        s.expected_closing,
        s.evening_count,
        s.variance,
        s.variance_percentage,
        s.status,
      ]),
    ]
      .map((row) => row.join(','))
      .join('\n')

    const blob = new Blob([csv], { type: 'text/csv' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `snapshots-${format(selectedDate, 'yyyy-MM-dd')}.csv`
    a.click()
    URL.revokeObjectURL(url)

    toast.success('Exported to CSV')
  }

  return (
    <div className="space-y-6">
      {/* Filters */}
      <Card className="p-4">
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <Popover>
              <PopoverTrigger asChild>
                <Button
                  variant="outline"
                  className={cn(
                    'w-[240px] justify-start text-left font-normal',
                    !selectedDate && 'text-muted-foreground'
                  )}
                >
                  <CalendarIcon className="mr-2 h-4 w-4" />
                  {selectedDate ? (
                    format(selectedDate, 'PPP')
                  ) : (
                    <span>Pick a date</span>
                  )}
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-auto p-0" align="start">
                <Calendar
                  mode="single"
                  selected={selectedDate}
                  onSelect={(date) => date && setSelectedDate(date)}
                  initialFocus
                />
              </PopoverContent>
            </Popover>
          </div>

          <div className="flex items-center gap-2">
            <Button variant="outline" onClick={handleExport}>
              <Download className="h-4 w-4 mr-2" />
              Export
            </Button>
            <Button onClick={handleCreateSnapshots} disabled={isLoading}>
              <Plus className="h-4 w-4 mr-2" />
              Create Snapshots
            </Button>
          </div>
        </div>
      </Card>

      {/* Grid */}
      <Card className="p-6">
        <DailySnapshotGrid
          data={snapshots}
          onUpdate={handleUpdate}
          onSave={handleSave}
          onApprove={handleApprove}
          isLoading={isLoading}
        />
      </Card>
    </div>
  )
}
