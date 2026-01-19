'use client'

import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Clock, Edit, Calendar } from 'lucide-react'
import { format } from 'date-fns'
import type { Attendance } from '@/db/schema'

interface AttendanceListProps {
  attendanceRecords: Attendance[]
  onEdit?: (attendance: Attendance) => void
  showEditButton?: boolean
}

export function AttendanceList({
  attendanceRecords,
  onEdit,
  showEditButton = false,
}: AttendanceListProps) {
  const getStatusBadge = (status: string) => {
    const colors: Record<string, string> = {
      present: 'bg-green-100 text-green-800 hover:bg-green-100',
      late: 'bg-yellow-100 text-yellow-800 hover:bg-yellow-100',
      half_day: 'bg-orange-100 text-orange-800 hover:bg-orange-100',
      absent: 'bg-red-100 text-red-800 hover:bg-red-100',
    }

    return (
      <Badge className={colors[status] || ''}>
        {status.replace('_', ' ').toUpperCase()}
      </Badge>
    )
  }

  if (attendanceRecords.length === 0) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Clock className="h-5 w-5" />
            Attendance Records
          </CardTitle>
          <CardDescription>Your attendance history</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="text-center py-8 text-gray-500">
            <Calendar className="h-12 w-12 mx-auto mb-2 opacity-50" />
            <p>No attendance records found</p>
          </div>
        </CardContent>
      </Card>
    )
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Clock className="h-5 w-5" />
          Attendance Records
        </CardTitle>
        <CardDescription>
          Showing {attendanceRecords.length} record(s)
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="rounded-md border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Date</TableHead>
                <TableHead>Check In</TableHead>
                <TableHead>Check Out</TableHead>
                <TableHead>Work Hours</TableHead>
                <TableHead>Status</TableHead>
                {attendanceRecords[0]?.notes && <TableHead>Notes</TableHead>}
                {showEditButton && <TableHead className="text-right">Actions</TableHead>}
              </TableRow>
            </TableHeader>
            <TableBody>
              {attendanceRecords.map((record) => (
                <TableRow key={record.id}>
                  <TableCell className="font-medium">
                    {format(record.attendance_date, 'MMM d, yyyy')}
                  </TableCell>
                  <TableCell>
                    {format(record.check_in_time, 'h:mm a')}
                  </TableCell>
                  <TableCell>
                    {record.check_out_time
                      ? format(record.check_out_time, 'h:mm a')
                      : '-'}
                  </TableCell>
                  <TableCell>
                    {record.work_hours ? `${record.work_hours.toFixed(2)} hrs` : '-'}
                  </TableCell>
                  <TableCell>{getStatusBadge(record.status)}</TableCell>
                  {attendanceRecords[0]?.notes && (
                    <TableCell className="max-w-xs truncate">
                      {record.notes || '-'}
                    </TableCell>
                  )}
                  {showEditButton && (
                    <TableCell className="text-right">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => onEdit?.(record)}
                      >
                        <Edit className="h-4 w-4" />
                      </Button>
                    </TableCell>
                  )}
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </CardContent>
    </Card>
  )
}
