/**
 * Tasks API Hooks
 * 
 * TanStack Query hooks for task management operations.
 */

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useClientApi } from '@/lib/hooks/use-client-api'
import { toast } from 'sonner'
import type { Task } from '@/db/schema'

// ============================================================================
// TYPES
// ============================================================================

export interface CreateTaskInput {
    title: string
    description?: string
    assigned_to?: string
    priority: 'low' | 'medium' | 'high'
    due_date?: Date
}

export interface UpdateTaskInput {
    title?: string
    description?: string
    assigned_to?: string
    priority?: 'low' | 'medium' | 'high'
    status?: 'pending' | 'in_progress' | 'completed' | 'cancelled'
    due_date?: Date
}

// ============================================================================
// QUERY KEYS
// ============================================================================

export const taskKeys = {
    all: ['tasks'] as const,
    lists: () => [...taskKeys.all, 'list'] as const,
    list: (filters?: any) => [...taskKeys.lists(), filters] as const,
    details: () => [...taskKeys.all, 'detail'] as const,
    detail: (id: string) => [...taskKeys.details(), id] as const,
}

// ============================================================================
// HOOKS
// ============================================================================

/**
 * Fetch all tasks
 */
export interface TaskFilters {
    assigned_to?: string
    status?: 'pending' | 'in_progress' | 'completed' | 'cancelled'
    priority?: 'low' | 'medium' | 'high' | 'urgent'
    branch_id?: string
    search?: string
}

/**
 * Fetch all tasks
 */
export function useTasks(filters?: TaskFilters) {
    const { api } = useClientApi()

    return useQuery({
        queryKey: taskKeys.list(filters),
        queryFn: async () => {
            const params = new URLSearchParams()
            if (filters?.assigned_to) params.set('assigned_to', filters.assigned_to)
            if (filters?.status && (filters.status as string) !== 'all') params.set('status', filters.status)
            if (filters?.priority && (filters.priority as string) !== 'all') params.set('priority', filters.priority)
            if (filters?.branch_id) params.set('branch_id', filters.branch_id)
            if (filters?.search) params.set('search', filters.search)

            const query = params.toString()
            const response = await api.get(`/api/tasks${query ? `?${query}` : ''}`)

            if (!response.success) {
                throw new Error(response.error?.message || 'Failed to fetch tasks')
            }

            return {
                data: response.data as any[], // The API seems to return joined data, keeping any for now or need strict type
                aggregations: response.aggregations as {
                    pending: number
                    in_progress: number
                    completed: number
                    overdue: number
                    total_tasks: number
                } | undefined
            }
        },
    })
}

/**
 * Create a new task
 */
export function useCreateTask() {
    const { api } = useClientApi()
    const queryClient = useQueryClient()

    return useMutation({
        mutationFn: async (input: CreateTaskInput) => {
            const response = await api.post('/api/tasks', input)
            if (!response.success) {
                throw new Error(response.error?.message || 'Failed to create task')
            }
            return response.data as Task
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: taskKeys.lists() })
            toast.success('Task created successfully')
        },
        onError: (error: Error) => {
            toast.error(error.message)
        },
    })
}

/**
 * Update an existing task
 */
export function useUpdateTask() {
    const { api } = useClientApi()
    const queryClient = useQueryClient()

    return useMutation({
        mutationFn: async ({ id, data }: { id: string; data: UpdateTaskInput }) => {
            const response = await api.put(`/api/tasks/${id}`, data)
            if (!response.success) {
                throw new Error(response.error?.message || 'Failed to update task')
            }
            return response.data as Task
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: taskKeys.lists() })
            toast.success('Task updated successfully')
        },
        onError: (error: Error) => {
            toast.error(error.message)
        },
    })
}

/**
 * Update task status
 */
export function useUpdateTaskStatus() {
    const { api } = useClientApi()
    const queryClient = useQueryClient()

    return useMutation({
        mutationFn: async ({ id, status }: { id: string; status: Task['status'] }) => {
            const response = await api.put(`/api/tasks/${id}`, { status }) // Assuming generic update handles status or specific endpoint
            if (!response.success) {
                throw new Error(response.error?.message || 'Failed to update task status')
            }
            return response.data as Task
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: taskKeys.lists() })
            toast.success('Task status updated successfully')
        },
        onError: (error: Error) => {
            toast.error(error.message)
        },
    })
}

/**
 * Delete a task
 */
export function useDeleteTask() {
    const { api } = useClientApi()
    const queryClient = useQueryClient()

    return useMutation({
        mutationFn: async (id: string) => {
            const response = await api.delete(`/api/tasks/${id}`)
            if (!response.success) {
                throw new Error(response.error?.message || 'Failed to delete task')
            }
            return id
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: taskKeys.lists() })
            toast.success('Task deleted successfully')
        },
        onError: (error: Error) => {
            toast.error(error.message)
        },
    })
}
