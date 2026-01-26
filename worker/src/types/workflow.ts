/**
 * Workflow & Approval System Types
 * 
 * Defines types, enums, and interfaces for the status-based workflow system.
 * Requirements: 15.1, 15.2, 15.3
 */

/**
 * Represents the possible statuses a workflow entity can have.
 */
export enum WorkflowStatus {
  DRAFT = 'draft',
  SUBMITTED = 'submitted',
  APPROVED = 'approved',
  REJECTED = 'rejected',
  POSTED = 'posted',
}

/**
 * Defines the valid transitions between statuses.
 */
export const validTransitions: Record<WorkflowStatus, WorkflowStatus[]> = {
  [WorkflowStatus.DRAFT]: [WorkflowStatus.SUBMITTED],
  [WorkflowStatus.SUBMITTED]: [WorkflowStatus.APPROVED, WorkflowStatus.REJECTED],
  [WorkflowStatus.APPROVED]: [WorkflowStatus.POSTED, WorkflowStatus.REJECTED], // Can be posted or rejected if found late
  [WorkflowStatus.POSTED]: [], // Terminal state
  [WorkflowStatus.REJECTED]: [WorkflowStatus.DRAFT], // Can be reset to draft
};

/**
 * Interface for entities that are part of the workflow system.
 */
export interface WorkflowEntity {
  id: string;
  status: WorkflowStatus;
  approved_by?: string | null;
  approved_at?: Date | null;
}
