/**
 * Audit Middleware Tests
 * 
 * Verifies that the auditLog middleware correctly logs CUD operations.
 * Requirements: 20.1, 20.2, 20.3, 20.5
 */

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { auditLog } from './audit';
import { AuthenticatedRequest } from './auth';
import * as auditService from '../services/audit';
import { Env } from '../types/env';

// Mock the audit service
vi.mock('../services/audit', () => ({
  createLog: vi.fn(),
}));

describe('auditLog Middleware', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('should log a create action', async () => {
    const mockHandler = vi.fn(async () => new Response(JSON.stringify({ data: { id: 'new-entity-id' } }), { status: 201 }));
    const request = new Request('http://test.com', {
      headers: { 'CF-Connecting-IP': '127.0.0.1' },
    }) as AuthenticatedRequest;
    request.userId = 'user-123';

    const middleware = auditLog('testEntity', 'create')(mockHandler);
    await middleware(request, {} as Env);

    expect(auditService.createLog).toHaveBeenCalledWith(
      {},
      expect.objectContaining({
        user_id: 'user-123',
        action: 'create',
        entity_type: 'testEntity',
        entity_id: 'new-entity-id',
        ip_address: '127.0.0.1',
      })
    );
  });
});
