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
  if (newStatus === WorkflowStatus.POSTED && (entity as any).posted_at === null) {
    (updateData as any).posted_at = new Date().toISOString();
  }

  // @ts-ignore
  const [updatedEntity] = await db.update(table).set(updateData).where(eq(table.id, entityId)).returning();

  // Requirement: Trigger Inventory Movements on POSTED
  if (newStatus === WorkflowStatus.POSTED && entityType === 'document') {
    const { getDocumentsRepository } = await import('../repositories/documents.repository');
    const { InventoryManager } = await import('./inventory-manager');

    const repo = getDocumentsRepository();
    const docWithItems = await repo.getById(entityId);

    if (docWithItems) {
      if (docWithItems.document_type === 'transfer' && docWithItems.destination_branch_id) {
        await InventoryManager.processTransfer({
          items: docWithItems.items.map(i => ({ productId: i.product_id, quantity: i.quantity })),
          fromBranchId: docWithItems.branch_id,
          toBranchId: docWithItems.destination_branch_id,
          createdBy: user.id,
          documentId: docWithItems.id
        });
      } else {
        // Standard batch (Waste, Return, etc.)
        const movementType = docWithItems.document_type === 'waste' ? 'waste' :
          docWithItems.document_type === 'return' ? 'return' : 'adjustment';

        await InventoryManager.processBatch(
          docWithItems.items.map(i => ({
            product_id: i.product_id,
            branch_id: docWithItems.branch_id,
            movement_type: movementType,
            quantity: movementType === 'waste' || (movementType === 'return' && docWithItems.document_type === 'return') ? -Math.abs(i.quantity) : i.quantity,
            reference_type: 'document',
            reference_id: docWithItems.id,
            created_by: user.id
          })),
          { eventType: 'delivery', createdBy: user.id, metadata: { documentId: docWithItems.id } }
        );
      }
    }
  }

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
