/**
 * Product Routes
 * 
 * HTTP endpoints for product operations
 */

import { Router } from '../router';
import { Env } from '../types/env';
import { successResponse, createdResponse, noContentResponse, ErrorResponses } from '../utils/response';
import { AuthenticatedRequest, requirePermission, auditLog, preventApprovedModification } from '../middleware';
import * as productService from '../services/products';

/**
 * Validate product data
 */
function validateProductData(data: any): { valid: boolean; errors?: Record<string, string> } {
  const errors: Record<string, string> = {};

  // Validate code
  if (!data.code || typeof data.code !== 'string' || data.code.trim().length === 0) {
    errors.code = 'Product code is required';
  } else if (data.code.length < 2 || data.code.length > 50) {
    errors.code = 'Product code must be between 2 and 50 characters';
  }

  // Validate name
  if (!data.name || typeof data.name !== 'string' || data.name.trim().length === 0) {
    errors.name = 'Product name is required';
  }

  // Validate unit
  if (!data.unit || typeof data.unit !== 'string' || data.unit.trim().length === 0) {
    errors.unit = 'Unit is required';
  }

  // Validate product_type (if provided)
  if (data.product_type && !['physical', 'service', 'composite'].includes(data.product_type)) {
    errors.product_type = 'Product type must be physical, service, or composite';
  }

  // Validate tracking_method (if provided)
  if (data.tracking_method && !['perpetual', 'periodic'].includes(data.tracking_method)) {
    errors.tracking_method = 'Tracking method must be perpetual or periodic';
  }

  // Validate numeric fields
  if (data.cost_price !== undefined && (typeof data.cost_price !== 'number' || data.cost_price < 0)) {
    errors.cost_price = 'Cost price must be a non-negative number';
  }

  if (data.selling_price !== undefined && (typeof data.selling_price !== 'number' || data.selling_price < 0)) {
    errors.selling_price = 'Selling price must be a non-negative number';
  }

  if (data.reorder_point !== undefined && (typeof data.reorder_point !== 'number' || data.reorder_point < 0)) {
    errors.reorder_point = 'Reorder point must be a non-negative number';
  }

  // Validate active/status
  if (data.active !== undefined && typeof data.active !== 'boolean') {
    errors.active = 'Active must be a boolean';
  }

  if (data.status !== undefined) {
    if (!['active', 'inactive'].includes(data.status)) {
      errors.status = 'Status must be active or inactive';
    }
  }

  if (Object.keys(errors).length > 0) {
    return { valid: false, errors };
  }

  return { valid: true };
}

/**
 * Sanitize product data
 */
function sanitizeProductData(data: any): any {
  const sanitized: any = {
    code: data.code?.toString().toUpperCase().trim(),
    name: data.name?.toString().trim(),
    unit: data.unit?.toString().trim(),
  };

  if (data.category_id !== undefined) {
    sanitized.category_id = data.category_id;
  }

  if (data.product_type !== undefined) {
    sanitized.product_type = data.product_type;
  }

  if (data.tracking_method !== undefined) {
    sanitized.tracking_method = data.tracking_method;
  }

  if (data.cost_price !== undefined) {
    sanitized.cost_price = Number(data.cost_price);
  }

  if (data.selling_price !== undefined) {
    sanitized.selling_price = Number(data.selling_price);
  }

  if (data.reorder_point !== undefined) {
    sanitized.reorder_point = Number(data.reorder_point);
  }

  if (data.active !== undefined) {
    sanitized.active = Boolean(data.active);
  } else if (data.status !== undefined) {
    // Transform status enum to active boolean
    sanitized.active = data.status === 'active';
  }

  return sanitized;
}

/**
 * Transform product for response (map active -> status)
 */
function transformProductResponse(product: any): any {
  return {
    ...product,
    status: product.active ? 'active' : 'inactive',
  };
}

/**
 * Register product routes
 */
export function registerProductRoutes(router: Router): void {
  router.get('/api/products', requirePermission('products.read')(async (request: AuthenticatedRequest, env: Env) => {
    try {
      const url = new URL(request.url);
      const page = parseInt(url.searchParams.get('page') || '1', 10);
      const limit = parseInt(url.searchParams.get('limit') || '50', 10);
      const categoryId = url.searchParams.get('category_id') || undefined;
      if (page < 1 || limit < 1 || limit > 100) {
        return ErrorResponses.badRequest('Invalid pagination parameters');
      }
      const result = await productService.list(env, { page, limit, categoryId });
      const transformedData = result.data.map(transformProductResponse);
      return successResponse(transformedData, result.meta);
    } catch (error) {
      console.error('Error listing products:', error);
      return ErrorResponses.databaseError('Failed to list products');
    }
  }));

  router.get('/api/products/:id', requirePermission('products.read')(async (_request: AuthenticatedRequest, env: Env, params?: Record<string, string>) => {
    try {
      const product = await productService.get(env, params!.id);
      if (!product) {
        return ErrorResponses.notFound('Product');
      }
      return successResponse(transformProductResponse(product));
    } catch (error) {
      console.error('Error getting product:', error);
      return ErrorResponses.databaseError('Failed to get product');
    }
  }));

  router.post(
    '/api/products',
    requirePermission('products.write')(
      auditLog('product', 'create')(async (request: AuthenticatedRequest, env: Env) => {
        try {
          const body: any = await request.json();
          const validation = validateProductData(body);
          if (!validation.valid) {
            return ErrorResponses.badRequest('Invalid product data', validation.errors);
          }
          const sanitizedData = sanitizeProductData(body);
          const product = await productService.create(env, sanitizedData);
          return createdResponse(product);
        } catch (error) {
          console.error('Error creating product:', error);
          if (error instanceof Error && error.message === 'Product code already exists') {
            return ErrorResponses.badRequest(error.message);
          }
          return ErrorResponses.databaseError('Failed to create product');
        }
      })
    )
  );

  router.put(
    '/api/products/:id',
    preventApprovedModification('product')(
      requirePermission('products.write')(
        auditLog('product', 'update')(async (request: AuthenticatedRequest, env: Env, params?: Record<string, string>) => {
          try {
            const body: any = await request.json();
            const updateData: any = sanitizeProductData(body);
            const product = await productService.update(env, params!.id, updateData);
            return successResponse(product);
          } catch (error) {
            console.error('Error updating product:', error);
            if (error instanceof Error) {
              if (error.message === 'Product not found') return ErrorResponses.notFound('Product');
              if (error.message === 'Product code already exists') return ErrorResponses.badRequest(error.message);
            }
            return ErrorResponses.databaseError('Failed to update product');
          }
        })
      )
    )
  );

  router.delete(
    '/api/products/:id',
    preventApprovedModification('product')(
      requirePermission('products.write')(
        auditLog('product', 'delete')(async (_request: AuthenticatedRequest, env: Env, params?: Record<string, string>) => {
          try {
            await productService.deleteProduct(env, params!.id);
            return noContentResponse();
          } catch (error) {
            console.error('Error deleting product:', error);
            if (error instanceof Error && error.message === 'Product not found') {
              return ErrorResponses.notFound('Product');
            }
            return ErrorResponses.databaseError('Failed to delete product');
          }
        })
      )
    )
  );

  // Stock update endpoint
  router.post(
    '/api/products/:id/stock',
    requirePermission('products.write')(
      auditLog('product', 'update')(async (request: AuthenticatedRequest, env: Env, params?: Record<string, string>) => {
        try {
          const body: any = await request.json();

          // Validate input
          if (typeof body.quantity !== 'number' || body.quantity <= 0) {
            return ErrorResponses.badRequest('Quantity must be a positive number');
          }
          if (!['add', 'subtract'].includes(body.type)) {
            return ErrorResponses.badRequest('Type must be "add" or "subtract"');
          }

          const product = await productService.updateStock(
            env,
            params!.id,
            body.quantity,
            body.type,
            body.reason
          );

          return successResponse(product);
        } catch (error) {
          console.error('Error updating product stock:', error);
          if (error instanceof Error && error.message === 'Product not found') {
            return ErrorResponses.notFound('Product');
          }
          return ErrorResponses.databaseError('Failed to update product stock');
        }
      })
    )
  );
}
