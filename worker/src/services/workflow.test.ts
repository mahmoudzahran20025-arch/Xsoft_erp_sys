/**
 * Workflow Service Tests
 * 
 * Verifies the business logic for status transitions in the approval system.
 * Requirements: 15.1, 15.2, 15.3, 15.4, 15.5
 */

import { describe, it, expect, vi, beforeEach } from 'vitest';
import * as workflowService from './workflow';
import * as auditService from './audit';
import { Env } from '../types/env';
import type { UserRole } from '../auth-constants';
import { WorkflowStatus } from '../types/workflow';

// Mock dependencies
vi.mock('./audit');

const mockDb = {
  select: vi.fn().mockReturnThis(),
  from: vi.fn().mockReturnThis(),
  where: vi.fn(),
  update: vi.fn().mockReturnThis(),
  set: vi.fn().mockReturnThis(),
  returning: vi.fn(),
};

vi.mock('../db', () => ({
  getDatabase: vi.fn(() => mockDb),
  schema: {
    documents: { id: 'id', status: 'status' },
  },
}));

describe('Workflow Service', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('should allow a valid status transition', async () => {
    mockDb.where.mockResolvedValueOnce([{ id: 'doc-1', status: 'draft' }]);
    mockDb.returning.mockResolvedValueOnce([{ id: 'doc-1', status: 'submitted' }]);

    mockDb.update.mockReturnValue({
      set: vi.fn().mockReturnValue({
        where: vi.fn().mockReturnValue({
          returning: mockDb.returning,
        }),
      }),
    });

    const user = { id: 'user-1', role: 'Manager' as UserRole, ip_address: '127.0.0.1' };
    const result = await workflowService.transitionStatus({} as Env, 'documents', 'doc-1', WorkflowStatus.SUBMITTED, user);

    expect(result.status).toBe('submitted');
    expect(auditService.createLog).toHaveBeenCalled();
  });

  it('should throw an error for an invalid status transition', async () => {
    mockDb.where.mockResolvedValueOnce([{ id: 'doc-1', status: 'draft' }]);
    const user = { id: 'user-1', role: 'Manager' as UserRole, ip_address: '127.0.0.1' };
    await expect(workflowService.transitionStatus({} as Env, 'documents', 'doc-1', WorkflowStatus.APPROVED, user)).rejects.toThrow('Invalid status transition from draft to approved');
  });

  it('should throw an error if user does not have permission to approve', async () => {
    mockDb.where.mockResolvedValueOnce([{ id: 'doc-1', status: 'submitted' }]);
    const user = { id: 'user-2', role: 'Staff' as UserRole, ip_address: '127.0.0.1' };
    await expect(workflowService.transitionStatus({} as Env, 'documents', 'doc-1', WorkflowStatus.APPROVED, user)).rejects.toThrow('User does not have permission to approve');
  });
});
