/**
 * Audit Service
 * 
 * Handles business logic for creating and retrieving audit logs
 * Requirements: 20.1, 20.2
 */

import { Env } from '../types/env';
import { getDatabase, schema } from '../db';
import { desc, eq, and } from 'drizzle-orm';

export interface AuditLogInput {
  user_id: string;
  action: 'create' | 'update' | 'delete' | 'approve' | 'post';
  entity_type: string;
  entity_id: string;
  changes: Record<string, any>;
  ip_address: string;
}

/**
 * Create a new audit log entry
 * Requirement 20.1: Log all create/update/delete operations
 * Requirement 20.2: Record user, timestamp, and action
 */
export async function createLog(env: Env, input: AuditLogInput): Promise<void> {
  const db = getDatabase(env);
  
  await db.insert(schema.auditLogs).values({
    user_id: input.user_id,
    action: input.action,
    entity_type: input.entity_type,
    entity_id: input.entity_id,
    changes: JSON.stringify(input.changes),
    ip_address: input.ip_address,
  });
}

/**
 * List audit log entries with filtering and pagination
 * Requirement 20.3: Expose audit data to authorized roles
 */
export async function list(env: Env, options: {
  page: number;
  limit: number;
  user_id?: string;
  entity_type?: string;
  entity_id?: string;
}) {
  const db = getDatabase(env);
  const offset = (options.page - 1) * options.limit;

  const conditions = [];
  if (options.user_id) {
    conditions.push(eq(schema.auditLogs.user_id, options.user_id));
  }
  if (options.entity_type) {
    conditions.push(eq(schema.auditLogs.entity_type, options.entity_type));
  }
  if (options.entity_id) {
    conditions.push(eq(schema.auditLogs.entity_id, options.entity_id));
  }

  const query = db.select().from(schema.auditLogs).where(and(...conditions)).orderBy(desc(schema.auditLogs.created_at)).limit(options.limit).offset(offset);

  const data = await query;
  // For simplicity, we are not returning total count for pagination in this implementation
  return { data, meta: { page: options.page, limit: options.limit } };
}
