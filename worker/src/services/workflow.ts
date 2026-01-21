/**
 * Workflow Service
 * 
 * Handles the core logic for status transitions in the approval system.
 * Requirements: 15.1, 15.3, 15.4
 */

import { Env } from '../types/env';
import { getDatabase, schema } from '../db';
import { eq } from 'drizzle-orm';
import { WorkflowStatus, validTransitions, WorkflowEntity } from '../types/workflow';
import { type UserRole, hasPermission } from '../auth-constants';
import * as auditService from './audit';

/**
 * Transition the status of a workflow entity.
 */
export async function transitionStatus(
  _env: Env,
  entityType: string,
  entityId: string,
  newStatus: WorkflowStatus,
  user: { id: string; role: UserRole; ip_address: string }
): Promise<WorkflowEntity> {
  const db = getDatabase();

  // This is a simplified example. A real implementation would need a way
  // to dynamically select the correct table based on entityType.
  const table = schema.documents; // Assuming 'documents' for now

  // @ts-ignore
  const [entity] = await db.select().from(table).where(eq(table.id, entityId));

  if (!entity) {
    throw new Error(`${entityType} not found`);
  }

  const currentStatus = entity.status as WorkflowStatus;

  // Requirement 15.1: Validate status transitions
  if (!validTransitions[currentStatus]?.includes(newStatus)) {
    throw new Error(`Invalid status transition from ${currentStatus} to ${newStatus}`);
  }

  // Requirement 15.2: Validate user has approval permission (simplified)
  if (newStatus === WorkflowStatus.APPROVED && !hasPermission(user.role, 'shifts:approve')) {
    throw new Error('User does not have permission to approve');
  }

  // Update entity status and metadata
  const updateData: Partial<WorkflowEntity> = { status: newStatus };
  if (newStatus === WorkflowStatus.APPROVED) {
    updateData.approved_by = user.id;
    updateData.approved_at = new Date();
  }

  // @ts-ignore
  const [updatedEntity] = await db.update(table).set(updateData).where(eq(table.id, entityId)).returning();

  // Requirement 15.5: Log all status transitions
  await auditService.createLog(_env, {
    user_id: user.id,
    action: 'update',
    entity_type: entityType,
    entity_id: entityId,
    changes: { status: { from: currentStatus, to: newStatus } },
    ip_address: user.ip_address,
  });

  return updatedEntity as WorkflowEntity;
}
