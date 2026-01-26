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
  const parseFilters = async (request: AuthenticatedRequest) => {
    try {
      const body: any = await request.json();
      const filters = body?.filters ?? {};
      return {
        start_date: filters.date_from ? new Date(filters.date_from) : undefined,
        end_date: filters.date_to ? new Date(filters.date_to) : undefined,
        branch_id: Array.isArray(filters.branch_ids)
          ? filters.branch_ids[0]
          : typeof filters.branch_id === 'string'
            ? filters.branch_id
            : undefined,
        product_id: Array.isArray(filters.product_ids)
          ? filters.product_ids[0]
          : typeof filters.product_id === 'string'
            ? filters.product_id
            : undefined,
      };
    } catch {
      return {} as { start_date?: Date; end_date?: Date; branch_id?: string; product_id?: string };
    }
  };

  /**
   * GET /api/reports/sales - Get sales report
   */
  router.get('/api/reports/sales', requirePermission('reports.read')(async (request: AuthenticatedRequest, env: Env) => {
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
   * POST /api/reports/sales - Get sales report with filters
   */
  router.post('/api/reports/sales', requirePermission('reports.read')(async (request: AuthenticatedRequest, env: Env) => {
    try {
      const filters = await parseFilters(request);
      const report = await reportsService.getSalesReport(env, {
        start_date: filters.start_date,
        end_date: filters.end_date,
        branch_id: filters.branch_id,
      });
      return successResponse(report);
    } catch (error) {
      console.error('Error getting sales report:', error);
      return ErrorResponses.databaseError('Failed to get sales report');
    }
  }));

  /**
   * GET /api/reports/inventory - Get inventory report
   */
  router.get('/api/reports/inventory', requirePermission('reports.read')(async (request: AuthenticatedRequest, env: Env) => {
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
   * POST /api/reports/inventory - Get inventory report with filters
   */
  router.post('/api/reports/inventory', requirePermission('reports.read')(async (request: AuthenticatedRequest, env: Env) => {
    try {
      const filters = await parseFilters(request);
      const report = await reportsService.getInventoryReport(env, {
        branch_id: filters.branch_id,
      });
      return successResponse(report);
    } catch (error) {
      console.error('Error getting inventory report:', error);
      return ErrorResponses.databaseError('Failed to get inventory report');
    }
  }));

  /**
   * POST /api/reports/variance - Get variance report
   */
  router.post('/api/reports/variance', requirePermission('reports.read')(async (request: AuthenticatedRequest, env: Env) => {
    try {
      const filters = await parseFilters(request);
      const report = await reportsService.getVarianceReport(env, {
        branch_id: filters.branch_id,
        product_id: filters.product_id,
        start_date: filters.start_date,
        end_date: filters.end_date,
      });
      return successResponse(report);
    } catch (error) {
      console.error('Error getting variance report:', error);
      return ErrorResponses.databaseError('Failed to get variance report');
    }
  }));

  /**
   * GET /api/reports/dashboard - Get dashboard metrics
   */
  router.get('/api/reports/dashboard', requirePermission('reports.read')(async (request: AuthenticatedRequest, env: Env) => {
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

  /**
   * GET /api/reports/inventory/daily - Get daily inventory report (Operational Sheet)
   */
  router.get('/api/reports/inventory/daily', requirePermission('reports.read')(async (request: AuthenticatedRequest, env: Env) => {
    try {
      const url = new URL(request.url);
      const branchId = url.searchParams.get('branch_id');
      const date = url.searchParams.get('date');

      if (!branchId || !date) {
        return ErrorResponses.badRequest('branch_id and date (YYYY-MM-DD) are required');
      }

      const report = await reportsService.getDailyInventoryReport(env, branchId, date);
      return successResponse(report);
    } catch (error) {
      console.error('Error getting daily inventory report:', error);
      return ErrorResponses.databaseError('Failed to get daily inventory report');
    }
  }));

  /**
   * GET /api/reports/inventory/monthly - Get monthly inventory report (Roll-up)
   */
  router.get('/api/reports/inventory/monthly', requirePermission('reports.read')(async (request: AuthenticatedRequest, env: Env) => {
    try {
      const url = new URL(request.url);
      const branchId = url.searchParams.get('branch_id');
      const month = url.searchParams.get('month'); // YYYY-MM

      if (!branchId || !month) {
        return ErrorResponses.badRequest('branch_id and month (YYYY-MM) are required');
      }

      const report = await reportsService.getMonthlyInventoryReport(env, branchId, month);
      return successResponse(report);
    } catch (error) {
      console.error('Error getting monthly inventory report:', error);
      return ErrorResponses.databaseError('Failed to get monthly inventory report');
    }
  }));
}
