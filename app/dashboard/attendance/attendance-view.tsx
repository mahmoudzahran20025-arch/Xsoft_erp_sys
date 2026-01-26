'use client'

import { useState, useEffect } from 'react'
import { CheckInOutCard } from '@/components/attendance/check-in-out-card'
import { AttendanceCalendar } from '@/components/attendance/attendance-calendar'
import { AttendanceList } from '@/components/attendance/attendance-list'
import { AttendanceStats } from '@/components/attendance/attendance-stats'
import { AttendanceAdjustmentDialog } from '@/components/attendance/attendance-adjustment-dialog'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Calendar, List, BarChart3 } from 'lucide-react'
import {
  getTodayAttendance,
  getUserAttendance,
  getAttendanceStats,
} from '@/lib/actions/attendance'
import { startOfMonth, endOfMonth } from 'date-fns'
import type { User, Attendance } from '@/db/schema'

interface AttendanceViewProps {
  user: User
}

export function AttendanceView({ user }: AttendanceViewProps) {
  const [todayAttendance, setTodayAttendance] = useState<Attendance | null>(null)
  const [attendanceRecords, setAttendanceRecords] = useState<Attendance[]>([])
  const [stats, setStats] = useState({
    total_days: 0,
    present_days: 0,
    late_days: 0,
    half_days: 0,
    absent_days: 0,
    total_work_hours: 0,
    average_work_hours: 0,
  })
  const [selectedAttendance, setSelectedAttendance] = useState<Attendance | null>(null)
  const [isAdjustmentDialogOpen, setIsAdjustmentDialogOpen] = useState(false)
  const [isLoading, setIsLoading] = useState(true)

  const canAdjustAttendance = user.role === 'Admin' || user.role === 'Manager'

  const loadData = async () => {
    setIsLoading(true)
    try {
      // Load today's attendance
      const todayResult = await getTodayAttendance()
      if (todayResult.success && todayResult.data) {
        setTodayAttendance(todayResult.data)
      }

      // Load attendance records for current month
      const monthStart = startOfMonth(new Date())
      const monthEnd = endOfMonth(new Date())
      const recordsResult = await getUserAttendance(user.id, monthStart, monthEnd)
      if (recordsResult.success) {
        // Defensive check to ensure data is actually an array before setting state
        const validRecords = Array.isArray(recordsResult.data) ? recordsResult.data : []
        setAttendanceRecords((validRecords as Attendance[]) ?? [])
        if (recordsResult.aggregations) {
          setStats((prev) => ({
            ...prev,
            total_days: recordsResult.aggregations.total_attendance_records ?? prev.total_days,
            present_days: recordsResult.aggregations.present_days ?? prev.present_days,
            late_days: recordsResult.aggregations.late_days ?? prev.late_days,
            absent_days: recordsResult.aggregations.absent_days ?? prev.absent_days,
            total_work_hours: recordsResult.aggregations.total_hours_worked ?? prev.total_work_hours,
            average_work_hours: recordsResult.aggregations.average_hours_per_day ?? prev.average_work_hours,
          }))
        }
      }

      // Load stats for current month
      const statsResult = await getAttendanceStats(user.id, monthStart, monthEnd)
      if (statsResult.success && statsResult.data) {
        setStats((prev) => ({
          ...statsResult.data,
          total_work_hours: prev.total_work_hours || statsResult.data.total_work_hours,
          average_work_hours: prev.average_work_hours || statsResult.data.average_work_hours,
        }))
      }
    } catch (error) {
      console.error('Error loading attendance data:', error)
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    loadData()
  }, [user.id])

  const handleEdit = (attendance: Attendance) => {
    setSelectedAttendance(attendance)
    setIsAdjustmentDialogOpen(true)
  }

  const handleAdjustmentSuccess = () => {
    loadData()
  }

  if (isLoading) {
    return <div>Loading attendance data...</div>
  }

  return (
    <div className="space-y-6">
      {/* Check In/Out Card */}
      <CheckInOutCard
        userId={user.id}
        branchId={user.branch_id || ''}
        todayAttendance={todayAttendance}
        onUpdate={loadData}
      />

      {/* Tabs for different views */}
      <Tabs defaultValue="calendar" className="space-y-4">
        <TabsList>
          <TabsTrigger value="calendar" className="flex items-center gap-2">
            <Calendar className="h-4 w-4" />
            Calendar
          </TabsTrigger>
          <TabsTrigger value="list" className="flex items-center gap-2">
            <List className="h-4 w-4" />
            List
          </TabsTrigger>
          <TabsTrigger value="stats" className="flex items-center gap-2">
            <BarChart3 className="h-4 w-4" />
            Statistics
          </TabsTrigger>
        </TabsList>

        <TabsContent value="calendar" className="space-y-4">
          <AttendanceCalendar attendanceRecords={attendanceRecords} />
        </TabsContent>

        <TabsContent value="list" className="space-y-4">
          <AttendanceList
            attendanceRecords={attendanceRecords}
            onEdit={canAdjustAttendance ? handleEdit : undefined}
            showEditButton={canAdjustAttendance}
          />
        </TabsContent>

        <TabsContent value="stats" className="space-y-4">
          <AttendanceStats stats={stats} />
        </TabsContent>
      </Tabs>

      {/* Adjustment Dialog */}
      {canAdjustAttendance && (
        <AttendanceAdjustmentDialog
          attendance={selectedAttendance}
          open={isAdjustmentDialogOpen}
          onOpenChange={setIsAdjustmentDialogOpen}
          onSuccess={handleAdjustmentSuccess}
        />
      )}
    </div>
  )
}
