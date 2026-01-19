/**
 * Optimistic update utilities for React Query
 * Requirements: 17.8, 17.9
 */

import {
  useMutation,
  useQueryClient,
  UseMutationOptions,
  QueryKey,
} from '@tanstack/react-query'
import { toast } from 'sonner'

interface OptimisticMutationOptions<TData, TError, TVariables, TContext> {
  mutationFn: (variables: TVariables) => Promise<TData>
  queryKey: QueryKey
  updateFn: (oldData: any, variables: TVariables) => any
  successMessage?: string
  errorMessage?: string
  onSuccess?: (data: TData, variables: TVariables, context: TContext) => void
  onError?: (error: TError, variables: TVariables, context?: TContext) => void
}

/**
 * Hook for mutations with optimistic updates
 * 
 * Automatically handles:
 * - Optimistic UI updates
 * - Rollback on error
 * - Cache invalidation on success
 * - Toast notifications
 */
export function useOptimisticMutation<
  TData = unknown,
  TError = Error,
  TVariables = void,
  TContext = { previousData?: any }
>({
  mutationFn,
  queryKey,
  updateFn,
  successMessage,
  errorMessage,
  onSuccess,
  onError,
}: OptimisticMutationOptions<TData, TError, TVariables, TContext>) {
  const queryClient = useQueryClient()

  return useMutation<TData, TError, TVariables, TContext>({
    mutationFn,
    
    // Optimistically update the cache before mutation
    onMutate: async (variables) => {
      // Cancel any outgoing refetches
      await queryClient.cancelQueries({ queryKey })

      // Snapshot the previous value
      const previousData = queryClient.getQueryData(queryKey)

      // Optimistically update to the new value
      queryClient.setQueryData(queryKey, (old: any) => updateFn(old, variables))

      // Return context with the previous value
      return { previousData } as TContext
    },

    // On success, invalidate and refetch
    onSuccess: (data, variables, context) => {
      queryClient.invalidateQueries({ queryKey })
      
      if (successMessage) {
        toast.success(successMessage)
      }
      
      onSuccess?.(data, variables, context)
    },

    // On error, rollback to the previous value
    onError: (error, variables, context) => {
      if (context && typeof context === 'object' && 'previousData' in context) {
        queryClient.setQueryData(queryKey, (context as any).previousData)
      }
      
      const message = errorMessage || (error instanceof Error ? error.message : 'An error occurred')
      toast.error(message)
      
      onError?.(error, variables, context)
    },

    // Always refetch after error or success
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey })
    },
  })
}

/**
 * Hook for creating items with optimistic updates
 */
export function useOptimisticCreate<TData, TVariables>(
  mutationFn: (variables: TVariables) => Promise<TData>,
  queryKey: QueryKey,
  options?: {
    successMessage?: string
    errorMessage?: string
  }
) {
  return useOptimisticMutation({
    mutationFn,
    queryKey,
    updateFn: (oldData: TData[], variables: TVariables) => {
      // Add optimistic item to the list
      const optimisticItem = {
        ...variables,
        id: `temp-${Date.now()}`,
        _optimistic: true,
      }
      return [...(oldData || []), optimisticItem]
    },
    successMessage: options?.successMessage || 'Created successfully',
    errorMessage: options?.errorMessage,
  })
}

/**
 * Hook for updating items with optimistic updates
 */
export function useOptimisticUpdate<TData extends { id: string }, TVariables extends { id: string }>(
  mutationFn: (variables: TVariables) => Promise<TData>,
  queryKey: QueryKey,
  options?: {
    successMessage?: string
    errorMessage?: string
  }
) {
  return useOptimisticMutation({
    mutationFn,
    queryKey,
    updateFn: (oldData: TData[], variables: TVariables) => {
      // Update the item in the list
      return (oldData || []).map((item) =>
        item.id === variables.id ? { ...item, ...variables, _optimistic: true } : item
      )
    },
    successMessage: options?.successMessage || 'Updated successfully',
    errorMessage: options?.errorMessage,
  })
}

/**
 * Hook for deleting items with optimistic updates
 */
export function useOptimisticDelete<TData extends { id: string }>(
  mutationFn: (id: string) => Promise<void>,
  queryKey: QueryKey,
  options?: {
    successMessage?: string
    errorMessage?: string
  }
) {
  return useOptimisticMutation({
    mutationFn,
    queryKey,
    updateFn: (oldData: TData[], id: string) => {
      // Remove the item from the list
      return (oldData || []).filter((item) => item.id !== id)
    },
    successMessage: options?.successMessage || 'Deleted successfully',
    errorMessage: options?.errorMessage,
  })
}

/**
 * Hook for toggling boolean properties with optimistic updates
 */
export function useOptimisticToggle<TData extends { id: string }>(
  mutationFn: (variables: { id: string; field: keyof TData }) => Promise<TData>,
  queryKey: QueryKey,
  field: keyof TData,
  options?: {
    successMessage?: string
    errorMessage?: string
  }
) {
  return useOptimisticMutation({
    mutationFn,
    queryKey,
    updateFn: (oldData: TData[], variables: { id: string }) => {
      // Toggle the field value
      return (oldData || []).map((item) =>
        item.id === variables.id
          ? { ...item, [field]: !item[field], _optimistic: true }
          : item
      )
    },
    successMessage: options?.successMessage,
    errorMessage: options?.errorMessage,
  })
}
