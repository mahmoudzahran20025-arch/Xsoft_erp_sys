/**
 * Reports Routes
 * 
 * API endpoints for reports and analytics
 */

import { Router } from '../router';
import { Env } from '../types/env';
import { successResponse, ErrorResponses } from '../utils/response';
import { AuthenticatedRequest, requirePermission } from '../middleware';
import * as reportsService from '../services/reports';

/**
 * Register reports routes
 */
export function registerReportsRoutes(router: Router): void {
  /**
   * GET /api/reports/sales - Get sales report
   */
  router.get('/api/reports/sales', requirePermission('reports:read')(async (request: AuthenticatedRequest, env: Env) => {
    try {
      const cache = (caches as any).default;
      const cacheKey = new Request(request.url, request);
      let response = await cache.match(cacheKey);

      if (response) {
        console.log('Cache hit for sales report');
        return response;
      }

      console.log('Cache miss for sales report');

      // Parse query parameters
      const url = new URL(request.url);
      const startDateStr = url.searchParams.get('start_date');
      const endDateStr = url.searchParams.get('end_date');
      const branchId = url.searchParams.get('branch_id') || undefined;
      
      // Build options
      const options: {
        start_date?: Date;
        end_date?: Date;
        branch_id?: string;
      } = {};
      
      if (startDateStr) {
        options.start_date = new Date(startDateStr);
        if (isNaN(options.start_date.getTime())) {
          return ErrorResponses.badRequest('Invalid start_date format');
        }
      }
      
      if (endDateStr) {
        options.end_date = new Date(endDateStr);
        if (isNaN(options.end_date.getTime())) {
          return ErrorResponses.badRequest('Invalid end_date format');
        }
      }
      
      if (branchId) {
        options.branch_id = branchId;
      }
      
      // Get report
      const report = await reportsService.getSalesReport(env, options);
      
      response = successResponse(report);
      response.headers.set('Cache-Control', 's-maxage=3600'); // Cache for 1 hour
      cache.put(cacheKey, response.clone());

      return response;
    } catch (error) {
      console.error('Error getting sales report:', error);
      return ErrorResponses.databaseError('Failed to get sales report');
    }
  }));

  /**
   * GET /api/reports/inventory - Get inventory report
   */
  router.get('/api/reports/inventory', requirePermission('reports:read')(async (request: AuthenticatedRequest, env: Env) => {
    try {
      const cache = (caches as any).default;
      const cacheKey = new Request(request.url, request);
      let response = await cache.match(cacheKey);

      if (response) {
        console.log('Cache hit for inventory report');
        return response;
      }

      console.log('Cache miss for inventory report');

      // Parse query parameters
      const url = new URL(request.url);
      const branchId = url.searchParams.get('branch_id') || undefined;
      
      // Build options
      const options: {
        branch_id?: string;
      } = {};
      
      if (branchId) {
        options.branch_id = branchId;
      }
      
      // Get report
      const report = await reportsService.getInventoryReport(env, options);
      
      response = successResponse(report);
      response.headers.set('Cache-Control', 's-maxage=3600'); // Cache for 1 hour
      cache.put(cacheKey, response.clone());

      return response;
    } catch (error) {
      console.error('Error getting inventory report:', error);
      return ErrorResponses.databaseError('Failed to get inventory report');
    }
  }));

  /**
   * GET /api/reports/dashboard - Get dashboard metrics
   */
  router.get('/api/reports/dashboard', requirePermission('reports:read')(async (request: AuthenticatedRequest, env: Env) => {
    try {
      const cache = (caches as any).default;
      const cacheKey = new Request(request.url, request);
      let response = await cache.match(cacheKey);

      if (response) {
        console.log('Cache hit for dashboard metrics');
        return response;
      }

      console.log('Cache miss for dashboard metrics');

      // Parse query parameters
      const url = new URL(request.url);
      const branchId = url.searchParams.get('branch_id') || undefined;
      
      // Build options
      const options: {
        branch_id?: string;
      } = {};
      
      if (branchId) {
        options.branch_id = branchId;
      }
      
      // Get metrics
      const metrics = await reportsService.getDashboardMetrics(env, options);
      
      response = successResponse(metrics);
      response.headers.set('Cache-Control', 's-maxage=3600'); // Cache for 1 hour
      cache.put(cacheKey, response.clone());

      return response;
    } catch (error) {
      console.error('Error getting dashboard metrics:', error);
      return ErrorResponses.databaseError('Failed to get dashboard metrics');
    }
  }));
}
