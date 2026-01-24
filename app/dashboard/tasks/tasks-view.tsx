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
import { Plus, Search, Users } from 'lucide-react'
import { TaskList } from '@/components/tasks/task-list'
import { TaskForm } from '@/components/tasks/task-form'
import { BulkTaskAssignment } from '@/components/tasks/bulk-task-assignment'
import {
  useTasks,
  useUpdateTaskStatus,
  useDeleteTask
} from '@/lib/hooks/use-tasks'
import { useUsers } from '@/lib/hooks/use-users'
import { useBranches } from '@/lib/hooks/use-branches'
import { useAuth } from '@/lib/hooks/use-auth'
import { toast } from 'sonner'
import type { Task } from '@/db/schema'
import { useDebounce } from '@/lib/hooks/use-debounce'
import { Skeleton } from '@/components/ui/skeleton'

// Roles that can access all branches
const ALL_BRANCHES_ROLES = ['Admin', 'OperationsManager']

export function TasksView() {
  const { user } = useAuth()
  const [isFormOpen, setIsFormOpen] = React.useState(false)
  const [isBulkOpen, setIsBulkOpen] = React.useState(false)
  const [editingTask, setEditingTask] = React.useState<Task | undefined>()

  // Check if user can access all branches
  const canAccessAllBranches = ALL_BRANCHES_ROLES.includes(user?.role || '')
  const userBranchId = user?.branch_id

  // Filters
  const [searchQuery, setSearchQuery] = React.useState('')
  const debouncedSearch = useDebounce(searchQuery, 500)
  const [statusFilter, setStatusFilter] = React.useState<string>('all')
  const [priorityFilter, setPriorityFilter] = React.useState<string>('all')
  const [assignedToFilter, setAssignedToFilter] = React.useState<string>('all')
  const [branchFilter, setBranchFilter] = React.useState<string>('all')

  // Auto-set branch filter for single-branch users
  React.useEffect(() => {
    if (!canAccessAllBranches && userBranchId) {
      setBranchFilter(userBranchId)
    }
  }, [canAccessAllBranches, userBranchId])

  // Effective branch filter (always apply user's branch for non-admin)
  const effectiveBranchFilter = canAccessAllBranches
    ? (branchFilter !== 'all' ? branchFilter : undefined)
    : userBranchId || undefined

  // Hooks
  const { data: tasksResponse, isLoading: isTasksLoading } = useTasks({
    search: debouncedSearch,
    status: statusFilter !== 'all' ? (statusFilter as any) : undefined,
    priority: priorityFilter !== 'all' ? (priorityFilter as any) : undefined,
    assigned_to: assignedToFilter !== 'all' && assignedToFilter !== 'me' ? assignedToFilter : undefined,
    branch_id: effectiveBranchFilter,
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
        <Card className="bg-white/50 backdrop-blur-sm border-blue-100 dark:border-blue-900/20 shadow-sm hover:shadow-md transition-all">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-blue-600 dark:text-blue-400">إجمالي المهام</CardTitle>
            <div className="h-4 w-4 rounded-full bg-blue-100 dark:bg-blue-900/30" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{taskStats.total_tasks}</div>
            <p className="text-xs text-muted-foreground mt-1">مهام مسجلة</p>
          </CardContent>
        </Card>
        <Card className="bg-white/50 backdrop-blur-sm border-yellow-100 dark:border-yellow-900/20 shadow-sm hover:shadow-md transition-all">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-yellow-600 dark:text-yellow-400">قيد التنفيذ</CardTitle>
            <div className="h-4 w-4 rounded-full bg-yellow-100 dark:bg-yellow-900/30" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{taskStats.in_progress}</div>
            <p className="text-xs text-muted-foreground mt-1">جاري العمل عليها</p>
          </CardContent>
        </Card>
        <Card className="bg-white/50 backdrop-blur-sm border-green-100 dark:border-green-900/20 shadow-sm hover:shadow-md transition-all">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-green-600 dark:text-green-400">مكتملة</CardTitle>
            <div className="h-4 w-4 rounded-full bg-green-100 dark:bg-green-900/30" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{taskStats.completed}</div>
            <p className="text-xs text-muted-foreground mt-1">تم إنجازها</p>
          </CardContent>
        </Card>
        <Card className="bg-white/50 backdrop-blur-sm border-purple-100 dark:border-purple-900/20 shadow-sm hover:shadow-md transition-all">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-purple-600 dark:text-purple-400">معدل الإنجاز</CardTitle>
            <div className="h-4 w-4 rounded-full bg-purple-100 dark:bg-purple-900/30" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {taskStats.total_tasks > 0 ? Math.round((taskStats.completed / taskStats.total_tasks) * 100) : 0}%
            </div>
            <p className="text-xs text-muted-foreground mt-1">نسبة الإتمام الكلية</p>
          </CardContent>
        </Card>
      </div>

      <div className="flex flex-col gap-4">
        {/* Main Controls - Search & Create */}
        <div className="flex flex-col md:flex-row gap-4 items-center justify-between bg-card p-4 rounded-lg border shadow-sm">
          <div className="relative flex-1 w-full md:max-w-md">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="ابحث عن مهمة..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-9 bg-muted/30 border-none shadow-none focus-visible:ring-1"
            />
          </div>

          <div className="flex items-center gap-2 w-full md:w-auto">
            <Button variant="outline" onClick={() => setIsBulkOpen(true)} className="flex-1 md:flex-none">
              <Users className="mr-2 h-4 w-4" />
              إسناد جماعي
            </Button>
            <Button onClick={handleCreateTask} className="flex-1 md:flex-none bg-blue-600 hover:bg-blue-700">
              <Plus className="mr-2 h-4 w-4" />
              مهمة جديدة
            </Button>
          </div>
        </div>

        {/* Filters & Content */}
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
          {/* Sidebar Filters */}
          <Card className="h-fit lg:col-span-1 border-none shadow-sm bg-card/50">
            <CardHeader className="pb-3">
              <CardTitle className="text-sm uppercase tracking-wider text-muted-foreground">تصفية</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <label className="text-xs font-medium">الحالة</label>
                <Select value={statusFilter} onValueChange={setStatusFilter}>
                  <SelectTrigger className="w-full bg-background"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">الكل</SelectItem>
                    <SelectItem value="pending">قيد الانتظار</SelectItem>
                    <SelectItem value="in_progress">جاري العمل</SelectItem>
                    <SelectItem value="completed">مكتملة</SelectItem>
                    <SelectItem value="cancelled">ملغاة</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <label className="text-xs font-medium">الأولوية</label>
                <Select value={priorityFilter} onValueChange={setPriorityFilter}>
                  <SelectTrigger className="w-full bg-background"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">الكل</SelectItem>
                    <SelectItem value="high">عالية</SelectItem>
                    <SelectItem value="medium">متوسطة</SelectItem>
                    <SelectItem value="low">منخفضة</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <label className="text-xs font-medium">الموظف</label>
                <Select value={assignedToFilter} onValueChange={setAssignedToFilter}>
                  <SelectTrigger className="w-full bg-background"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">جميع الموظفين</SelectItem>
                    {users.map((u) => (
                      <SelectItem key={u.id} value={u.id}>{u.full_name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <label className="text-xs font-medium">الفرع</label>
                <Select value={branchFilter} onValueChange={setBranchFilter} disabled={!canAccessAllBranches}>
                  <SelectTrigger className="w-full bg-background"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {canAccessAllBranches && <SelectItem value="all">جميع الفروع</SelectItem>}
                    {branches.map((b) => (
                      <SelectItem key={b.id} value={b.id}>{b.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </CardContent>
          </Card>

          {/* Task List */}
          <div className="lg:col-span-3">
            <TaskList
              tasks={tasksList}
              onEdit={handleEditTask}
              onDelete={handleDeleteTask}
              onStatusChange={handleStatusChange}
            />
          </div>
        </div>
      </div>

      {/* Task Form Dialog */}
      <TaskForm
        open={isFormOpen}
        onOpenChange={setIsFormOpen}
        task={editingTask}
        users={users}
        branches={branches}
        onSuccess={handleFormSuccess}
      />

      {/* Bulk Task Assignment Dialog */}
      <BulkTaskAssignment
        open={isBulkOpen}
        onOpenChange={setIsBulkOpen}
        employees={users.filter(u => u.role !== 'Admin').map(u => ({
          id: u.id,
          full_name: u.full_name,
          role: u.role,
          branch_id: u.branch_id ?? undefined
        }))}
        branches={branches}
      />
    </div>
  )
}
