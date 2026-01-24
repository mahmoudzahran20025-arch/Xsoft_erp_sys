'use server'

import { api } from '@/lib/api-client'
import { auth } from '@clerk/nextjs/server'
import { shouldSkipAuth, DEV_MOCK_USER } from '@/lib/config'

// Auth helper that respects dev mode bypass
async function getServerUserId(): Promise<string | null> {
  if (shouldSkipAuth()) {
    return DEV_MOCK_USER.clerk_id
  }
  const { userId } = await auth()
  return userId
}

// ============================================================================
// Types
// ============================================================================

export interface AuditLog {
  id: string
  user_id: string
  action: string
  entity_type: string
  entity_id: string
  old_value?: any
  new_value?: any
  ip_address?: string
  user_agent?: string
  created_at: string
}

export interface AuditFilters {
  user_id?: string
  action?: string
  entity_type?: string
  entity_id?: string
  date_from?: Date
  date_to?: Date
}

// ============================================================================
// Audit Functions
// ============================================================================

/**
 * Create audit log entry
 * Requirements: 12.1, 12.2, 12.3, 12.4, 12.5, 12.6
 */
export async function createAuditLog(
  userId: string,
  action: string,
  entityType: string,
  entityId: string,
  changes?: {
    old_value?: any
    new_value?: any
  }
): Promise<{ success: boolean; error?: string }> {
  try {
    const response = await api.post('/api/audit/create', {
      user_id: userId,
      action,
      entity_type: entityType,
      entity_id: entityId,
      ...changes,
    })

    const errMsg = typeof response.error === 'string'
      ? response.error
      : response.error?.message || 'Failed to create audit log'

    if (!response.success) {
      throw new Error(errMsg)
    }

    return { success: true }
  } catch (error) {
    console.error('Error creating audit log:', error)
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to create audit log',
    }
  }
}

/**
 * Get audit logs with filters
 * Requirements: 12.7, 12.8, 12.9
 */
export async function getAuditLogs(
  filters: AuditFilters = {}
): Promise<{ success: boolean; data?: AuditLog[]; meta?: any; error?: string }> {
  try {
    const { userId } = await auth()
    if (!userId) {
      return { success: false, error: 'Unauthorized' }
    }

    // Convert filters to query params
    const params = new URLSearchParams()
    if (filters.user_id) params.append('user_id', filters.user_id)
    if (filters.action) params.append('action', filters.action)
    if (filters.entity_type) params.append('entity_type', filters.entity_type)
    if (filters.entity_id) params.append('entity_id', filters.entity_id)
    if (filters.date_from) params.append('date_from', filters.date_from.toISOString())
    if (filters.date_to) params.append('date_to', filters.date_to.toISOString())

    const response = await api.get(`/api/audit/logs?${params.toString()}`)

    const errMsg = typeof response.error === 'string'
      ? response.error
      : response.error?.message || 'Failed to fetch audit logs'

    if (!response.success) {
      throw new Error(errMsg)
    }

    return { success: true, data: response.data, meta: response.meta }
  } catch (error) {
    console.error('Error fetching audit logs:', error)
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to fetch audit logs',
    }
  }
}

/**
 * Get audit log by ID
 * Requirements: 12.10
 */
export async function getAuditLogById(
  logId: string
): Promise<{ success: boolean; data?: AuditLog; error?: string }> {
  try {
    const { userId } = await auth()
    if (!userId) {
      return { success: false, error: 'Unauthorized' }
    }

    const response = await api.get(`/api/audit/logs/${logId}`)

    const errMsg = typeof response.error === 'string'
      ? response.error
      : response.error?.message || 'Failed to fetch audit log'

    if (!response.success) {
      throw new Error(errMsg)
    }

    return { success: true, data: response.data }
  } catch (error) {
    console.error('Error fetching audit log:', error)
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to fetch audit log',
    }
  }
}

/**
 * Get audit statistics
 * Requirements: 12.11, 12.12
 */
export async function getAuditStats(
  filters: AuditFilters = {}
): Promise<{ success: boolean; data?: any; error?: string }> {
  try {
    const { userId } = await auth()
    if (!userId) {
      return { success: false, error: 'Unauthorized' }
    }

    const response = await api.post('/api/audit/stats', {
      filters,
    })

    const errMsg = typeof response.error === 'string'
      ? response.error
      : response.error?.message || 'Failed to fetch audit statistics'

    if (!response.success) {
      throw new Error(errMsg)
    }

    return { success: true, data: response.data }
  } catch (error) {
    console.error('Error fetching audit statistics:', error)
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to fetch audit statistics',
    }
  }
}

/**
 * Export audit logs to CSV
 */
export async function exportAuditLogs(
  filters: AuditFilters = {}
): Promise<{ success: boolean; data?: string; error?: string }> {
  try {
    const { success, data: logs } = await getAuditLogs(filters)

    if (!success || !logs) {
      throw new Error('Failed to fetch audit logs for export')
    }

    // Convert to CSV format
    const headers = ['ID', 'User ID', 'Action', 'Entity Type', 'Entity ID', 'Old Value', 'New Value', 'IP Address', 'User Agent', 'Created At']
    const csvRows = logs.map(log => [
      log.id,
      log.user_id,
      log.action,
      log.entity_type,
      log.entity_id,
      JSON.stringify(log.old_value || ''),
      JSON.stringify(log.new_value || ''),
      log.ip_address || '',
      log.user_agent || '',
      log.created_at
    ])

    const csvContent = [
      headers.join(','),
      ...csvRows.map(row => row.map(cell => `"${cell}"`).join(','))
    ].join('\n')

    return { success: true, data: csvContent }
  } catch (error) {
    console.error('Error exporting audit logs:', error)
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to export audit logs',
    }
  }
}
