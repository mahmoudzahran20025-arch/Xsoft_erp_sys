import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useClientApi } from './use-client-api'
import { toast } from 'sonner'

export type Supplier = {
    id: string
    name: string
    contact_person?: string
    phone?: string
    email?: string
    tax_id?: string
    address?: string
    active: boolean
    created_at: string
    updated_at: string
}

export function useSuppliers() {
    const { api, isLoaded } = useClientApi()
    const queryClient = useQueryClient()

    const { data: suppliers = [], isLoading, error } = useQuery({
        queryKey: ['suppliers'],
        queryFn: async () => {
            const response = await api.get('/api/suppliers')
            if (!response.success) throw new Error(response.error?.message)
            return (response.data as any).suppliers ?? []
        },
        enabled: isLoaded,
    })

    const createSupplier = useMutation({
        mutationFn: async (data: Partial<Supplier>) => {
            const response = await api.post('/api/suppliers', data)
            if (!response.success) throw new Error(response.error?.message)
            return response.data
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['suppliers'] })
            toast.success('Supplier created successfully')
        },
        onError: (error: Error) => {
            toast.error(error.message)
        },
    })

    // Hook specifically for dropdowns (active only)
    const useActiveSuppliers = () => useQuery({
        queryKey: ['suppliers', 'active'],
        queryFn: async () => {
            const response = await api.get('/api/suppliers?active_only=true')
            if (!response.success) throw new Error(response.error?.message)
            return (response.data as any).suppliers ?? []
        },
        enabled: isLoaded,
    })

    return {
        suppliers,
        createSupplier,
        isLoading,
        error,
        useActiveSuppliers
    }
}
