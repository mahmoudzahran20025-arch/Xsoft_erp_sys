import { describe, it, expect, vi, beforeEach } from 'vitest';
import { requirePermission } from './auth';
import { Env } from '../types/env';

describe('requirePermission Middleware', () => {
  const mockHandler = vi.fn(async () => new Response('Success', { status: 200 }));
  const mockEnv = { CLERK_SECRET_KEY: 'test-secret' } as Env;

  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('should allow access if user has the required permission', async () => {
    const req = new Request('http://test.com', {
      headers: { Authorization: 'Bearer test-token' },
    });

    global.fetch = vi.fn(() =>
      Promise.resolve(
        new Response(JSON.stringify({ sub: 'user-admin', public_metadata: { role: 'admin' } }), { status: 200 })
      )
    );

    const middleware = requirePermission('branches:read')(mockHandler);
    const response = await middleware(req, mockEnv);

    expect(response.status).toBe(200);
    expect(mockHandler).toHaveBeenCalled();
  });

  it('should deny access if user does not have the required permission', async () => {
    const req = new Request('http://test.com', {
      headers: { Authorization: 'Bearer test-token' },
    });

    global.fetch = vi.fn(() =>
      Promise.resolve(
        new Response(JSON.stringify({ sub: 'user-viewer', public_metadata: { role: 'viewer' } }), { status: 200 })
      )
    );

    const middleware = requirePermission('branches:write')(mockHandler);
    const response = await middleware(req, mockEnv);

    expect(response.status).toBe(403);
    const responseBody = (await response.json()) as { success: boolean; error?: { code: string; message: string } };
    expect(responseBody.success).toBe(false);
    expect(responseBody.error?.code).toBe('FORBIDDEN');
    expect(mockHandler).not.toHaveBeenCalled();
  });
});
