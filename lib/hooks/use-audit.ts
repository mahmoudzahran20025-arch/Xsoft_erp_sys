/**
 * Audit API Hooks
 * 
 * TanStack Query hooks for audit log operations.
 */

import { useQuery } from '@tanstack/react-query'
import { useClientApi } from '@/lib/hooks/use-client-api'

// ============================================================================
// TYPES
// ============================================================================

export interface AuditLogFilters {
    entityType?: string
    action?: string
    searchTerm?: string
    dateFrom?: Date
    dateTo?: Date
}

// ============================================================================
// QUERY KEYS
// ============================================================================

export const auditKeys = {
    all: ['audit'] as const,
    lists: () => [...auditKeys.all, 'list'] as const,
    list: (filters: AuditLogFilters, page: number) => [...auditKeys.lists(), filters, page] as const,
}

// ============================================================================
// HOOKS
// ============================================================================

/**
 * Fetch audit logs with filtering and pagination
 */
export function useAuditLogs(filters: AuditLogFilters, page: number = 0, limit: number = 50) {
    const { api } = useClientApi()

    return useQuery({
        queryKey: auditKeys.list(filters, page),
        queryFn: async () => {
            // Need to convert Date objects to ISO strings for API payload?
            // Assuming API expects JSON body with filters
            const response = await api.post('/api/audit', {
                filters,
                limit,
                offset: page * limit
            })

            if (!response.success) {
                throw new Error(response.error?.message || 'Failed to fetch audit logs')
            }

            return {
                logs: response.data as any[],
                total: response.meta?.total || 0 // Assuming meta contains total
            }
        },
        placeholderData: (previousData) => previousData, // Keep previous data while fetching new page
    })
}
