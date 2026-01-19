/**
 * Branch Routes
 * 
 * HTTP endpoints for branch operations
 */

import { Router } from '../router';
import { Env } from '../types/env';
import { successResponse, createdResponse, noContentResponse, ErrorResponses } from '../utils/response';
import { AuthenticatedRequest, requirePermission, auditLog, preventApprovedModification } from '../middleware';
import * as branchService from '../services/branches';

/**
 * Validate branch data
 */
function validateBranchData(data: any): { valid: boolean; errors?: Record<string, string> } {
  const errors: Record<string, string> = {};
  
  // Validate code
  if (!data.code || typeof data.code !== 'string' || data.code.trim().length === 0) {
    errors.code = 'Branch code is required';
  } else if (data.code.length < 2 || data.code.length > 10) {
    errors.code = 'Branch code must be between 2 and 10 characters';
  } else if (!/^[A-Z0-9-]+$/i.test(data.code)) {
    errors.code = 'Branch code must contain only letters, numbers, and hyphens';
  }
  
  // Validate name
  if (!data.name || typeof data.name !== 'string' || data.name.trim().length === 0) {
    errors.name = 'Branch name is required';
  }
  
  // Validate status (if provided)
  if (data.status && !['active', 'inactive'].includes(data.status)) {
    errors.status = 'Status must be either active or inactive';
  }
  
  if (Object.keys(errors).length > 0) {
    return { valid: false, errors };
  }
  
  return { valid: true };
}

/**
 * Sanitize branch data
 */
function sanitizeBranchData(data: any): any {
  return {
    code: data.code?.toString().toUpperCase().trim(),
    name: data.name?.toString().trim(),
    status: data.status || 'active',
  };
}

/**
 * Register branch routes
 */
export function registerBranchRoutes(router: Router): void {
  router.get('/api/branches', requirePermission('branches:read')(async (_request: AuthenticatedRequest, env: Env) => {
    try {
      const branches = await branchService.list(env);
      return successResponse(branches);
    } catch (error) {
      console.error('Error listing branches:', error);
      return ErrorResponses.databaseError('Failed to list branches');
    }
  }));

  router.get('/api/branches/:id', requirePermission('branches:read')(async (_request: AuthenticatedRequest, env: Env, params?: Record<string, string>) => {
    try {
      const branch = await branchService.get(env, params!.id);
      if (!branch) {
        return ErrorResponses.notFound('Branch');
      }
      return successResponse(branch);
    } catch (error) {
      console.error('Error getting branch:', error);
      return ErrorResponses.databaseError('Failed to get branch');
    }
  }));

  router.post(
    '/api/branches',
    requirePermission('branches:write')(
      auditLog('branch', 'create')(async (request: AuthenticatedRequest, env: Env) => {
        try {
          const body: any = await request.json();
          const validation = validateBranchData(body);
          if (!validation.valid) {
            return ErrorResponses.badRequest('Invalid branch data', validation.errors);
          }
          const sanitizedData = sanitizeBranchData(body);
          const branch = await branchService.create(env, sanitizedData);
          return createdResponse(branch);
        } catch (error) {
          console.error('Error creating branch:', error);
          if (error instanceof Error && error.message === 'Branch code already exists') {
            return ErrorResponses.badRequest(error.message);
          }
          return ErrorResponses.databaseError('Failed to create branch');
        }
      })
    )
  );

  router.put(
    '/api/branches/:id',
    preventApprovedModification('branch')(
      requirePermission('branches:write')(
        auditLog('branch', 'update')(async (request: AuthenticatedRequest, env: Env, params?: Record<string, string>) => {
          try {
            const body: any = await request.json();
            const updateData: any = sanitizeBranchData(body);
            const branch = await branchService.update(env, params!.id, updateData);
            return successResponse(branch);
          } catch (error) {
            console.error('Error updating branch:', error);
            if (error instanceof Error) {
              if (error.message === 'Branch not found') return ErrorResponses.notFound('Branch');
              if (error.message === 'Branch code already exists') return ErrorResponses.badRequest(error.message);
            }
            return ErrorResponses.databaseError('Failed to update branch');
          }
        })
      )
    )
  );

  router.delete(
    '/api/branches/:id',
    preventApprovedModification('branch')(
      requirePermission('branches:write')(
        auditLog('branch', 'delete')(async (_request: AuthenticatedRequest, env: Env, params?: Record<string, string>) => {
          try {
            await branchService.deleteBranch(env, params!.id);
            return noContentResponse();
          } catch (error) {
            console.error('Error deleting branch:', error);
            if (error instanceof Error && error.message === 'Branch not found') {
              return ErrorResponses.notFound('Branch');
            }
            return ErrorResponses.databaseError('Failed to delete branch');
          }
        })
      )
    )
  );
}
