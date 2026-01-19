# Requirements Document: Database Seeding & Test Data

## Introduction

This specification defines the requirements for creating seed data (بيانات أولية) to populate the database with realistic test data. This will enable thorough testing of the inventory ERP system and help identify any issues before production deployment.

## Glossary

- **Seed Data**: Initial data inserted into the database for testing and development purposes
- **Master Data**: Core reference data like branches, categories, and products
- **Transactional Data**: Business transactions like sales, inventory movements, and documents
- **System**: The Inventory ERP System
- **Database**: The D1 SQLite database

## Requirements

### Requirement 1: Database Verification

**User Story:** As a developer, I want to verify the database is properly set up, so that I can proceed with seeding data.

#### Acceptance Criteria

1. THE System SHALL verify that all 16 tables exist in the database
2. THE System SHALL verify that the `current_inventory_balances` view exists
3. WHEN tables are missing, THE System SHALL report which tables are missing
4. THE System SHALL verify database file exists at the correct path

### Requirement 2: Master Data Seeding - Branches

**User Story:** As a developer, I want to seed branch data, so that I can test multi-branch functionality.

#### Acceptance Criteria

1. THE System SHALL create at least 3 test branches with different statuses
2. WHEN creating branches, THE System SHALL use realistic Arabic names
3. THE System SHALL assign unique branch codes (BR001, BR002, etc.)
4. THE System SHALL create branches with both 'active' and 'inactive' statuses

### Requirement 3: Master Data Seeding - Categories

**User Story:** As a developer, I want to seed category data, so that I can test product categorization.

#### Acceptance Criteria

1. THE System SHALL create a hierarchical category structure with parent and child categories
2. THE System SHALL create at least 5 main categories
3. THE System SHALL create at least 2 subcategories for each main category
4. WHEN creating categories, THE System SHALL use realistic Arabic names for ice cream products

### Requirement 4: Master Data Seeding - Products

**User Story:** As a developer, I want to seed product data, so that I can test inventory and sales functionality.

#### Acceptance Criteria

1. THE System SHALL create at least 20 different products
2. THE System SHALL assign products to appropriate categories
3. THE System SHALL set realistic cost prices and selling prices
4. THE System SHALL use appropriate units (كيلو, لتر, قطعة, etc.)
5. THE System SHALL create products with different tracking methods (perpetual, periodic)
6. THE System SHALL assign unique product codes (PRD001, PRD002, etc.)

### Requirement 5: Master Data Seeding - Users

**User Story:** As a developer, I want to seed user data, so that I can test role-based access control.

#### Acceptance Criteria

1. THE System SHALL create test users for each role (Admin, Manager, Cashier, Staff)
2. THE System SHALL assign users to different branches
3. THE System SHALL use realistic Arabic names for users
4. THE System SHALL create both active and inactive users
5. THE System SHALL use test Clerk IDs that don't conflict with real users

### Requirement 6: Transactional Data Seeding - Inventory Movements

**User Story:** As a developer, I want to seed inventory movement data, so that I can test inventory tracking.

#### Acceptance Criteria

1. THE System SHALL create initial stock movements for all products in all branches
2. THE System SHALL create various movement types (purchase, sale, adjustment, transfer)
3. THE System SHALL ensure movements are dated in the past 30 days
4. THE System SHALL create at least 100 inventory movements
5. THE System SHALL ensure inventory balances are positive after all movements

### Requirement 7: Transactional Data Seeding - Documents

**User Story:** As a developer, I want to seed document data, so that I can test document management.

#### Acceptance Criteria

1. THE System SHALL create purchase orders with multiple items
2. THE System SHALL create transfer documents between branches
3. THE System SHALL create documents in different statuses (draft, approved, posted)
4. THE System SHALL create at least 20 documents
5. THE System SHALL ensure document items reference valid products

### Requirement 8: Transactional Data Seeding - Sales & Shifts

**User Story:** As a developer, I want to seed sales and shift data, so that I can test POS functionality.

#### Acceptance Criteria

1. THE System SHALL create cash shifts for different branches and dates
2. THE System SHALL create sales transactions within open shifts
3. THE System SHALL create sales with multiple items
4. THE System SHALL use different payment methods (cash, card, mixed)
5. THE System SHALL create at least 50 sales transactions
6. THE System SHALL ensure shift totals match sales totals

### Requirement 9: Transactional Data Seeding - Daily Snapshots

**User Story:** As a developer, I want to seed daily snapshot data, so that I can test variance reporting.

#### Acceptance Criteria

1. THE System SHALL create daily snapshots for the past 7 days
2. THE System SHALL create snapshots for multiple products and branches
3. THE System SHALL calculate realistic variances (both positive and negative)
4. THE System SHALL create snapshots in different statuses (draft, approved)
5. THE System SHALL ensure snapshot calculations are mathematically correct

### Requirement 10: Transactional Data Seeding - Attendance & Tasks

**User Story:** As a developer, I want to seed attendance and task data, so that I can test HR functionality.

#### Acceptance Criteria

1. THE System SHALL create attendance records for the past 30 days
2. THE System SHALL create tasks assigned to different users
3. THE System SHALL create tasks in different statuses (pending, in_progress, completed)
4. THE System SHALL create tasks with different priorities (low, medium, high)
5. THE System SHALL ensure attendance records have realistic work hours

### Requirement 11: Data Consistency Validation

**User Story:** As a developer, I want to validate seeded data consistency, so that I can ensure data integrity.

#### Acceptance Criteria

1. THE System SHALL verify all foreign key relationships are valid
2. THE System SHALL verify inventory balances match movement totals
3. THE System SHALL verify shift totals match sales totals
4. THE System SHALL verify document totals match item totals
5. THE System SHALL report any data inconsistencies found

### Requirement 12: Seed Data Script

**User Story:** As a developer, I want a reusable seed script, so that I can reset test data easily.

#### Acceptance Criteria

1. THE System SHALL provide a script to clear all data
2. THE System SHALL provide a script to seed all data
3. THE System SHALL provide a script to seed only master data
4. THE System SHALL provide a script to seed only transactional data
5. THE System SHALL log progress during seeding process
6. THE System SHALL complete seeding in under 30 seconds

### Requirement 13: Realistic Data Generation

**User Story:** As a developer, I want realistic test data, so that testing reflects real-world scenarios.

#### Acceptance Criteria

1. THE System SHALL use realistic Arabic names for all entities
2. THE System SHALL use realistic prices for ice cream products
3. THE System SHALL create realistic sales patterns (more sales in evening)
4. THE System SHALL create realistic inventory movements (purchases before sales)
5. THE System SHALL use realistic dates and timestamps

### Requirement 14: Seed Data Documentation

**User Story:** As a developer, I want documentation for seed data, so that I understand what data exists.

#### Acceptance Criteria

1. THE System SHALL document all seeded entities with counts
2. THE System SHALL document test user credentials
3. THE System SHALL document branch codes and names
4. THE System SHALL document product codes and categories
5. THE System SHALL provide a summary report after seeding

## Notes

- All seed data should be clearly marked as test data
- Seed scripts should be idempotent (can be run multiple times safely)
- Seed data should cover edge cases (empty values, maximum values, etc.)
- Arabic text should use proper RTL formatting
- Dates should be relative to current date for realistic testing
