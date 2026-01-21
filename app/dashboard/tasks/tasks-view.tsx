'use client'

import * as React from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Plus, Search } from 'lucide-react'
import { TaskList } from '@/components/tasks/task-list'
import { TaskForm } from '@/components/tasks/task-form'
import {
  useTasks,
  useUpdateTaskStatus,
  useDeleteTask
} from '@/lib/hooks/use-tasks'
import { useUsers } from '@/lib/hooks/use-users'
import { useBranches } from '@/lib/hooks/use-branches'
import { toast } from 'sonner'
import type { Task } from '@/db/schema'
import { useDebounce } from '@/lib/hooks/use-debounce'
import { Skeleton } from '@/components/ui/skeleton'

export function TasksView() {
  const [isFormOpen, setIsFormOpen] = React.useState(false)
  const [editingTask, setEditingTask] = React.useState<Task | undefined>()

  // Filters
  const [searchQuery, setSearchQuery] = React.useState('')
  const debouncedSearch = useDebounce(searchQuery, 500)
  const [statusFilter, setStatusFilter] = React.useState<string>('all')
  const [priorityFilter, setPriorityFilter] = React.useState<string>('all')
  const [assignedToFilter, setAssignedToFilter] = React.useState<string>('all')

  // Hooks
  const { data: tasksResponse, isLoading: isTasksLoading } = useTasks({
    search: debouncedSearch,
    status: statusFilter !== 'all' ? (statusFilter as any) : undefined,
    priority: priorityFilter !== 'all' ? (priorityFilter as any) : undefined,
    assigned_to: assignedToFilter !== 'all' && assignedToFilter !== 'me' ? assignedToFilter : undefined,
    // 'me' filter would need current user ID. 
    // Typically 'me' is handled by checking auth user ID.
    // For now, we omit 'me' logic in server fetch or need to get current user ID.
    // Ideally useTasks should accept 'me' if API supports it, or we pass ID.
  })

  const { data: users = [] } = useUsers()
  const { data: branches = [] } = useBranches()
  const { mutate: updateStatus } = useUpdateTaskStatus()
  const { mutate: deleteTask } = useDeleteTask()

  const tasksData = React.useMemo(() => {
    return (tasksResponse?.data ?? []).map((row: any) => ({
      task: row,
      assignedUser: row.assigned_to && users.length > 0
        ? users.find(u => u.id === row.assigned_to) || { id: row.assigned_to, full_name: row.assigned_to_name ?? 'Unknown', email: '' }
        : row.assigned_to
          ? { id: row.assigned_to, full_name: row.assigned_to_name ?? 'Unknown', email: '' }
          : null
    }))
  }, [tasksResponse, users])

  // If 'me' filter is selected, we might still need client side filter if API doesn't support 'me' keyword
  // But let's assume we handle standard filters via API. 
  // If 'me' is important, we need useCurrentUser hook.

  const tasksList = tasksData // .filter if needed

  const taskStats = tasksResponse?.aggregations || {
    pending: 0,
    in_progress: 0,
    completed: 0,
    overdue: 0,
    total_tasks: 0
  }

  const handleCreateTask = () => {
    setEditingTask(undefined)
    setIsFormOpen(true)
  }

  const handleEditTask = (task: Task) => {
    setEditingTask(task)
    setIsFormOpen(true)
  }

  const handleDeleteTask = (taskId: string) => {
    if (!confirm('Are you sure you want to delete this task?')) {
      return
    }
    deleteTask(taskId)
  }

  const handleStatusChange = (
    taskId: string,
    status: Task['status']
  ) => {
    updateStatus({ id: taskId, status })
  }

  const handleFormSuccess = () => {
    setIsFormOpen(false)
  }

  if (isTasksLoading) {
    return (
      <div className="space-y-6">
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

  return (
    <div className="space-y-6">
      {/* Stats Cards */}
      <div className="grid gap-4 md:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Tasks</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{taskStats.total_tasks}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Pending</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{taskStats.pending}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">In Progress</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{taskStats.in_progress}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Completed</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{taskStats.completed}</div>
          </CardContent>
        </Card>
      </div>

      {/* Filters and Actions */}
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div className="flex flex-1 gap-2 flex-wrap">
          <div className="relative flex-1 max-w-sm min-w-[200px]">
            <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search tasks..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-8"
            />
          </div>

          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger className="w-[150px]">
              <SelectValue placeholder="Status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Status</SelectItem>
              <SelectItem value="pending">Pending</SelectItem>
              <SelectItem value="in_progress">In Progress</SelectItem>
              <SelectItem value="completed">Completed</SelectItem>
              <SelectItem value="cancelled">Cancelled</SelectItem>
            </SelectContent>
          </Select>

          <Select value={priorityFilter} onValueChange={setPriorityFilter}>
            <SelectTrigger className="w-[150px]">
              <SelectValue placeholder="Priority" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Priority</SelectItem>
              <SelectItem value="low">Low</SelectItem>
              <SelectItem value="medium">Medium</SelectItem>
              <SelectItem value="high">High</SelectItem>
            </SelectContent>
          </Select>

          <Select
            value={assignedToFilter}
            onValueChange={setAssignedToFilter}
          >
            <SelectTrigger className="w-[150px]">
              <SelectValue placeholder="Assigned To" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Users</SelectItem>
              {/* <SelectItem value="me">My Tasks</SelectItem> */}
              {/* Temporarily hid 'My Tasks' until auth context is fully integrated */}
              {users.map((u) => (
                <SelectItem key={u.id} value={u.id}>
                  {u.full_name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <Button onClick={handleCreateTask}>
          <Plus className="mr-2 h-4 w-4" />
          Create Task
        </Button>
      </div>

      {/* Tasks List */}
      <Card>
        <CardContent className="pt-6">
          <TaskList
            tasks={tasksList}
            onEdit={handleEditTask}
            onDelete={handleDeleteTask}
            onStatusChange={handleStatusChange}
          />
        </CardContent>
      </Card>

      {/* Task Form Dialog */}
      <TaskForm
        open={isFormOpen}
        onOpenChange={setIsFormOpen}
        task={editingTask}
        users={users}
        branches={branches}
        onSuccess={handleFormSuccess}
      />
    </div>
  )
}
