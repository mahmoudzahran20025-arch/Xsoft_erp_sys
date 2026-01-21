'use client'

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import {
    getDocuments,
    deleteDocument,
    updateDocumentStatus,
    type DocumentFilters,
    type DocumentStatus
} from '@/lib/actions/documents'
import { toast } from 'sonner'

export function useDocuments(filters: DocumentFilters = {}) {
    const queryClient = useQueryClient()

    const query = useQuery({
        queryKey: ['documents', filters],
        queryFn: async () => {
            const result = await getDocuments(filters)
            if (!result.success) throw new Error(result.error)
            return result.data || []
        }
    })

    const deleteMutation = useMutation({
        mutationFn: deleteDocument,
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['documents'] })
            toast.success('Document deleted successfully')
        },
        onError: (error: Error) => {
            toast.error('Failed to delete document: ' + error.message)
        }
    })

    const updateStatusMutation = useMutation({
        mutationFn: ({ id, status }: { id: string; status: DocumentStatus }) =>
            updateDocumentStatus(id, status),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['documents'] })
            toast.success('Document status updated')
        },
        onError: (error: Error) => {
            toast.error('Failed to update status: ' + error.message)
        }
    })

    return {
        ...query,
        deleteDocument: deleteMutation.mutate,
        isDeleting: deleteMutation.isPending,
        updateStatus: updateStatusMutation.mutate,
        isUpdating: updateStatusMutation.isPending
    }
}
