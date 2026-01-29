import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useClientApi } from '@/lib/hooks/use-client-api'
import { toast } from 'sonner'
import type { Document } from '@/lib/actions/documents'

export function useDocuments(filters: any = {}) {
    const { api } = useClientApi()

    return useQuery({
        queryKey: ['documents', filters],
        queryFn: async () => {
            const query = new URLSearchParams()
            if (filters?.branch_id) query.set('branch_id', filters.branch_id)
            if (filters?.status) query.set('status', filters.status)
            if (filters?.document_type) query.set('document_type', filters.document_type)

            const queryString = query.toString()
            const endpoint = `/api/documents${queryString ? `?${queryString}` : ''}`

            try {
                const response = await api.get(endpoint)

                if (!response) {
                    console.error('[useDocuments] API returned no response')
                    return []
                }

                if (!response.success) {
                    console.error('[useDocuments] API error:', response.error)
                    throw new Error(response.error?.message || 'Failed to fetch documents')
                }

                const data = response.data ?? []
                console.log('[useDocuments] Fetched:', data.length, 'records')
                return data as Document[]
            } catch (err) {
                console.error('[useDocuments] Request failed:', err)
                throw err
            }
        },
    })
}

export function useDeleteDocument() {
    const { api } = useClientApi()
    const queryClient = useQueryClient()

    return useMutation({
        mutationFn: async (id: string) => {
            const response = await api.delete(`/api/documents/${id}`)
            if (!response.success) {
                throw new Error(response.error?.message || 'Failed to delete document')
            }
            return response.data
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['documents'] })
            toast.success('Document deleted successfully')
        },
        onError: (err: any) => {
            toast.error(err.message)
        }
    })
}
