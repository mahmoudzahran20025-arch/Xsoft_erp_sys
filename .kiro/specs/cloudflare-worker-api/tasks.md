# Implementation Plan - Cloudflare Worker API

## Overview

This plan outlines the implementation of a Cloudflare Worker API that will serve as the backend for the Soft Cream ERP system. The implementation will be done incrementally, starting with core infrastructure and gradually adding endpoints.

## Tasks

- [x] 1. Setup Worker Project Structure
  - Create worker directory with proper structure
  - Initialize package.json with dependencies
  - Configure TypeScript (tsconfig.json)
  - Configure wrangler.toml with D1 binding
  - _Requirements: 1.1, 1.2, 1.3, 12.1, 12.2_

- [ ] 2. Implement Core Infrastructure
  - [x] 2.1 Create Router
    - Implement simple router with path matching
    - Support GET, POST, PUT, DELETE methods
    - Extract path parameters
    - _Requirements: 1.1, 1.4_

  - [x] 2.2 Create Response Helpers
    - Implement success response formatter
    - Implement error response formatter
    - Add proper status codes
    - _Requirements: 1.5, 11.1, 11.2_

  - [x] 2.3 Setup Database Connection
    - Create database connection helper
    - Reuse existing Drizzle schema
    - Test D1 binding
    - _Requirements: 2.1, 2.2, 2.3_

- [x] 3. Implement Middleware
  - [x] 3.1 CORS Middleware
    - Handle OPTIONS preflight requests
    - Add CORS headers to responses
    - Configure allowed origins
    - _Requirements: 4.1, 4.2, 4.3, 4.4, 4.5_

  - [x] 3.2 Authentication Middleware
    - Validate Clerk JWT tokens
    - Extract user information
    - Handle authentication errors
    - _Requirements: 3.1, 3.2, 3.3, 3.4_

  - [x] 3.3 Error Handling Middleware
    - Catch and format errors
    - Log errors for debugging
    - Return appropriate status codes
    - _Requirements: 11.1, 11.2, 11.3, 11.4, 11.5_

- [x] 4. Implement Branches Endpoints
  - [x] 4.1 Create Branch Service
    - Implement list() method
    - Implement get() method
    - Implement create() method
    - Implement update() method
    - Implement delete() method
    - _Requirements: 5.1, 5.2, 5.3, 5.4, 5.5_

  - [x] 4.2 Create Branch Routes
    - Wire service to router
    - Add validation
    - Handle errors
    - _Requirements: 5.1, 5.2, 5.3, 5.4, 5.5, 5.6_

- [x] 5. Implement Products Endpoints
  - [x] 5.1 Create Product Service
    - Implement list() with pagination
    - Implement get() method
    - Implement create() method
    - Implement update() method
    - Implement delete() method
    - _Requirements: 6.1, 6.2, 6.3, 6.4, 6.5_

  - [x] 5.2 Create Product Routes
    - Wire service to router
    - Add filtering by category
    - Add validation
    - _Requirements: 6.1, 6.2, 6.3, 6.4, 6.5, 6.6_

- [x] 6. Implement Categories Endpoints
  - [x] 6.1 Create Category Service
    - Implement list() method
    - Implement get() method
    - Implement create() method
    - Implement update() method
    - Implement delete() method
    - Support hierarchical structure
    - _Requirements: 7.1, 7.2, 7.3, 7.4, 7.5, 7.6_

  - [x] 6.2 Create Category Routes
    - Wire service to router
    - Add validation
    - Handle parent-child relationships
    - _Requirements: 7.1, 7.2, 7.3, 7.4, 7.5, 7.6_

- [x] 7. Implement Inventory Endpoints
  - [x] 7.1 Create Inventory Service
    - Implement list() method
    - Implement get() method
    - Implement adjust() method
    - Implement getMovements() method
    - _Requirements: 8.1, 8.2, 8.3, 8.4_

  - [x] 7.2 Create Inventory Routes
    - Wire service to router
    - Add stock adjustment validation
    - Handle movement history
    - _Requirements: 8.1, 8.2, 8.3, 8.4, 8.5_

- [x] 8. Implement Sales Endpoints
  - [x] 8.1 Create Sales Service
    - Implement list() method
    - Implement get() method
    - Implement create() method with inventory update
    - Support multiple payment methods
    - _Requirements: 9.1, 9.2, 9.3, 9.4, 9.5_

  - [x] 8.2 Create Sales Routes
    - Wire service to router
    - Add transaction handling
    - Add validation
    - _Requirements: 9.1, 9.2, 9.3, 9.4, 9.5_

- [-] 9. Implement Reports Endpoints
  - [x] 9.1 Create Reports Service
    - Implement getSalesReport() method
    - Implement getInventoryReport() method
    - Implement getDashboardMetrics() method
    - Add date range filtering
    - Optimize aggregation queries
    - _Requirements: 10.1, 10.2, 10.3, 10.4, 10.5_

  - [ ] 9.2 Create Reports Routes
    - Wire service to router
    - Add query parameter handling
    - Add caching for expensive queries
    - _Requirements: 10.1, 10.2, 10.3, 10.4, 10.5_

- [ ] 10. Add Health Check Endpoint
  - Implement GET /health endpoint
  - Check database connectivity
  - Return service status
  - _Requirements: 14.4_

- [ ] 11. Testing and Optimization
  - [ ] 11.1 Test All Endpoints
    - Test with wrangler dev
    - Test authentication flow
    - Test error handling
    - _Requirements: 12.1, 12.2, 12.3_

  - [ ] 11.2 Optimize Performance
    - Add database indexes
    - Implement pagination
    - Add caching where appropriate
    - _Requirements: 13.1, 13.2, 13.3, 13.4, 13.5_

- [x] 12. Documentation
  - Create API documentation
  - Document environment variables
  - Create deployment guide
  - _Requirements: 12.5, 14.2, 14.3_

- [ ] 13. Implement Role-Based Access Control (RBAC)
  - [ ] 13.1 Create Permission System
    - Define user roles (Admin, Finance, Branch Manager, HR, Viewer)
    - Create permission mapping for each role
    - Implement permission checking utility
    - _Requirements: 21.1, 21.2_

  - [ ] 13.2 Create RBAC Middleware
    - Extract user role from JWT token
    - Implement requirePermission middleware
    - Return 403 Forbidden for unauthorized access
    - _Requirements: 21.3, 21.4_

  - [ ] 13.3 Apply RBAC to Endpoints
    - Add permission checks to all protected routes
    - Implement data filtering based on role
    - Test role-based access
    - _Requirements: 21.2, 21.5_

- [ ] 14. Implement Audit & Compliance System
  - [ ] 14.1 Create Audit Service
    - Implement audit log creation
    - Store user, timestamp, action, entity details
    - Capture before/after changes
    - _Requirements: 20.1, 20.2_

  - [ ] 14.2 Create Audit Middleware
    - Automatically log all CUD operations
    - Extract user info from JWT
    - Store IP address if available
    - _Requirements: 20.1, 20.2_

  - [ ] 14.3 Create Audit Endpoints
    - Implement GET /api/audit/logs (admin only)
    - Implement GET /api/audit/logs/:entity_type/:entity_id
    - Add filtering and pagination
    - Prevent audit log deletion
    - _Requirements: 20.3, 20.4, 20.5_

- [ ] 15. Implement Workflow & Approval System
  - [ ] 15.1 Create Workflow Service
    - Implement status transition logic (draft → submitted → approved/rejected)
    - Validate status transitions
    - Track approval metadata
    - _Requirements: 15.1, 15.3, 15.4_

  - [ ] 15.2 Create Approval Middleware
    - Prevent modification of approved records
    - Validate user has approval permission
    - _Requirements: 15.2_

  - [ ] 15.3 Create Approval Endpoints
    - Implement POST /api/:entity/:id/submit
    - Implement POST /api/:entity/:id/approve
    - Implement POST /api/:entity/:id/reject
    - Log all status transitions
    - _Requirements: 15.1, 15.4, 15.5_

- [ ] 16. Implement Shift Management
  - [ ] 16.1 Create Shift Service
    - Implement openShift() method
    - Implement closeShift() method
    - Implement getShiftSummary() method
    - Implement lockShift() method
    - Prevent overlapping shifts per branch
    - _Requirements: 16.1, 16.3, 16.4, 16.5_

  - [ ] 16.2 Create Shift Routes
    - Implement POST /api/shifts/open
    - Implement POST /api/shifts/:id/close
    - Implement GET /api/shifts/:id/summary
    - Implement POST /api/shifts/:id/lock
    - _Requirements: 16.1, 16.4, 16.5_

  - [ ] 16.3 Associate Entities with Shifts
    - Link sales to shifts
    - Link expenses to shifts
    - Link inventory movements to shifts
    - Link attendance to shifts
    - _Requirements: 16.2_

- [ ] 17. Implement Expenses & Loadings
  - [ ] 17.1 Create Expense Service
    - Implement list() method
    - Implement create() method
    - Implement update() method
    - Implement delete() method
    - Support expense categories
    - _Requirements: 17.1, 17.2_

  - [ ] 17.2 Create Expense Routes
    - Implement GET /api/expenses
    - Implement POST /api/expenses
    - Implement PUT /api/expenses/:id
    - Implement DELETE /api/expenses/:id
    - Associate expenses with shifts
    - Support attachments/references
    - _Requirements: 17.1, 17.2, 17.3, 17.4_

  - [ ] 17.3 Integrate with Reports
    - Include expenses in financial reports
    - Add expense breakdown to shift summaries
    - _Requirements: 17.5_

- [ ] 18. Implement Attendance Integration
  - [ ] 18.1 Create Attendance Service
    - Implement checkIn() method
    - Implement checkOut() method
    - Implement list() method
    - Implement getReports() method
    - Validate attendance entries
    - _Requirements: 18.1, 18.2, 18.4_

  - [ ] 18.2 Create Attendance Routes
    - Implement POST /api/attendance/check-in
    - Implement POST /api/attendance/check-out
    - Implement GET /api/attendance
    - Implement GET /api/attendance/reports
    - Associate with employees and shifts
    - _Requirements: 18.1, 18.2, 18.3, 18.5_

  - [ ] 18.3 Attendance Validation
    - Prevent duplicate check-ins
    - Ensure check-out follows check-in
    - Validate timestamps
    - _Requirements: 18.4_

- [ ] 19. Implement Payroll & Points System
  - [ ] 19.1 Create Payroll Service
    - Implement calculatePayroll() method
    - Implement generatePayrollRun() method
    - Implement listPayrollRuns() method
    - Implement lockPayroll() method
    - Calculate based on attendance and shifts
    - _Requirements: 19.1, 19.2, 19.4, 19.5_

  - [ ] 19.2 Create Points Service
    - Implement calculatePoints() method
    - Link points to tasks
    - Include in payroll calculation
    - _Requirements: 19.3_

  - [ ] 19.3 Create Payroll Routes
    - Implement GET /api/payroll/calculate
    - Implement POST /api/payroll/run
    - Implement GET /api/payroll/runs
    - Implement POST /api/payroll/:id/lock
    - Support variable rates per employee
    - _Requirements: 19.1, 19.2, 19.4, 19.5_

- [ ] 20. Testing Advanced Features
  - [ ] 20.1 Test RBAC
    - Test all role permissions
    - Test 403 responses
    - Test data filtering by role
    - _Requirements: 21.1, 21.2, 21.4, 21.5_

  - [ ] 20.2 Test Audit System
    - Test audit log creation
    - Test immutability
    - Test audit queries
    - _Requirements: 20.1, 20.2, 20.3, 20.5_

  - [ ] 20.3 Test Workflow System
    - Test status transitions
    - Test approval/rejection
    - Test record locking
    - _Requirements: 15.1, 15.2, 15.3, 15.4, 15.5_

  - [ ] 20.4 Test Shift Management
    - Test shift open/close
    - Test shift summaries
    - Test shift locking
    - Test overlapping prevention
    - _Requirements: 16.1, 16.2, 16.3, 16.4, 16.5_

  - [ ] 20.5 Test Expenses
    - Test CRUD operations
    - Test shift association
    - Test report integration
    - _Requirements: 17.1, 17.2, 17.3, 17.4, 17.5_

  - [ ] 20.6 Test Attendance
    - Test check-in/check-out
    - Test validation rules
    - Test reports
    - _Requirements: 18.1, 18.2, 18.3, 18.4, 18.5_

  - [ ] 20.7 Test Payroll
    - Test calculation logic
    - Test payroll runs
    - Test locking
    - Test points integration
    - _Requirements: 19.1, 19.2, 19.3, 19.4, 19.5_

- [ ] 21. Documentation for Advanced Features
  - Document RBAC roles and permissions
  - Document audit log structure
  - Document workflow states and transitions
  - Document shift management flow
  - Document expense categories
  - Document attendance rules
  - Document payroll calculation logic
  - _Requirements: All advanced requirements_

- [ ] 22. Deploy to Production
  - Configure production environment
  - Deploy using wrangler publish
  - Test production endpoints
  - Test RBAC in production
  - Verify audit logs working
  - _Requirements: 14.1, 14.2, 14.3, 14.5_

## Notes

- Each task builds on previous tasks
- Test endpoints as you build them using wrangler dev
- Reuse existing database schema and validation logic
- Keep services simple and focused
- Frontend changes will be minimal (replace Server Actions with fetch calls)
- RBAC should be implemented early (Task 13) as it affects all subsequent endpoints
- Audit middleware should be added after RBAC to capture user information
- Workflow system is foundational for expenses, shifts, and payroll
- Test thoroughly at each stage, especially permission checks and audit logging
