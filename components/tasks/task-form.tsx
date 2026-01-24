'use client'

import * as React from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Checkbox } from '@/components/ui/checkbox'
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group'
import { ScrollArea } from '@/components/ui/scroll-area'
import { useCreateTask, useUpdateTask } from '@/lib/hooks/use-tasks'
import type { Task } from '@/db/schema'
import { Loader2 } from 'lucide-react'

const taskFormSchema = z.object({
  title: z.string().min(1, 'Title is required'),
  description: z.string().optional(),
  assigned_to: z.string().optional(),

  // Broadcasting Logic
  assignment_type: z.enum(['single', 'broadcast']).default('single'),
  branch_id: z.string().optional(), // Required if single
  branch_ids: z.array(z.string()).default([]), // Required if broadcast

  due_date: z.string().optional(),
  priority: z.enum(['low', 'medium', 'high', 'urgent']).default('medium'),
  status: z
    .enum(['pending', 'in_progress', 'completed', 'cancelled'])
    .default('pending'),
  task_value: z.coerce.number().min(0).max(500).default(70),
}).refine((data) => {
  if (data.assignment_type === 'single' && !data.branch_id) return false;
  if (data.assignment_type === 'broadcast' && data.branch_ids.length === 0) return false;
  return true;
}, {
  message: "Branch selection is required",
  path: ["branch_id"]
});

type TaskFormValues = z.infer<typeof taskFormSchema>

interface TaskFormProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  task?: Task
  users: Array<{ id: string; full_name: string }>
  branches: Array<{ id: string; name: string }>
  onSuccess?: () => void
}

export function TaskForm({
  open,
  onOpenChange,
  task,
  users,
  branches,
  onSuccess,
}: TaskFormProps) {
  const createTask = useCreateTask()
  const updateTask = useUpdateTask()

  const isPending = createTask.isPending || updateTask.isPending

  const form = useForm<TaskFormValues>({
    resolver: zodResolver(taskFormSchema),
    defaultValues: {
      title: '',
      description: '',
      assigned_to: '',
      assignment_type: 'single',
      branch_id: '',
      branch_ids: [],
      due_date: '',
      priority: 'medium',
      status: 'pending',
      task_value: 70
    },
  })

  // Set initial values when editing
  React.useEffect(() => {
    if (task) {
      form.reset({
        title: task.title,
        description: task.description || '',
        assigned_to: task.assigned_to || '',
        assignment_type: 'single', // Editing always defaults to single (edit individual instance)
        branch_id: task.branch_id,
        branch_ids: [],
        due_date: task.due_date ? new Date(task.due_date).toISOString().split('T')[0] : '',
        priority: task.priority,
        status: task.status,
        // @ts-ignore
        task_value: task.task_value || 70
      })
    } else {
      form.reset({
        title: '',
        description: '',
        assigned_to: '',
        assignment_type: 'single',
        branch_id: '',
        branch_ids: [],
        due_date: '',
        priority: 'medium',
        status: 'pending',
        task_value: 70
      })
    }
  }, [task, form])

  const assignmentType = form.watch('assignment_type');

  async function onSubmit(data: TaskFormValues) {
    try {
      const taskData = {
        ...data,
        due_date: data.due_date ? new Date(data.due_date) : undefined,
        assigned_to: data.assigned_to || undefined,
        description: data.description || undefined,
        // Ensure backend receives correct branch data based on type
        branch_id: data.assignment_type === 'single' ? data.branch_id : undefined,
        branch_ids: data.assignment_type === 'broadcast' ? data.branch_ids : undefined,
      }

      if (task) {
        // Edit Mode (Single Task Only)
        // @ts-ignore 
        await updateTask.mutateAsync({ id: task.id, data: taskData })
      } else {
        // Create Mode
        // @ts-ignore
        await createTask.mutateAsync(taskData)
      }

      onOpenChange(false)
      form.reset()
      onSuccess?.()
    } catch (error) {
      console.error('Error submitting task:', error)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{task ? 'Edit Task' : 'Create New Task'}</DialogTitle>
          <DialogDescription>
            {task
              ? 'Update the task details below'
              : 'Fill in the details to create a new task (or broadcast to multiple branches)'}
          </DialogDescription>
        </DialogHeader>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">

            {/* Title */}
            <FormField
              control={form.control}
              name="title"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Title</FormLabel>
                  <FormControl>
                    <Input placeholder="Enter task title" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            {/* Description */}
            <FormField
              control={form.control}
              name="description"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Description</FormLabel>
                  <FormControl>
                    <Textarea
                      placeholder="Enter task description"
                      rows={3}
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            {/* Assignment Type (Create Mode Only) */}
            {!task && (
              <FormField
                control={form.control}
                name="assignment_type"
                render={({ field }) => (
                  <FormItem className="space-y-3">
                    <FormLabel>Assignment Mode</FormLabel>
                    <FormControl>
                      <RadioGroup
                        onValueChange={field.onChange}
                        defaultValue={field.value}
                        className="flex flex-col space-y-1"
                      >
                        <FormItem className="flex items-center space-x-3 space-y-0">
                          <FormControl>
                            <RadioGroupItem value="single" />
                          </FormControl>
                          <FormLabel className="font-normal">
                            Single Branch (Standard)
                          </FormLabel>
                        </FormItem>
                        <FormItem className="flex items-center space-x-3 space-y-0">
                          <FormControl>
                            <RadioGroupItem value="broadcast" />
                          </FormControl>
                          <FormLabel className="font-normal">
                            Broadcast (Multiple Branches)
                          </FormLabel>
                        </FormItem>
                      </RadioGroup>
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            )}

            <div className="grid grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="assigned_to"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Assigned To</FormLabel>
                    <Select
                      onValueChange={field.onChange}
                      defaultValue={field.value}
                      value={field.value}
                    >
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="Select user (Manager)" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {users.map((user) => (
                          <SelectItem key={user.id} value={user.id}>
                            {user.full_name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormDescription>
                      For broadcast, this user must exist in all branches (e.g. Area Manager).
                    </FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />

              {/* Branch Selection Logic */}
              {assignmentType === 'single' ? (
                <FormField
                  control={form.control}
                  name="branch_id"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Branch</FormLabel>
                      <Select
                        onValueChange={field.onChange}
                        defaultValue={field.value}
                        value={field.value}
                      >
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue placeholder="Select branch" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {branches.map((branch) => (
                            <SelectItem key={branch.id} value={branch.id}>
                              {branch.name}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              ) : (
                <FormField
                  control={form.control}
                  name="branch_ids"
                  render={() => (
                    <FormItem>
                      <FormLabel className="mb-4">Select Target Branches</FormLabel>
                      <ScrollArea className="h-[200px] border rounded-md p-4">
                        {branches.map((branch) => (
                          <FormField
                            key={branch.id}
                            control={form.control}
                            name="branch_ids"
                            render={({ field }) => {
                              return (
                                <FormItem
                                  key={branch.id}
                                  className="flex flex-row items-start space-x-3 space-y-0 mb-2"
                                >
                                  <FormControl>
                                    <Checkbox
                                      checked={field.value?.includes(branch.id)}
                                      onCheckedChange={(checked) => {
                                        return checked
                                          ? field.onChange([...field.value, branch.id])
                                          : field.onChange(
                                            field.value?.filter(
                                              (value) => value !== branch.id
                                            )
                                          )
                                      }}
                                    />
                                  </FormControl>
                                  <FormLabel className="font-normal">
                                    {branch.name}
                                  </FormLabel>
                                </FormItem>
                              )
                            }}
                          />
                        ))}
                      </ScrollArea>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              )}
            </div>

            <div className="grid grid-cols-3 gap-4">
              <FormField
                control={form.control}
                name="due_date"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Due Date</FormLabel>
                    <FormControl>
                      <Input type="date" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="priority"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Priority</FormLabel>
                    <Select
                      onValueChange={field.onChange}
                      defaultValue={field.value}
                      value={field.value}
                    >
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="Select priority" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="low">Low</SelectItem>
                        <SelectItem value="medium">Medium</SelectItem>
                        <SelectItem value="high">High</SelectItem>
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />

              {/* Status - Edit Mode Only */}
              {task && (
                <FormField
                  control={form.control}
                  name="status"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Status</FormLabel>
                      <Select
                        onValueChange={field.onChange}
                        defaultValue={field.value}
                        value={field.value}
                      >
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue placeholder="Select status" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          <SelectItem value="pending">Pending</SelectItem>
                          <SelectItem value="in_progress">In Progress</SelectItem>
                          <SelectItem value="completed">Completed</SelectItem>
                          <SelectItem value="cancelled">Cancelled</SelectItem>
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              )}

              {/* Task Points Value - Gamification */}
              <FormField
                control={form.control}
                name="task_value"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Task Points 🪙</FormLabel>
                    <FormControl>
                      <Input
                        type="number"
                        min={0}
                        max={500}
                        placeholder="70"
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

            </div>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => onOpenChange(false)}
                disabled={isPending}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={isPending}>
                {isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                {isPending
                  ? task
                    ? 'Updating...'
                    : 'Creating...'
                  : task
                    ? 'Update Task'
                    : 'Create Task'}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  )
}
