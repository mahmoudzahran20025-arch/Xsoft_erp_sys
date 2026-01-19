'use server'

import { db } from '@/lib/db'
import { auditLogs, users } from '@/db/schema'
import { eq, and, desc, gte, lte, like, or } from 'drizzle-orm'
import { auth } from '@clerk/nextjs/server'

/**
 * Create audit log entry
 * Requirements: 12.1, 12.2, 12.3, 12.4, 12.5, 12.6
 * 
 * This function creates an immutable audit log entry for tracking system changes.
 * All CUD (Create, Update, Delete) operations should call this function.
 * 
 * @param userId - ID of the user performing the action
 * @param action - Type of action: create, update, delete, approve, post
 * @param entityType - Type of entity being modified (e.g., 'product', 'document', 'sale')
 * @param entityId - ID of the entity being modified
 * @param changes - Object containing old_value and new_value
 * @param ipAddress - IP address of the user (optional, defaults to '0.0.0.0')
 */
export async function createAuditLog(
  userId: string,
  action: 'create' | 'update' | 'delete' | 'approve' | 'post',
  entityType: string,
  entityId: string,
  changes: { old_value?: any; new_value: any },
  ipAddress: string = '0.0.0.0'
) {
  try {
    // Requirement 12.1: Record audit logs with required fields
    // Requirement 12.2: Create audit log on CUD operations
    // Requirement 12.3: Record timestamp automatically
    // Requirement 12.4: Store changes as JSON
    // Requirement 12.5: Record IP address
    // Requirement 12.6: Support action types
    await db.insert(auditLogs).values({
      user_id: userId,
      action,
      entity_type: entityType,
      entity_id: entityId,
      changes: JSON.stringify(changes),
      ip_address: ipAddress,
    })
  } catch (error) {
    console.error('Failed to create audit log:', error)
    // Don't throw error to prevent audit logging from breaking main operations
  }
}

/**
 * Get audit logs with filtering and pagination
 * Requirements: 12.8, 12.9
 * 
 * @param filters - Optional filters for entity type, user, date range
 * @param limit - Maximum number of records to return
 * @param offset - Number of records to skip
 */
export async function getAuditLogs(filters?: {
  entityType?: string
  userId?: string
  dateFrom?: Date
  dateTo?: Date
  searchTerm?: string
  action?: string
}, limit: number = 50, offset: number = 0) {
  try {
    const { userId: clerkUserId } = await auth()
    if (!clerkUserId) {
      throw new Error('Unauthorized')
    }

    // Build where conditions
    const conditions = []
    
    if (filters?.entityType) {
      conditions.push(eq(auditLogs.entity_type, filters.entityType))
    }
    
    if (filters?.userId) {
      conditions.push(eq(auditLogs.user_id, filters.userId))
    }
    
    if (filters?.action) {
      conditions.push(eq(auditLogs.action, filters.action as any))
    }
    
    if (filters?.dateFrom) {
      conditions.push(gte(auditLogs.created_at, filters.dateFrom))
    }
    
    if (filters?.dateTo) {
      conditions.push(lte(auditLogs.created_at, filters.dateTo))
    }
    
    if (filters?.searchTerm) {
      conditions.push(
        or(
          like(auditLogs.entity_type, `%${filters.searchTerm}%`),
          like(auditLogs.entity_id, `%${filters.searchTerm}%`)
        )
      )
    }

    // Requirement 12.9: Display audit logs in chronological order (newest first)
    const logs = await db
      .select({
        id: auditLogs.id,
        user_id: auditLogs.user_id,
        user_name: users.full_name,
        action: auditLogs.action,
        entity_type: auditLogs.entity_type,
        entity_id: auditLogs.entity_id,
        changes: auditLogs.changes,
        ip_address: auditLogs.ip_address,
        created_at: auditLogs.created_at,
      })
      .from(auditLogs)
      .leftJoin(users, eq(auditLogs.user_id, users.id))
      .where(conditions.length > 0 ? and(...conditions) : undefined)
      .orderBy(desc(auditLogs.created_at))
      .limit(limit)
      .offset(offset)

    // Get total count for pagination
    const countResult = await db
      .select({ count: auditLogs.id })
      .from(auditLogs)
      .where(conditions.length > 0 ? and(...conditions) : undefined)

    return {
      logs: logs.map(log => ({
        ...log,
        changes: JSON.parse(log.changes),
      })),
      total: countResult.length,
    }
  } catch (error) {
    console.error('Failed to fetch audit logs:', error)
    throw error
  }
}

/**
 * Get audit logs for a specific entity
 * Requirements: 12.8
 * 
 * @param entityType - Type of entity
 * @param entityId - ID of the entity
 */
export async function getEntityAuditLogs(
  entityType: string,
  entityId: string
) {
  try {
    const { userId: clerkUserId } = await auth()
    if (!clerkUserId) {
      throw new Error('Unauthorized')
    }

    // Requirement 12.9: Display in chronological order
    const logs = await db
      .select({
        id: auditLogs.id,
        user_id: auditLogs.user_id,
        user_name: users.full_name,
        action: auditLogs.action,
        entity_type: auditLogs.entity_type,
        entity_id: auditLogs.entity_id,
        changes: auditLogs.changes,
        ip_address: auditLogs.ip_address,
        created_at: auditLogs.created_at,
      })
      .from(auditLogs)
      .leftJoin(users, eq(auditLogs.user_id, users.id))
      .where(
        and(
          eq(auditLogs.entity_type, entityType),
          eq(auditLogs.entity_id, entityId)
        )
      )
      .orderBy(desc(auditLogs.created_at))

    return logs.map(log => ({
      ...log,
      changes: JSON.parse(log.changes),
    }))
  } catch (error) {
    console.error('Failed to fetch entity audit logs:', error)
    throw error
  }
}

/**
 * Get audit log statistics
 * Requirements: 12.8
 */
export async function getAuditLogStats() {
  try {
    const { userId: clerkUserId } = await auth()
    if (!clerkUserId) {
      throw new Error('Unauthorized')
    }

    // Get total count
    const totalResult = await db
      .select({ count: auditLogs.id })
      .from(auditLogs)

    // Get count by action type
    const actionCounts = await db
      .select({
        action: auditLogs.action,
        count: auditLogs.id,
      })
      .from(auditLogs)
      .groupBy(auditLogs.action)

    // Get count by entity type
    const entityCounts = await db
      .select({
        entity_type: auditLogs.entity_type,
        count: auditLogs.id,
      })
      .from(auditLogs)
      .groupBy(auditLogs.entity_type)

    // Get recent activity (last 24 hours)
    const yesterday = new Date()
    yesterday.setDate(yesterday.getDate() - 1)
    
    const recentResult = await db
      .select({ count: auditLogs.id })
      .from(auditLogs)
      .where(gte(auditLogs.created_at, yesterday))

    return {
      total: totalResult.length,
      byAction: actionCounts,
      byEntityType: entityCounts,
      last24Hours: recentResult.length,
    }
  } catch (error) {
    console.error('Failed to fetch audit log stats:', error)
    throw error
  }
}

/**
 * Export audit logs to CSV
 * Requirements: 25.10
 * 
 * @param filters - Optional filters
 */
export async function exportAuditLogs(filters?: {
  entityType?: string
  userId?: string
  dateFrom?: Date
  dateTo?: Date
  searchTerm?: string
  action?: string
}) {
  try {
    const { userId: clerkUserId } = await auth()
    if (!clerkUserId) {
      throw new Error('Unauthorized')
    }

    // Get all logs matching filters (no pagination for export)
    const result = await getAuditLogs(filters, 10000, 0)
    
    // Convert to CSV format
    const headers = ['Date', 'User', 'Action', 'Entity Type', 'Entity ID', 'Changes', 'IP Address']
    const rows = result.logs.map(log => [
      log.created_at?.toISOString() || '',
      log.user_name || '',
      log.action,
      log.entity_type,
      log.entity_id,
      JSON.stringify(log.changes),
      log.ip_address,
    ])

    const csv = [
      headers.join(','),
      ...rows.map(row => row.map(cell => `"${cell}"`).join(',')),
    ].join('\n')

    return csv
  } catch (error) {
    console.error('Failed to export audit logs:', error)
    throw error
  }
}
