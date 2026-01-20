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
  getTasks,
  deleteTask,
  updateTaskStatus,
} from '@/lib/actions/tasks'
import { toast } from 'sonner'
import type { Task, User } from '@/db/schema'
interface TasksViewProps {
  user: User
  initialUsers: Array<{ id: string; full_name: string }>
  initialBranches: Array<{ id: string; name: string }>
}

export function TasksView({ user, initialUsers, initialBranches }: TasksViewProps) {
  const [tasks, setTasks] = React.useState<
    Array<{
      task: Task
      assignedUser: {
        id: string
        full_name: string
        email: string
      } | null
    }>
  >([])
  const [filteredTasks, setFilteredTasks] = React.useState(tasks)
  const [isFormOpen, setIsFormOpen] = React.useState(false)
  const [editingTask, setEditingTask] = React.useState<Task | undefined>()
  const [isLoading, setIsLoading] = React.useState(true)
  const [searchQuery, setSearchQuery] = React.useState('')
  const [statusFilter, setStatusFilter] = React.useState<string>('all')
  const [priorityFilter, setPriorityFilter] = React.useState<string>('all')
  const [assignedToFilter, setAssignedToFilter] = React.useState<string>('all')
  const [allUsers] = React.useState(initialUsers)
  const [allBranches] = React.useState(initialBranches)

  const loadTasks = React.useCallback(async () => {
    try {
      setIsLoading(true)
      const result = await getTasks()
      if (!result.success) {
        throw new Error(result.error || 'Failed to load tasks')
      }
      const data = result.data || []
      setTasks(data)
      setFilteredTasks(data)
    } catch (error) {
      toast.error('Failed to load tasks')
      console.error('Error loading tasks:', error)
    } finally {
      setIsLoading(false)
    }
  }, [])

  React.useEffect(() => {
    loadTasks()
  }, [loadTasks])

  // Apply filters
  React.useEffect(() => {
    let filtered = tasks

    // Search filter
    if (searchQuery) {
      filtered = filtered.filter(
        ({ task }) =>
          task.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
          task.description.toLowerCase().includes(searchQuery.toLowerCase())
      )
    }

    // Status filter
    if (statusFilter !== 'all') {
      filtered = filtered.filter(({ task }) => task.status === statusFilter)
    }

    // Priority filter
    if (priorityFilter !== 'all') {
      filtered = filtered.filter(({ task }) => task.priority === priorityFilter)
    }

    // Assigned to filter
    if (assignedToFilter === 'me') {
      filtered = filtered.filter(({ task }) => task.assigned_to === user.id)
    } else if (assignedToFilter !== 'all') {
      filtered = filtered.filter(
        ({ task }) => task.assigned_to === assignedToFilter
      )
    }

    setFilteredTasks(filtered)
  }, [
    tasks,
    searchQuery,
    statusFilter,
    priorityFilter,
    assignedToFilter,
    user.id,
  ])

  const handleCreateTask = () => {
    setEditingTask(undefined)
    setIsFormOpen(true)
  }

  const handleEditTask = (task: Task) => {
    setEditingTask(task)
    setIsFormOpen(true)
  }

  const handleDeleteTask = async (taskId: string) => {
    if (!confirm('Are you sure you want to delete this task?')) {
      return
    }

    try {
      await deleteTask(taskId)
      toast.success('Task deleted successfully')
      loadTasks()
    } catch (error) {
      toast.error('Failed to delete task')
      console.error('Error deleting task:', error)
    }
  }

  const handleStatusChange = async (
    taskId: string,
    status: Task['status']
  ) => {
    try {
      await updateTaskStatus(taskId, status)
      toast.success('Task status updated successfully')
      loadTasks()
    } catch (error) {
      toast.error('Failed to update task status')
      console.error('Error updating task status:', error)
    }
  }

  const handleFormSuccess = () => {
    loadTasks()
  }

  // Get task counts by status
  const pendingCount = tasks.filter(
    ({ task }) => task.status === 'pending'
  ).length
  const inProgressCount = tasks.filter(
    ({ task }) => task.status === 'in_progress'
  ).length
  const completedCount = tasks.filter(
    ({ task }) => task.status === 'completed'
  ).length
  const myTasksCount = tasks.filter(
    ({ task }) => task.assigned_to === user.id
  ).length

  if (isLoading) {
    return <div>Loading tasks...</div>
  }

  return (
    <div className="space-y-6">
      {/* Stats Cards */}
      <div className="grid gap-4 md:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">My Tasks</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{myTasksCount}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Pending</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{pendingCount}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">In Progress</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{inProgressCount}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Completed</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{completedCount}</div>
          </CardContent>
        </Card>
      </div>

      {/* Filters and Actions */}
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div className="flex flex-1 gap-2">
          <div className="relative flex-1 max-w-sm">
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
              <SelectItem value="me">My Tasks</SelectItem>
              {allUsers.map((u) => (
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
            tasks={filteredTasks}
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
        users={allUsers}
        branches={allBranches}
        onSuccess={handleFormSuccess}
      />
    </div>
  )
}
