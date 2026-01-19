/**
 * Category Routes
 * 
 * HTTP endpoints for category operations
 * Supports hierarchical category structures
 */

import { Router } from '../router';
import { Env } from '../types/env';
import { successResponse, createdResponse, noContentResponse, ErrorResponses } from '../utils/response';
import { AuthenticatedRequest, requirePermission, auditLog, preventApprovedModification } from '../middleware';
import * as categoryService from '../services/categories';

/**
 * Validate category data
 */
function validateCategoryData(data: any): { valid: boolean; errors?: Record<string, string> } {
  const errors: Record<string, string> = {};
  
  // Validate name
  if (!data.name || typeof data.name !== 'string' || data.name.trim().length === 0) {
    errors.name = 'Category name is required';
  } else if (data.name.length < 2 || data.name.length > 100) {
    errors.name = 'Category name must be between 2 and 100 characters';
  }
  
  // Validate parent_id (if provided)
  if (data.parent_id !== undefined && data.parent_id !== null) {
    if (typeof data.parent_id !== 'string' || data.parent_id.trim().length === 0) {
      errors.parent_id = 'Parent ID must be a valid string';
    }
  }
  
  // Validate active (if provided)
  if (data.active !== undefined && typeof data.active !== 'boolean') {
    errors.active = 'Active must be a boolean';
  }
  
  if (Object.keys(errors).length > 0) {
    return { valid: false, errors };
  }
  
  return { valid: true };
}

/**
 * Sanitize category data
 */
function sanitizeCategoryData(data: any): any {
  const sanitized: any = {
    name: data.name?.toString().trim(),
  };
  
  if (data.parent_id !== undefined) {
    sanitized.parent_id = data.parent_id === null ? null : data.parent_id?.toString().trim();
  }
  
  if (data.active !== undefined) {
    sanitized.active = Boolean(data.active);
  }
  
  return sanitized;
}

/**
 * Register category routes
 */
export function registerCategoryRoutes(router: Router): void {
  router.get('/api/categories', requirePermission('categories:read')(async (request: AuthenticatedRequest, env: Env) => {
    try {
      const url = new URL(request.url);
      const hierarchical = url.searchParams.get('hierarchical') === 'true';
      const categories = hierarchical ? await categoryService.listHierarchical(env) : await categoryService.list(env);
      return successResponse(categories);
    } catch (error) {
      console.error('Error listing categories:', error);
      return ErrorResponses.databaseError('Failed to list categories');
    }
  }));

  router.get('/api/categories/:id', requirePermission('categories:read')(async (request: AuthenticatedRequest, env: Env, params?: Record<string, string>) => {
    try {
      const url = new URL(request.url);
      const includeChildren = url.searchParams.get('include_children') === 'true';
      const category = includeChildren ? await categoryService.getWithChildren(env, params!.id) : await categoryService.get(env, params!.id);
      if (!category) {
        return ErrorResponses.notFound('Category');
      }
      return successResponse(category);
    } catch (error) {
      console.error('Error getting category:', error);
      return ErrorResponses.databaseError('Failed to get category');
    }
  }));

  router.post(
    '/api/categories',
    requirePermission('categories:write')(
      auditLog('category', 'create')(async (request: AuthenticatedRequest, env: Env) => {
        try {
          const body: any = await request.json();
          const validation = validateCategoryData(body);
          if (!validation.valid) {
            return ErrorResponses.badRequest('Invalid category data', validation.errors);
          }
          const sanitizedData = sanitizeCategoryData(body);
          const category = await categoryService.create(env, sanitizedData);
          return createdResponse(category);
        } catch (error) {
          console.error('Error creating category:', error);
          if (error instanceof Error) {
            if (error.message === 'Parent category not found' || error.message === 'Category name already exists at this level') {
              return ErrorResponses.badRequest(error.message);
            }
          }
          return ErrorResponses.databaseError('Failed to create category');
        }
      })
    )
  );

  router.put(
    '/api/categories/:id',
    preventApprovedModification('category')(
      requirePermission('categories:write')(
        auditLog('category', 'update')(async (request: AuthenticatedRequest, env: Env, params?: Record<string, string>) => {
          try {
            const body: any = await request.json();
            const updateData: any = sanitizeCategoryData(body);
            const category = await categoryService.update(env, params!.id, updateData);
            return successResponse(category);
          } catch (error) {
            console.error('Error updating category:', error);
            if (error instanceof Error) {
              if (error.message.includes('not found') || error.message.includes('circular reference') || error.message.includes('already exists')) {
                return ErrorResponses.badRequest(error.message);
              }
            }
            return ErrorResponses.databaseError('Failed to update category');
          }
        })
      )
    )
  );

  router.delete(
    '/api/categories/:id',
    preventApprovedModification('category')(
      requirePermission('categories:write')(
        auditLog('category', 'delete')(async (_request: AuthenticatedRequest, env: Env, params?: Record<string, string>) => {
          try {
            await categoryService.deleteCategory(env, params!.id);
            return noContentResponse();
          } catch (error) {
            console.error('Error deleting category:', error);
            if (error instanceof Error) {
              if (error.message.includes('not found') || error.message.includes('with children') || error.message.includes('with products')) {
                return ErrorResponses.badRequest(error.message);
              }
            }
            return ErrorResponses.databaseError('Failed to delete category');
          }
        })
      )
    )
  );
}
