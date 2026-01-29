/**
 * Cloudflare Worker API Entry Point
 * 
 * This is the main entry point for the Soft Cream ERP Worker API.
 * It will handle all incoming requests and route them to appropriate handlers.
 */

import { Env } from './types/env';
import { Router } from './router';
import { successResponse, ErrorResponses } from './utils/response';
import { getDbInstance, schema } from './db';
import { corsMiddleware, errorHandler } from './middleware';
import { registerBranchRoutes } from './routes/branches';
import { registerProductRoutes } from './routes/products';
import { registerCategoryRoutes } from './routes/categories';
import { registerInventoryRoutes } from './routes/inventory';
import { registerSalesRoutes } from './routes/sales';
import { registerReportsRoutes } from './routes/reports';
import { registerAuditRoutes } from './routes/audit';
import { registerApprovalRoutes } from './routes/approval';
import { registerShiftRoutes } from './routes/shifts';
import { registerExpenseRoutes } from './routes/expenses';
// import { registerAttendanceRoutes } from './routes/attendance';
import { registerPayrollRoutes } from './routes/payroll';
import { registerTaskRoutes } from './routes/tasks';
import { registerEmployeeTaskEntryRoutes } from './routes/employee-task-entries';
import { registerUserRoutesV2 } from './routes/users-v2';
import { registerSnapshotRoutes } from './routes/snapshots';
import { registerNotificationRoutesV2 } from './routes/notifications-v2';
import { registerDocumentRoutes } from './routes/documents';
import { registerEmployeeAnalyticsRoutes } from './routes/employee-analytics-v2';
import { registerSeedRoutes } from './routes/seed';
import { registerMigrationRoutes } from './routes/migrate-schedules';
import { registerAttendanceRoutesV2 } from './routes/attendance-v2';
import { registerResetDatabaseRoutes } from './routes/reset-database';
import { registerAttendanceRequestRoutes } from './routes/attendance-requests';
import { registerDiagnosticsRoutes } from './routes/diagnostics';
import { registerTestRoutes } from './routes/test-inventory';
import { registerSupplierRoutes } from './routes/suppliers';

// Create router instance
const router = new Router();

// Register routes
registerBranchRoutes(router);
registerProductRoutes(router);
registerCategoryRoutes(router);
registerInventoryRoutes(router);
registerSalesRoutes(router);
registerReportsRoutes(router);
registerAuditRoutes(router);
registerApprovalRoutes(router);
registerShiftRoutes(router);
registerExpenseRoutes(router);
// registerAttendanceRoutes(router); // Replaced by V2
registerAttendanceRoutesV2(router);
registerAttendanceRequestRoutes(router); // NEW: Phase 2
registerPayrollRoutes(router);
registerTaskRoutes(router);
registerEmployeeTaskEntryRoutes(router);
registerUserRoutesV2(router);
registerSnapshotRoutes(router);
registerNotificationRoutesV2(router);
registerDocumentRoutes(router);
registerEmployeeAnalyticsRoutes(router);
registerSeedRoutes(router);
registerMigrationRoutes(router);
registerResetDatabaseRoutes(router);
registerDiagnosticsRoutes(router);
registerTestRoutes(router);
registerSupplierRoutes(router);

// Health check endpoint (public, no auth required)
router.get('/health', async (_request: Request, _env: Env) => {
  try {
    // Test database connection
    const db = getDbInstance();

    // Simple query to verify DB connection works
    // We'll just try to access the database - if it fails, it will throw
    const testQuery = db.select().from(schema.branches).limit(1);
    await testQuery;

    return successResponse({
      status: 'healthy',
      message: 'Soft Cream Worker API',
      version: '1.0.0',
      database: 'connected'
    });
  } catch (error) {
    return ErrorResponses.databaseError('Database connection failed');
  }
});

// Root endpoint (public)
router.get('/', async () => {
  return successResponse({
    message: 'Soft Cream Worker API',
    version: '1.0.0',
    endpoints: {
      health: '/health',
      api: '/api/*'
    }
  });
});

export default {
  async fetch(request: Request, env: Env, _ctx: ExecutionContext): Promise<Response> {
    // CRITICAL: Set the D1 binding on globalThis so getDbInstance() can find it
    // This is required because the db.ts singleton pattern accesses (globalThis as any).DB
    (globalThis as any).DB = env.DB;

    // Wrap the entire request handling with CORS and error handling middleware
    const handler = corsMiddleware(
      errorHandler(async (req: Request, environment: Env) => {
        return await router.handle(req, environment);
      })
    );

    return await handler(request, env);
  }
};
