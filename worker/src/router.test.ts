/**
 * Router Tests
 * 
 * Tests for the router implementation
 */

import { describe, it, expect } from 'vitest';
import { Router } from './router';
import { Env } from './types/env';

describe('Router', () => {
  const mockEnv: Env = {
    DB: {} as D1Database,
    CLERK_SECRET_KEY: 'test-key',
    ALLOWED_ORIGINS: 'http://localhost:3000'
  };

  it('should match simple GET route', async () => {
    const router = new Router();
    
    router.get('/test', async () => {
      return new Response(JSON.stringify({ success: true }), {
        headers: { 'Content-Type': 'application/json' }
      });
    });

    const request = new Request('http://localhost/test', { method: 'GET' });
    const response = await router.handle(request, mockEnv);
    
    expect(response.status).toBe(200);
    const data = (await response.json()) as any;
    expect(data.success).toBe(true);
  });

  it('should extract path parameters', async () => {
    const router = new Router();
    
    router.get('/users/:id', async (_request, _env, params) => {
      return new Response(JSON.stringify({ userId: params.id }), {
        headers: { 'Content-Type': 'application/json' }
      });
    });

    const request = new Request('http://localhost/users/123', { method: 'GET' });
    const response = await router.handle(request, mockEnv);
    
    expect(response.status).toBe(200);
    const data = (await response.json()) as any;
    expect(data.userId).toBe('123');
  });

  it('should extract multiple path parameters', async () => {
    const router = new Router();
    
    router.get('/branches/:branchId/products/:productId', async (_request, _env, params) => {
      return new Response(JSON.stringify({ 
        branchId: params.branchId,
        productId: params.productId 
      }), {
        headers: { 'Content-Type': 'application/json' }
      });
    });

    const request = new Request('http://localhost/branches/b1/products/p2', { method: 'GET' });
    const response = await router.handle(request, mockEnv);
    
    expect(response.status).toBe(200);
    const data = (await response.json()) as any;
    expect(data.branchId).toBe('b1');
    expect(data.productId).toBe('p2');
  });

  it('should support different HTTP methods', async () => {
    const router = new Router();
    
    router.post('/items', async () => {
      return new Response(JSON.stringify({ method: 'POST' }), {
        headers: { 'Content-Type': 'application/json' }
      });
    });

    router.put('/items/:id', async (_request, _env, params) => {
      return new Response(JSON.stringify({ method: 'PUT', id: params.id }), {
        headers: { 'Content-Type': 'application/json' }
      });
    });

    router.delete('/items/:id', async (_request, _env, params) => {
      return new Response(JSON.stringify({ method: 'DELETE', id: params.id }), {
        headers: { 'Content-Type': 'application/json' }
      });
    });

    // Test POST
    const postRequest = new Request('http://localhost/items', { method: 'POST' });
    const postResponse = await router.handle(postRequest, mockEnv);
    const postData = (await postResponse.json()) as any;
    expect(postData.method).toBe('POST');

    // Test PUT
    const putRequest = new Request('http://localhost/items/123', { method: 'PUT' });
    const putResponse = await router.handle(putRequest, mockEnv);
    const putData = (await putResponse.json()) as any;
    expect(putData.method).toBe('PUT');
    expect(putData.id).toBe('123');

    // Test DELETE
    const deleteRequest = new Request('http://localhost/items/456', { method: 'DELETE' });
    const deleteResponse = await router.handle(deleteRequest, mockEnv);
    const deleteData = (await deleteResponse.json()) as any;
    expect(deleteData.method).toBe('DELETE');
    expect(deleteData.id).toBe('456');
  });

  it('should return 404 for unmatched routes', async () => {
    const router = new Router();
    
    router.get('/test', async () => {
      return new Response(JSON.stringify({ success: true }));
    });

    const request = new Request('http://localhost/nonexistent', { method: 'GET' });
    const response = await router.handle(request, mockEnv);
    
    expect(response.status).toBe(404);
    const data = (await response.json()) as any;
    expect(data.success).toBe(false);
    expect(data.error.code).toBe('NOT_FOUND');
  });

  it('should return 404 for wrong HTTP method', async () => {
    const router = new Router();
    
    router.get('/test', async () => {
      return new Response(JSON.stringify({ success: true }));
    });

    const request = new Request('http://localhost/test', { method: 'POST' });
    const response = await router.handle(request, mockEnv);
    
    expect(response.status).toBe(404);
  });
});
