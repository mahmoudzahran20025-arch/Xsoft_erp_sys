'use client'

import * as React from 'react'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { format } from 'date-fns'
import {
  CheckCircle2,
  Clock,
  Edit,
  Trash2,
  AlertCircle,
  PlayCircle,
  XCircle,
  Coins,
  Star,
} from 'lucide-react'
import type { Task } from '@/db/schema'
import { isTaskOverdue } from '@/lib/utils/task-utils'

interface TaskListProps {
  tasks: Array<{
    task: Task
    assignedUser: {
      id: string
      full_name: string
      email: string
    } | null
  }>
  onEdit?: (task: Task) => void
  onDelete?: (id: string) => void
  onStatusChange?: (id: string, status: Task['status']) => void
}

export function TaskList({
  tasks,
  onEdit,
  onDelete,
  onStatusChange,
}: TaskListProps) {
  const getStatusBadge = (status: Task['status']) => {
    const variants: Record<
      Task['status'],
      { variant: any; label: string; icon: React.ReactNode }
    > = {
      pending: {
        variant: 'secondary',
        label: 'Pending',
        icon: <Clock className="h-3 w-3" />,
      },
      in_progress: {
        variant: 'default',
        label: 'In Progress',
        icon: <PlayCircle className="h-3 w-3" />,
      },
      completed: {
        variant: 'default',
        label: 'Completed',
        icon: <CheckCircle2 className="h-3 w-3" />,
      },
      cancelled: {
        variant: 'secondary',
        label: 'Cancelled',
        icon: <XCircle className="h-3 w-3" />,
      },
    }
    const config = variants[status]
    return (
      <Badge variant={config.variant} className="flex items-center gap-1 w-fit">
        {config.icon}
        {config.label}
      </Badge>
    )
  }

  const getPriorityBadge = (priority: Task['priority']) => {
    const variants: Record<Task['priority'], { variant: any; label: string }> =
    {
      low: { variant: 'secondary', label: 'Low' },
      medium: { variant: 'default', label: 'Medium' },
      high: { variant: 'destructive', label: 'High' },
      urgent: { variant: 'destructive', label: 'Urgent' },
    }
    const config = variants[priority] || variants.medium
    return <Badge variant={config.variant}>{config.label}</Badge>
  }

  if (tasks.length === 0) {
    return (
      <div className="text-center py-12 border-2 border-dashed rounded-lg">
        <CheckCircle2 className="mx-auto h-12 w-12 text-muted-foreground mb-4" />
        <p className="text-lg font-medium mb-2">No tasks found</p>
        <p className="text-muted-foreground">
          Create your first task to get started
        </p>
      </div>
    )
  }

  return (
    <div className="border rounded-lg overflow-hidden">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Title</TableHead>
            <TableHead>Assigned To</TableHead>
            <TableHead>Due Date</TableHead>
            <TableHead>Priority</TableHead>
            <TableHead>Points</TableHead>
            <TableHead>Status</TableHead>
            <TableHead className="text-right">Actions</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {tasks.map(({ task, assignedUser }) => {
            const overdue = isTaskOverdue(task)
            return (
              <TableRow key={task.id} className={overdue ? 'bg-red-50' : ''}>
                <TableCell>
                  <div className="flex items-center gap-2">
                    {overdue && (
                      <AlertCircle className="h-4 w-4 text-destructive" />
                    )}
                    <div>
                      <div className="font-medium">{task.title}</div>
                      <div className="text-sm text-muted-foreground line-clamp-1">
                        {task.description}
                      </div>
                    </div>
                  </div>
                </TableCell>
                <TableCell>
                  {assignedUser ? assignedUser.full_name : 'Unknown'}
                </TableCell>
                <TableCell>
                  <div className="flex flex-col">
                    <span>
                      {task.due_date ? format(new Date(task.due_date), 'PP') : '-'}
                    </span>
                    {overdue && (
                      <span className="text-xs text-destructive font-medium">
                        Overdue
                      </span>
                    )}
                  </div>
                </TableCell>
                <TableCell>{getPriorityBadge(task.priority)}</TableCell>
                <TableCell>
                  {/* Points Display - Gamification */}
                  <div className="flex items-center gap-1">
                    {task.status === 'completed' && task.actual_points_earned ? (
                      // Completed: show earned points
                      <Badge variant="default" className="bg-green-600 hover:bg-green-700 flex items-center gap-1">
                        <Star className="h-3 w-3" />
                        {task.actual_points_earned}
                      </Badge>
                    ) : (
                      // Pending/In Progress: show potential points
                      <Badge variant="outline" className="flex items-center gap-1 border-amber-500 text-amber-600">
                        <Coins className="h-3 w-3" />
                        {task.task_value ?? 70}
                      </Badge>
                    )}
                  </div>
                </TableCell>
                <TableCell>{getStatusBadge(task.status)}</TableCell>
                <TableCell className="text-right">
                  <div className="flex items-center justify-end gap-2">
                    {task.status !== 'completed' &&
                      task.status !== 'cancelled' &&
                      onStatusChange && (
                        <>
                          {task.status === 'pending' && (
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() =>
                                onStatusChange(task.id, 'in_progress')
                              }
                              title="Start Task"
                            >
                              <PlayCircle className="h-4 w-4" />
                            </Button>
                          )}
                          {task.status === 'in_progress' && (
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() =>
                                onStatusChange(task.id, 'completed')
                              }
                              title="Complete Task"
                            >
                              <CheckCircle2 className="h-4 w-4 text-green-600" />
                            </Button>
                          )}
                        </>
                      )}
                    {onEdit && (
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => onEdit(task)}
                      >
                        <Edit className="h-4 w-4" />
                      </Button>
                    )}
                    {task.status === 'pending' && onDelete && (
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => onDelete(task.id)}
                      >
                        <Trash2 className="h-4 w-4 text-destructive" />
                      </Button>
                    )}
                  </div>
                </TableCell>
              </TableRow>
            )
          })}
        </TableBody>
      </Table>
    </div>
  )
}
