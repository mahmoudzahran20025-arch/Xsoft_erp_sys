import { Suspense } from 'react'
import { AttendanceContainer } from './attendance-container'
import { Skeleton } from '@/components/ui/skeleton'

export const metadata = {
  title: 'Attendance | Inventory ERP',
  description: 'Track employee attendance and work hours',
}

function AttendanceSkeleton() {
  return (
    <div className="space-y-4">
      <div className="grid gap-4 md:grid-cols-3">
        {[...Array(3)].map((_, i) => (
          <Skeleton key={i} className="h-24 rounded-lg" />
        ))}
      </div>
      <Skeleton className="h-64 rounded-lg" />
    </div>
  )
}

export default function AttendancePage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Attendance</h1>
        <p className="text-muted-foreground">
          Track your attendance and work hours
        </p>
      </div>

      <Suspense fallback={<AttendanceSkeleton />}>
        <AttendanceContainer />
      </Suspense>
    </div>
  )
}
