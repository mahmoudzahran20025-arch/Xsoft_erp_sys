# Requirements Document - Cloudflare Worker API

## Introduction

This document specifies the requirements for a Cloudflare Worker API that serves as the backend for the Soft Cream ERP system. The Worker will provide RESTful endpoints for all business operations with direct D1 database access.

## Glossary

- **Worker**: Cloudflare Workers serverless function
- **D1**: Cloudflare's SQL database
- **API**: Application Programming Interface
- **CORS**: Cross-Origin Resource Sharing
- **JWT**: JSON Web Token for authentication
- **Clerk**: Authentication service provider

## Requirements

### Requirement 1: Core API Structure

**User Story:** As a developer, I want a clean API structure, so that the codebase is maintainable and scalable.

#### Acceptance Criteria

1. THE Worker SHALL use a router-based architecture for handling requests
2. THE Worker SHALL separate concerns into distinct modules (routes, services, database)
3. THE Worker SHALL use TypeScript for type safety
4. THE Worker SHALL follow RESTful conventions for all endpoints
5. THE Worker SHALL return consistent JSON responses with proper status codes

### Requirement 2: Database Access

**User Story:** As a developer, I want direct D1 database access, so that queries are fast and reliable.

#### Acceptance Criteria

1. THE Worker SHALL use D1 binding for database access
2. THE Worker SHALL use Drizzle ORM for type-safe queries
3. THE Worker SHALL reuse the existing database schema
4. WHEN a database error occurs, THE Worker SHALL return appropriate error messages
5. THE Worker SHALL support transactions for multi-step operations

### Requirement 3: Authentication

**User Story:** As a system administrator, I want secure authentication, so that only authorized users can access the API.

#### Acceptance Criteria

1. THE Worker SHALL validate Clerk JWT tokens on protected endpoints
2. WHEN an invalid token is provided, THE Worker SHALL return 401 Unauthorized
3. WHEN no token is provided for protected routes, THE Worker SHALL return 401 Unauthorized
4. THE Worker SHALL extract user information from valid tokens
5. THE Worker SHALL support public endpoints without authentication

### Requirement 4: CORS Configuration

**User Story:** As a frontend developer, I want CORS properly configured, so that my application can communicate with the API.

#### Acceptance Criteria

1. THE Worker SHALL allow requests from configured origins
2. THE Worker SHALL support preflight OPTIONS requests
3. THE Worker SHALL include appropriate CORS headers in responses
4. THE Worker SHALL allow common HTTP methods (GET, POST, PUT, DELETE, PATCH)
5. THE Worker SHALL allow necessary headers (Authorization, Content-Type)

### Requirement 5: Branches Endpoints

**User Story:** As a user, I want to manage branches, so that I can organize business locations.

#### Acceptance Criteria

1. THE Worker SHALL provide GET /api/branches to list all branches
2. THE Worker SHALL provide GET /api/branches/:id to get a single branch
3. THE Worker SHALL provide POST /api/branches to create a new branch
4. THE Worker SHALL provide PUT /api/branches/:id to update a branch
5. THE Worker SHALL provide DELETE /api/branches/:id to delete a branch
6. THE Worker SHALL validate branch data before database operations

### Requirement 6: Products Endpoints

**User Story:** As a user, I want to manage products, so that I can track inventory items.

#### Acceptance Criteria

1. THE Worker SHALL provide GET /api/products to list all products
2. THE Worker SHALL provide GET /api/products/:id to get a single product
3. THE Worker SHALL provide POST /api/products to create a new product
4. THE Worker SHALL provide PUT /api/products/:id to update a product
5. THE Worker SHALL provide DELETE /api/products/:id to delete a product
6. THE Worker SHALL support filtering products by category

### Requirement 7: Categories Endpoints

**User Story:** As a user, I want to manage categories, so that I can organize products.

#### Acceptance Criteria

1. THE Worker SHALL provide GET /api/categories to list all categories
2. THE Worker SHALL provide GET /api/categories/:id to get a single category
3. THE Worker SHALL provide POST /api/categories to create a new category
4. THE Worker SHALL provide PUT /api/categories/:id to update a category
5. THE Worker SHALL provide DELETE /api/categories/:id to delete a category
6. THE Worker SHALL support hierarchical category structures

### Requirement 8: Inventory Endpoints

**User Story:** As a user, I want to manage inventory, so that I can track stock levels.

#### Acceptance Criteria

1. THE Worker SHALL provide GET /api/inventory to list inventory items
2. THE Worker SHALL provide GET /api/inventory/:id to get inventory details
3. THE Worker SHALL provide POST /api/inventory/adjust to adjust stock levels
4. THE Worker SHALL provide GET /api/inventory/movements to get movement history
5. THE Worker SHALL validate stock adjustments before applying

### Requirement 9: Sales Endpoints

**User Story:** As a user, I want to process sales, so that I can record transactions.

#### Acceptance Criteria

1. THE Worker SHALL provide GET /api/sales to list sales
2. THE Worker SHALL provide GET /api/sales/:id to get sale details
3. THE Worker SHALL provide POST /api/sales to create a new sale
4. THE Worker SHALL update inventory when a sale is created
5. THE Worker SHALL support multiple payment methods

### Requirement 10: Reports Endpoints

**User Story:** As a user, I want to generate reports, so that I can analyze business performance.

#### Acceptance Criteria

1. THE Worker SHALL provide GET /api/reports/sales to get sales reports
2. THE Worker SHALL provide GET /api/reports/inventory to get inventory reports
3. THE Worker SHALL provide GET /api/reports/dashboard to get dashboard metrics
4. THE Worker SHALL support date range filtering for reports
5. THE Worker SHALL aggregate data efficiently

### Requirement 11: Error Handling

**User Story:** As a developer, I want consistent error handling, so that debugging is easier.

#### Acceptance Criteria

1. THE Worker SHALL return structured error responses
2. THE Worker SHALL include error codes and messages
3. THE Worker SHALL log errors for debugging
4. WHEN validation fails, THE Worker SHALL return 400 Bad Request with details
5. WHEN a resource is not found, THE Worker SHALL return 404 Not Found

### Requirement 12: Development Experience

**User Story:** As a developer, I want excellent development experience, so that I can iterate quickly.

#### Acceptance Criteria

1. THE Worker SHALL support local development with wrangler dev
2. THE Worker SHALL use local D1 database in development
3. THE Worker SHALL provide hot reload during development
4. THE Worker SHALL include TypeScript types for all endpoints
5. THE Worker SHALL have clear documentation

### Requirement 13: Performance

**User Story:** As a user, I want fast API responses, so that the application feels responsive.

#### Acceptance Criteria

1. THE Worker SHALL respond to requests within 100ms for simple queries
2. THE Worker SHALL use database indexes for common queries
3. THE Worker SHALL implement pagination for large result sets
4. THE Worker SHALL cache frequently accessed data when appropriate
5. THE Worker SHALL minimize database round trips

### Requirement 14: Deployment

**User Story:** As a developer, I want easy deployment, so that updates can be released quickly.

#### Acceptance Criteria

1. THE Worker SHALL deploy using wrangler publish
2. THE Worker SHALL use environment variables for configuration
3. THE Worker SHALL support multiple environments (dev, staging, production)
4. THE Worker SHALL include health check endpoint
5. THE Worker SHALL have zero-downtime deployments


### Requirement 15: Workflow & Approval System

**User Story:** As a finance manager, I want to review and approve operational records, so that financial data is controlled and auditable.

#### Acceptance Criteria

1. THE Worker SHALL support status-based workflows (draft, submitted, approved, rejected)
2. THE Worker SHALL prevent modification of approved records
3. THE Worker SHALL track approval metadata (approved_by, approved_at)
4. THE Worker SHALL support rejection with reason
5. THE Worker SHALL log all status transitions

### Requirement 16: Shift Management

**User Story:** As a branch manager, I want to manage shifts, so that sales, expenses, and attendance are grouped correctly.

#### Acceptance Criteria

1. THE Worker SHALL provide endpoints to open and close shifts
2. THE Worker SHALL associate sales, expenses, and inventory movements with shifts
3. THE Worker SHALL prevent overlapping active shifts per branch
4. THE Worker SHALL generate shift summaries
5. THE Worker SHALL support shift locking after approval

### Requirement 17: Expenses & Loadings

**User Story:** As a branch manager, I want to record expenses and loadings, so that financials are accurate.

#### Acceptance Criteria

1. THE Worker SHALL provide endpoints for expenses
2. THE Worker SHALL categorize expenses
3. THE Worker SHALL associate expenses with shifts
4. THE Worker SHALL support attachments or references
5. THE Worker SHALL include expenses in financial reports

### Requirement 18: Attendance Integration

**User Story:** As an HR officer, I want attendance data linked to shifts, so that payroll is accurate.

#### Acceptance Criteria

1. THE Worker SHALL store attendance logs (manual entries)
2. THE Worker SHALL associate attendance with employees and shifts
3. THE Worker SHALL support check-in/check-out timestamps
4. THE Worker SHALL prevent invalid attendance entries
5. THE Worker SHALL expose attendance reports

### Requirement 19: Payroll & Points System

**User Story:** As an HR manager, I want payroll and points calculated automatically, so that salaries are fair and traceable.

#### Acceptance Criteria

1. THE Worker SHALL calculate salaries based on attendance and shifts
2. THE Worker SHALL support variable rates per employee
3. THE Worker SHALL calculate employee points from tasks
4. THE Worker SHALL generate monthly payroll runs
5. THE Worker SHALL lock payroll after approval

### Requirement 20: Audit & Compliance

**User Story:** As a system auditor, I want full audit logs, so that changes are traceable.

#### Acceptance Criteria

1. THE Worker SHALL log all create/update/delete operations
2. THE Worker SHALL record user, timestamp, and action
3. THE Worker SHALL support immutable audit logs
4. THE Worker SHALL expose audit data to authorized roles
5. THE Worker SHALL not allow audit log deletion

### Requirement 21: Role-Based Access Control

**User Story:** As a system administrator, I want role-based permissions, so that users have appropriate access levels.

#### Acceptance Criteria

1. THE Worker SHALL support multiple user roles (Admin, Finance, Branch Manager, HR, Viewer)
2. THE Worker SHALL enforce role-based permissions on endpoints
3. THE Worker SHALL extract user role from JWT token
4. WHEN a user lacks permission, THE Worker SHALL return 403 Forbidden
5. THE Worker SHALL allow role-based data filtering
