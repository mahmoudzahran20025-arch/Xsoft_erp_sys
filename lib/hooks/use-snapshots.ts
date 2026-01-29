'use client'

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { getSnapshots, updateSnapshot, createBulkSnapshots, approveSnapshot, type InventorySnapshot, type SnapshotFilters, type CreateSnapshotData } from '@/lib/actions/snapshots'
import { toast } from 'sonner'

export const snapshotKeys = {
    all: ['snapshots'] as const,
    list: (filters: SnapshotFilters) => [...snapshotKeys.all, 'list', filters] as const,
    detail: (id: string) => [...snapshotKeys.all, 'detail', id] as const,
}

export function useDailySnapshots(filters: SnapshotFilters) {
    return useQuery({
        queryKey: snapshotKeys.list(filters),
        queryFn: async () => {
            const result = await getSnapshots(filters)
            if (!result.success) throw new Error(result.error)
            return (result.data ?? []) as InventorySnapshot[]
        },
        enabled: !!filters.branch_id
    })
}

export function useUpdateSnapshot() {
    const queryClient = useQueryClient()
    return useMutation({
        mutationFn: async ({ id, data }: { id: string, data: { evening_count?: number | null, notes?: string } }) => {
            // Cast strictly for the API call if needed, or update `updateSnapshot` action signature
            const result = await updateSnapshot(id, data)
            if (!result.success) throw new Error(result.error)
            return result.data
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: snapshotKeys.all })
            toast.success('Snapshot updated')
        },
        onError: (err: any) => toast.error(err.message)
    })
}

export function useInitializeMorningCount() {
    const queryClient = useQueryClient()
    return useMutation({
        mutationFn: async (snapshots: CreateSnapshotData[]) => {
            const result = await createBulkSnapshots(snapshots)
            if (!result.success) throw new Error(result.error)
            return result.data
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: snapshotKeys.all })
            toast.success('Morning count initialized')
        },
        onError: (err: any) => toast.error(err.message)
    })
}

export function useApproveSnapshot() {
    const queryClient = useQueryClient()
    return useMutation({
        mutationFn: async (id: string) => {
            const result = await approveSnapshot(id)
            if (!result.success) throw new Error(result.error)
            return result.data
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: snapshotKeys.all })
            toast.success('Snapshot approved')
        },
        onError: (err: any) => toast.error(err.message)
    })
}
