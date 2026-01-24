import { Suspense } from 'react'
import { TasksView } from './tasks-view'
import { Skeleton } from '@/components/ui/skeleton'

export const metadata = {
  title: 'Tasks | Inventory ERP',
  description: 'Manage and track tasks',
}

function TasksSkeleton() {
  return (
    <div className="space-y-4">
      <div className="grid gap-4 md:grid-cols-4">
        {[...Array(4)].map((_, i) => (
          <Skeleton key={i} className="h-24 rounded-lg" />
        ))}
      </div>
      <div className="space-y-2">
        {[...Array(5)].map((_, i) => (
          <Skeleton key={i} className="h-16 w-full" />
        ))}
      </div>
    </div>
  )
}

export default function TasksPage() {
  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Tasks</h1>
          <p className="text-muted-foreground">
            Manage operational tasks, track progress, and earn points.
          </p>
        </div>
      </div>

      <div className="bg-muted/30 p-1 rounded-xl">
        <Suspense fallback={<TasksSkeleton />}>
          <TasksView />
        </Suspense>
      </div>
    </div>
  )
}
