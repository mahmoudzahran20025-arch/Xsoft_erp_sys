/**
 * Response Helpers Tests
 * 
 * Tests for response helper functions
 */

import { describe, it, expect } from 'vitest';
import { 
  successResponse, 
  errorResponse, 
  ErrorResponses,
  createdResponse,
  noContentResponse,
  successResponseWithStatus
} from './response';

describe('Response Helpers', () => {
  describe('successResponse', () => {
    it('should create a success response with data', async () => {
      const data = { id: '123', name: 'Test' };
      const response = successResponse(data);
      
      expect(response.status).toBe(200);
      expect(response.headers.get('Content-Type')).toBe('application/json');
      
      const json = (await response.json()) as any;
      expect(json.success).toBe(true);
      expect(json.data).toEqual(data);
    });

    it('should include meta information when provided', async () => {
      const data = [{ id: '1' }, { id: '2' }];
      const meta = { page: 1, limit: 10, total: 50 };
      const response = successResponse(data, meta);
      
      const json = (await response.json()) as any;
      expect(json.meta).toEqual(meta);
    });
  });

  describe('errorResponse', () => {
    it('should create an error response', async () => {
      const response = errorResponse('TEST_ERROR', 'Test error message', 400);
      
      expect(response.status).toBe(400);
      expect(response.headers.get('Content-Type')).toBe('application/json');
      
      const json = (await response.json()) as any;
      expect(json.success).toBe(false);
      expect(json.error.code).toBe('TEST_ERROR');
      expect(json.error.message).toBe('Test error message');
    });

    it('should include details when provided', async () => {
      const details = { field: 'email', issue: 'Invalid format' };
      const response = errorResponse('VALIDATION_ERROR', 'Validation failed', 400, details);
      
      const json = (await response.json()) as any;
      expect(json.error.details).toEqual(details);
    });

    it('should default to 500 status code', async () => {
      const response = errorResponse('ERROR', 'Error message');
      expect(response.status).toBe(500);
    });
  });

  describe('ErrorResponses', () => {
    it('should create not found response', async () => {
      const response = ErrorResponses.notFound('User');
      
      expect(response.status).toBe(404);
      const json = (await response.json()) as any;
      expect(json.error.code).toBe('NOT_FOUND');
      expect(json.error.message).toBe('User not found');
    });

    it('should create unauthorized response', async () => {
      const response = ErrorResponses.unauthorized();
      
      expect(response.status).toBe(401);
      const json = (await response.json()) as any;
      expect(json.error.code).toBe('AUTH_REQUIRED');
    });

    it('should create invalid auth response', async () => {
      const response = ErrorResponses.invalidAuth();
      
      expect(response.status).toBe(401);
      const json = (await response.json()) as any;
      expect(json.error.code).toBe('AUTH_INVALID');
    });

    it('should create forbidden response', async () => {
      const response = ErrorResponses.forbidden();
      
      expect(response.status).toBe(403);
      const json = (await response.json()) as any;
      expect(json.error.code).toBe('FORBIDDEN');
    });

    it('should create bad request response', async () => {
      const response = ErrorResponses.badRequest('Invalid input');
      
      expect(response.status).toBe(400);
      const json = (await response.json()) as any;
      expect(json.error.code).toBe('VALIDATION_ERROR');
      expect(json.error.message).toBe('Invalid input');
    });

    it('should create internal error response', async () => {
      const response = ErrorResponses.internalError();
      
      expect(response.status).toBe(500);
      const json = (await response.json()) as any;
      expect(json.error.code).toBe('INTERNAL_ERROR');
    });

    it('should create database error response', async () => {
      const response = ErrorResponses.databaseError();
      
      expect(response.status).toBe(500);
      const json = (await response.json()) as any;
      expect(json.error.code).toBe('DATABASE_ERROR');
    });
  });

  describe('Additional Response Helpers', () => {
    it('should create 201 Created response', async () => {
      const data = { id: '123', name: 'New Item' };
      const response = createdResponse(data);
      
      expect(response.status).toBe(201);
      const json = (await response.json()) as any;
      expect(json.success).toBe(true);
      expect(json.data).toEqual(data);
    });

    it('should create 204 No Content response', () => {
      const response = noContentResponse();
      
      expect(response.status).toBe(204);
      expect(response.body).toBeNull();
    });

    it('should create success response with custom status', async () => {
      const data = { message: 'Accepted' };
      const response = successResponseWithStatus(data, 202);
      
      expect(response.status).toBe(202);
      const json = (await response.json()) as any;
      expect(json.success).toBe(true);
      expect(json.data).toEqual(data);
    });
  });
});
