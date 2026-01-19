# Requirements Document

## Introduction

نظام إدارة المخزون والعمليات (Inventory ERP System) هو نظام ERP مصغر مصمم لإدارة فروع المطاعم بفلسفة "Google Sheets في السهولة، Database في القوة". يهدف النظام إلى حل مشاكل الإدارة اليدوية للمخزون والعمليات اليومية التي تعتمد على Excel Sheets غير مترابطة، مع توفير واجهة مألوفة للمستخدمين وحسابات تلقائية وتنبيهات فورية ونظام موافقات محكم وسجل تدقيق كامل.

## Glossary

- **System**: نظام إدارة المخزون والعمليات (Inventory ERP System)
- **Branch**: الفرع - موقع فيزيائي للمطعم
- **Product**: المنتج - صنف في المخزون
- **Inventory_Movement**: حركة المخزون - أي تغيير في كمية المنتج
- **Daily_Snapshot**: الجرد اليومي - صورة ثابتة للمخزون في نهاية اليوم
- **Document**: المستند - أذونات التحويل أو الإرجاع أو الإتلاف
- **Cash_Shift**: شيفت الكاشير - فترة عمل الكاشير
- **User**: المستخدم - أي شخص يستخدم النظام
- **Manager**: المدير - مستخدم بصلاحيات الموافقة
- **Cashier**: الكاشير - مستخدم بصلاحيات البيع
- **Admin**: المسؤول - مستخدم بصلاحيات كاملة
- **Variance**: الانحراف - الفرق بين المخزون الفعلي والمحسوب
- **Approval_Workflow**: سير الموافقات - Draft → Review → Approve → Post → Lock
- **Single_Source_of_Truth**: المصدر الوحيد للحقيقة - مبدأ حساب الأرصدة من حركات المخزون فقط
- **Audit_Trail**: سجل التدقيق - تسجيل كامل لكل عملية

## Requirements

### Requirement 1: User Authentication and Authorization

**User Story:** As a system administrator, I want to manage user access and permissions, so that only authorized personnel can access specific features based on their roles.

#### Acceptance Criteria

1. THE System SHALL integrate with Clerk authentication service for user management
2. WHEN a user registers, THE System SHALL sync user data to the local database
3. THE System SHALL support four role types: Admin, Manager, Cashier, and Staff
4. WHEN a user logs in, THE System SHALL verify their credentials through Clerk
5. THE System SHALL redirect authenticated users to the dashboard after successful login
6. WHEN a user attempts to access a protected route without authentication, THE System SHALL redirect them to the login page
7. WHERE a user has Admin role, THE System SHALL grant access to all system features
8. WHERE a user has Manager role, THE System SHALL grant access to approval workflows and reports
9. WHERE a user has Cashier role, THE System SHALL grant access only to POS and their own cash shifts
10. WHERE a user has Staff role, THE System SHALL grant access only to task management and attendance

### Requirement 2: Branch Management

**User Story:** As an administrator, I want to manage multiple branches, so that I can organize operations across different locations.

#### Acceptance Criteria

1. THE System SHALL store branch information including code, name, and status
2. WHEN creating a branch, THE System SHALL require a unique branch code
3. THE System SHALL support branch status values: active and inactive
4. WHEN a branch is created, THE System SHALL automatically set status to active
5. THE System SHALL allow administrators to update branch information
6. THE System SHALL prevent deletion of branches that have associated data
7. WHEN displaying branch data, THE System SHALL show creation and update timestamps

### Requirement 3: Product Management

**User Story:** As a manager, I want to manage product catalog, so that I can maintain accurate product information across the system.

#### Acceptance Criteria

1. THE System SHALL store product information including code, name, category, unit, cost price, and selling price
2. WHEN creating a product, THE System SHALL require a unique product code
3. THE System SHALL support product types: physical, service, and composite
4. THE System SHALL support tracking methods: perpetual and periodic
5. WHEN a product is created, THE System SHALL set active status to true by default
6. THE System SHALL allow setting reorder point for inventory alerts
7. THE System SHALL organize products into categories
8. WHEN a product cost price or selling price is updated, THE System SHALL record the change with timestamp
9. THE System SHALL prevent deletion of products that have inventory movements
10. THE System SHALL support product metadata for additional attributes

### Requirement 4: Inventory Movement Tracking (Single Source of Truth)

**User Story:** As a system architect, I want all inventory balances calculated from movement records, so that we maintain a single source of truth for inventory data.

#### Acceptance Criteria

1. THE System SHALL record every inventory change as an inventory movement
2. WHEN an inventory movement is created, THE System SHALL require product_id, branch_id, movement_type, quantity, and created_by
3. THE System SHALL support movement types: purchase, sale, transfer_in, transfer_out, return, waste, adjustment, opening_balance
4. THE System SHALL store movement quantity as positive for increases and negative for decreases
5. WHEN calculating current inventory balance, THE System SHALL sum all inventory movements for the product and branch
6. THE System SHALL never store computed inventory balances as editable fields
7. WHEN an inventory movement is created, THE System SHALL record reference_type and reference_id for traceability
8. THE System SHALL record the user who created each movement
9. THE System SHALL allow optional notes for each movement
10. THE System SHALL prevent deletion of inventory movements after they are posted
11. THE System SHALL record creation timestamp for each movement

### Requirement 5: Daily Inventory Snapshots

**User Story:** As a branch manager, I want to perform daily physical inventory counts, so that I can identify and address inventory discrepancies.

#### Acceptance Criteria

1. THE System SHALL create immutable daily snapshots for physical inventory counts
2. WHEN creating a daily snapshot, THE System SHALL record snapshot_date, product_id, branch_id, morning_count, and evening_count
3. THE System SHALL calculate variance as the difference between evening_count and system_closing_balance
4. WHEN variance absolute value exceeds 2, THE System SHALL require notes to be provided
5. THE System SHALL support snapshot status values: draft, approved, and locked
6. WHEN a snapshot is created, THE System SHALL set status to draft
7. WHEN a snapshot is approved, THE System SHALL prevent further edits to count values
8. WHEN a snapshot is locked, THE System SHALL prevent any changes including status changes
9. THE System SHALL record who approved the snapshot and when
10. THE System SHALL calculate variance_percentage as (variance / system_closing_balance) \* 100
11. IF variance_percentage exceeds 5, THEN THE System SHALL flag the snapshot as critical
12. IF variance_percentage exceeds 2 and is less than or equal to 5, THEN THE System SHALL flag the snapshot as warning

### Requirement 6: Document Management (Transfers, Returns, Waste)

**User Story:** As a branch manager, I want to create and manage transfer, return, and waste documents, so that I can track inventory movements between branches and handle inventory adjustments.

#### Acceptance Criteria

1. THE System SHALL support document types: transfer, return, and waste
2. WHEN creating a document, THE System SHALL require document_type, document_number, document_date, branch_id, and created_by
3. THE System SHALL generate unique sequential document numbers for each document type
4. THE System SHALL support document status values: draft, pending, approved, posted, and locked
5. WHEN a document is created, THE System SHALL set status to draft
6. WHEN a document status is draft, THE System SHALL allow editing document items
7. WHEN a document status is approved or higher, THE System SHALL prevent editing document items
8. WHEN a document is posted, THE System SHALL create corresponding inventory movements
9. WHERE document_type is transfer, THE System SHALL require destination_branch_id
10. WHEN a transfer document is posted, THE System SHALL create transfer_out movement for source branch and transfer_in movement for destination branch
11. WHEN validating a transfer document, THE System SHALL verify sufficient stock in source branch
12. THE System SHALL record who approved the document and when
13. THE System SHALL allow optional notes for each document
14. THE System SHALL store document items with product_id, quantity, unit_price, and notes

### Requirement 7: Sales and Point of Sale

**User Story:** As a cashier, I want to process sales transactions, so that I can serve customers and record revenue.

#### Acceptance Criteria

1. THE System SHALL record sales with sale_date, branch_id, cashier_id, shift_id, and total_amount
2. WHEN a sale is created, THE System SHALL require at least one sale item
3. THE System SHALL store sale items with product_id, quantity, unit_price, and total_price
4. WHEN a sale is completed, THE System SHALL create inventory movements with movement_type sale for each item
5. THE System SHALL calculate sale total_amount as sum of all sale items total_price
6. THE System SHALL support payment methods: cash, card, and mixed
7. WHEN payment_method is mixed, THE System SHALL record cash_amount and card_amount
8. THE System SHALL associate each sale with the active cash shift
9. THE System SHALL prevent creating sales when no cash shift is open
10. THE System SHALL record customer_name as optional field
11. THE System SHALL generate unique sequential sale numbers

### Requirement 8: Cash Shift Management

**User Story:** As a cashier, I want to open and close cash shifts, so that I can manage cash handling and reconciliation.

#### Acceptance Criteria

1. THE System SHALL record cash shifts with shift_date, branch_id, cashier_id, opening_balance, and status
2. WHEN opening a cash shift, THE System SHALL require opening_balance
3. THE System SHALL support shift status values: open, closed, and reconciled
4. WHEN a shift is opened, THE System SHALL set status to open and record opened_at timestamp
5. THE System SHALL prevent opening multiple shifts for the same cashier at the same time
6. WHEN closing a shift, THE System SHALL require closing_balance
7. WHEN a shift is closed, THE System SHALL calculate expected_closing as opening_balance plus total cash sales minus total expenses
8. WHEN a shift is closed, THE System SHALL calculate variance as closing_balance minus expected_closing
9. IF shift variance absolute value exceeds 10, THEN THE System SHALL require notes
10. WHEN a shift is closed, THE System SHALL set status to closed and record closed_at timestamp
11. THE System SHALL allow recording shift expenses with amount, category, and notes
12. THE System SHALL calculate total_sales from all sales associated with the shift

### Requirement 9: Employee Attendance Tracking

**User Story:** As a manager, I want to track employee attendance, so that I can monitor work hours and calculate payroll.

#### Acceptance Criteria

1. THE System SHALL record attendance with user_id, branch_id, attendance_date, check_in_time, and status
2. WHEN an employee checks in, THE System SHALL record check_in_time with current timestamp
3. WHEN an employee checks out, THE System SHALL record check_out_time with current timestamp
4. THE System SHALL calculate work_hours as the difference between check_out_time and check_in_time
5. THE System SHALL support attendance status values: present, absent, late, and half_day
6. WHEN check_in_time is after scheduled start time, THE System SHALL flag attendance as late
7. THE System SHALL allow managers to manually adjust attendance records
8. THE System SHALL record who created or modified attendance records
9. THE System SHALL allow optional notes for attendance records

### Requirement 10: Task Management

**User Story:** As a manager, I want to assign and track tasks, so that I can ensure operational activities are completed.

#### Acceptance Criteria

1. THE System SHALL record tasks with title, description, assigned_to, branch_id, due_date, and status
2. WHEN creating a task, THE System SHALL require title, assigned_to, and due_date
3. THE System SHALL support task status values: pending, in_progress, completed, and cancelled
4. WHEN a task is created, THE System SHALL set status to pending
5. THE System SHALL support task priority values: low, medium, and high
6. WHEN a task due_date is in the past and status is not completed, THE System SHALL flag the task as overdue
7. THE System SHALL allow assigned users to update task status
8. WHEN a task status changes to completed, THE System SHALL record completed_at timestamp
9. THE System SHALL allow optional notes and attachments for tasks
10. THE System SHALL send notifications to assigned users when tasks are created or updated

### Requirement 11: Notifications System

**User Story:** As a user, I want to receive notifications for important events, so that I can stay informed and take timely actions.

#### Acceptance Criteria

1. THE System SHALL create notifications for user_id, notification_type, title, message, and related_entity_id
2. WHEN a notification is created, THE System SHALL set is_read to false
3. THE System SHALL support notification types: approval_required, variance_alert, low_stock, task_assigned, and shift_variance
4. WHEN a user views a notification, THE System SHALL update is_read to true and record read_at timestamp
5. WHEN inventory variance exceeds threshold, THE System SHALL create variance_alert notification for branch manager
6. WHEN product stock falls below reorder_point, THE System SHALL create low_stock notification for branch manager
7. WHEN a document requires approval, THE System SHALL create approval_required notification for approvers
8. WHEN a task is assigned, THE System SHALL create task_assigned notification for assigned user
9. THE System SHALL allow users to mark all notifications as read
10. THE System SHALL display unread notification count in the user interface

### Requirement 12: Audit Trail

**User Story:** As an administrator, I want to track all system changes, so that I can maintain accountability and investigate issues.

#### Acceptance Criteria

1. THE System SHALL record audit logs with user_id, action, entity_type, entity_id, and changes
2. WHEN a user creates, updates, or deletes a record, THE System SHALL create an audit log entry
3. THE System SHALL record the timestamp of each audit log entry
4. THE System SHALL store changes as JSON containing old_value and new_value
5. THE System SHALL record the IP address of the user performing the action
6. THE System SHALL support action types: create, update, delete, approve, and post
7. THE System SHALL prevent deletion or modification of audit log entries
8. THE System SHALL allow administrators to search and filter audit logs
9. THE System SHALL display audit logs in chronological order

### Requirement 13: Reporting and Analytics

**User Story:** As a manager, I want to view reports and analytics, so that I can make informed business decisions.

#### Acceptance Criteria

1. THE System SHALL provide inventory reports showing current stock levels by product and branch
2. THE System SHALL provide sales reports showing revenue by date, branch, and product
3. THE System SHALL provide variance reports showing inventory discrepancies by date and branch
4. THE System SHALL provide cash flow reports showing cash movements by shift and branch
5. THE System SHALL allow filtering reports by date range, branch, and product category
6. THE System SHALL display reports in both tabular and chart formats
7. THE System SHALL allow exporting reports to CSV and PDF formats
8. THE System SHALL calculate key performance indicators: total sales, average variance percentage, and inventory turnover
9. THE System SHALL display KPIs on the dashboard with trend indicators
10. THE System SHALL refresh report data in real-time when underlying data changes

### Requirement 14: Grid-Based User Interface

**User Story:** As a user, I want a spreadsheet-like interface for data entry, so that I can work efficiently with familiar patterns.

#### Acceptance Criteria

1. THE System SHALL display data in grid format with rows and columns
2. THE System SHALL support three cell types: readonly, editable, and auto-calculated
3. WHEN a cell is readonly, THE System SHALL display it with gray background and prevent editing
4. WHEN a cell is editable, THE System SHALL display it with white background and allow user input
5. WHEN a cell is auto-calculated, THE System SHALL display it with yellow background and update automatically
6. THE System SHALL support keyboard navigation with arrow keys, tab, and enter
7. THE System SHALL freeze column headers when scrolling vertically
8. THE System SHALL support virtual scrolling for large datasets
9. WHEN a cell value changes, THE System SHALL recalculate dependent cells immediately
10. THE System SHALL support dropdown selections for categorical fields
11. WHEN a cell contains invalid data, THE System SHALL display red border and error message
12. THE System SHALL support conditional formatting based on cell values

### Requirement 15: Data Validation

**User Story:** As a system architect, I want comprehensive data validation, so that data integrity is maintained throughout the system.

#### Acceptance Criteria

1. THE System SHALL validate all user inputs before saving to database
2. WHEN a required field is empty, THE System SHALL display validation error message
3. WHEN a numeric field receives non-numeric input, THE System SHALL display validation error
4. WHEN a date field receives invalid date format, THE System SHALL display validation error
5. THE System SHALL validate unique constraints for codes and identifiers
6. WHEN a foreign key reference is invalid, THE System SHALL prevent the operation and display error
7. THE System SHALL validate business rules such as sufficient stock before transfers
8. THE System SHALL validate that quantities are non-negative for inventory counts
9. THE System SHALL validate that prices are positive numbers
10. THE System SHALL display all validation errors in a user-friendly format

### Requirement 16: System Settings and Configuration

**User Story:** As an administrator, I want to configure system settings, so that I can customize the system behavior for business needs.

#### Acceptance Criteria

1. THE System SHALL store system settings with setting_key, setting_value, and setting_type
2. THE System SHALL support setting types: string, number, boolean, and json
3. THE System SHALL provide settings for variance thresholds (warning and critical levels)
4. THE System SHALL provide settings for reorder point defaults
5. THE System SHALL provide settings for shift variance tolerance
6. THE System SHALL allow administrators to update system settings
7. WHEN a setting is updated, THE System SHALL validate the new value against setting_type
8. THE System SHALL apply updated settings immediately without requiring system restart
9. THE System SHALL record who updated each setting and when
10. THE System SHALL provide default values for all settings

### Requirement 17: Performance and Scalability

**User Story:** As a system architect, I want the system to perform efficiently, so that users have a responsive experience even with large datasets.

#### Acceptance Criteria

1. THE System SHALL load dashboard page within 2 seconds
2. THE System SHALL load grid views with up to 1000 rows within 3 seconds
3. THE System SHALL implement virtual scrolling for grids with more than 100 rows
4. THE System SHALL cache frequently accessed data at the edge using Cloudflare Workers
5. THE System SHALL use database indexes on frequently queried columns
6. THE System SHALL implement pagination for list views with more than 50 items
7. THE System SHALL optimize database queries to minimize round trips
8. THE System SHALL implement optimistic UI updates for better perceived performance
9. THE System SHALL display loading indicators for operations taking more than 500ms
10. THE System SHALL handle concurrent updates using optimistic locking

### Requirement 18: Error Handling and Recovery

**User Story:** As a user, I want clear error messages and recovery options, so that I can resolve issues and continue working.

#### Acceptance Criteria

1. WHEN an error occurs, THE System SHALL display a user-friendly error message
2. THE System SHALL log detailed error information for debugging purposes
3. WHEN a network error occurs, THE System SHALL display retry option
4. WHEN a validation error occurs, THE System SHALL highlight the problematic fields
5. THE System SHALL implement error boundaries to prevent full application crashes
6. WHEN an unexpected error occurs, THE System SHALL display fallback UI with recovery options
7. THE System SHALL preserve user input when recoverable errors occur
8. THE System SHALL provide contextual help for common error scenarios
9. THE System SHALL send critical errors to monitoring service for alerting
10. THE System SHALL implement graceful degradation when optional features fail

### Requirement 19: Mobile Responsiveness

**User Story:** As a user, I want to access the system on mobile devices, so that I can perform essential tasks on the go.

#### Acceptance Criteria

1. THE System SHALL display correctly on screen sizes from 320px to 2560px width
2. THE System SHALL adapt grid layouts for mobile screens using responsive design
3. WHEN viewed on mobile, THE System SHALL display navigation menu as collapsible sidebar
4. THE System SHALL support touch gestures for mobile interactions
5. THE System SHALL optimize button and input sizes for touch targets (minimum 44x44px)
6. THE System SHALL prioritize essential features for mobile views
7. THE System SHALL load optimized assets for mobile devices to reduce bandwidth
8. THE System SHALL support offline mode for essential features using service workers
9. THE System SHALL display mobile-optimized forms with appropriate input types
10. THE System SHALL test compatibility with iOS Safari and Android Chrome browsers

### Requirement 20: Accessibility

**User Story:** As a user with disabilities, I want the system to be accessible, so that I can use it effectively with assistive technologies.

#### Acceptance Criteria

1. THE System SHALL provide ARIA labels for all interactive elements
2. THE System SHALL support keyboard navigation for all features
3. THE System SHALL maintain focus indicators visible during keyboard navigation
4. THE System SHALL provide sufficient color contrast ratios (minimum 4.5:1 for normal text)
5. THE System SHALL support screen readers for all content and interactions
6. THE System SHALL provide text alternatives for non-text content
7. THE System SHALL allow text resizing up to 200% without loss of functionality
8. THE System SHALL not rely solely on color to convey information
9. THE System SHALL provide skip navigation links for keyboard users
10. THE System SHALL comply with WCAG 2.1 Level AA standards

### Requirement 21: Visual Design System

**User Story:** As a user, I want a consistent and professional visual design, so that I can navigate the system easily and understand information at a glance.

#### Acceptance Criteria

1. THE System SHALL use a primary color palette with blue (#1E40AF) for primary actions and headers
2. THE System SHALL use semantic colors: green (#22C55E) for success, yellow (#FBBF24) for warnings, and red (#EF4444) for errors
3. THE System SHALL use light yellow background (#FEF3C7) for auto-calculated cells
4. THE System SHALL use light gray background (#F3F4F6) for read-only cells
5. THE System SHALL use Inter font family or system font stack for all text
6. THE System SHALL use text-2xl font-bold for page titles
7. THE System SHALL use text-xl font-semibold for section titles
8. THE System SHALL use text-sm font-medium uppercase for table headers
9. THE System SHALL support optional dark mode with dark background (#111827) and light text (#F3F4F6)
10. THE System SHALL provide a theme toggle button in the sidebar for dark mode

### Requirement 22: Layout Structure

**User Story:** As a user, I want a clear and organized layout, so that I can find features and navigate efficiently.

#### Acceptance Criteria

1. THE System SHALL display a fixed header at the top with logo, branch selector, current date, notifications, and user avatar
2. THE System SHALL display a fixed sidebar on the left with navigation menu
3. THE System SHALL display navigation items in sidebar with Lucide icons and text labels
4. THE System SHALL support collapsible sidebar on mobile devices
5. WHEN on mobile, THE System SHALL replace sidebar with bottom navigation bar
6. THE System SHALL display breadcrumbs at the top of main content area
7. THE System SHALL display page title below breadcrumbs
8. THE System SHALL display quick action buttons and filters below page title
9. THE System SHALL provide global search bar in header for products and documents
10. THE System SHALL display optional footer with system version and help links

### Requirement 23: Data Grid Component

**User Story:** As a user, I want spreadsheet-like data grids, so that I can work efficiently with familiar patterns.

#### Acceptance Criteria

1. THE System SHALL implement data grids using Tanstack Table library
2. THE System SHALL support virtual scrolling for grids with more than 50 rows
3. THE System SHALL support inline editing for editable cells
4. THE System SHALL freeze the first column (product name) when scrolling horizontally
5. THE System SHALL freeze header row when scrolling vertically
6. WHEN a cell is editable, THE System SHALL display white background and allow user input on click
7. WHEN a cell is read-only, THE System SHALL display gray background and prevent editing
8. WHEN a cell is auto-calculated, THE System SHALL display yellow background, italic text, and not-allowed cursor
9. THE System SHALL support keyboard navigation with arrow keys, tab, and enter within grids
10. THE System SHALL recalculate dependent cells immediately when a cell value changes
11. THE System SHALL support dropdown selections for categorical fields in grid cells
12. WHEN a cell contains invalid data, THE System SHALL display red border and error message

### Requirement 24: KPI Dashboard Cards

**User Story:** As a manager, I want visual KPI cards on the dashboard, so that I can quickly understand key metrics.

#### Acceptance Criteria

1. THE System SHALL display 4 to 6 KPI cards on the dashboard
2. THE System SHALL display KPI cards with icon, large number, title, and conditional color
3. THE System SHALL support animated counter effect when KPI values change
4. THE System SHALL display KPI cards for: Total Inventory Value, Daily Variance, Pending Approvals, Best Employees, and Tasks Due
5. THE System SHALL apply conditional colors to KPI cards based on thresholds
6. THE System SHALL display trend indicators (up/down arrows) on KPI cards when applicable
7. THE System SHALL make KPI cards clickable to navigate to detailed views
8. THE System SHALL display loading skeleton while KPI data is being fetched
9. THE System SHALL update KPI cards in real-time when underlying data changes
10. THE System SHALL display KPI cards in responsive grid layout

### Requirement 25: Activity Timeline

**User Story:** As a user, I want to see recent activity, so that I can stay informed about system changes.

#### Acceptance Criteria

1. THE System SHALL display activity timeline on the dashboard showing last 10 activities
2. THE System SHALL display each activity with user avatar, action description, and timestamp
3. THE System SHALL support activity types: inventory movement, document approval, sale, shift closure, and task completion
4. THE System SHALL display activities in reverse chronological order (newest first)
5. THE System SHALL use relative time format for recent activities (e.g., "2 minutes ago")
6. THE System SHALL use absolute time format for older activities (e.g., "Jan 15, 2026 at 3:30 PM")
7. THE System SHALL make activity items clickable to navigate to related records
8. THE System SHALL support infinite scroll or pagination for loading more activities
9. THE System SHALL allow filtering activities by type and user
10. THE System SHALL allow exporting activity timeline to CSV

### Requirement 26: Button Components

**User Story:** As a user, I want clear and consistent buttons, so that I can understand available actions.

#### Acceptance Criteria

1. THE System SHALL use primary blue buttons for main actions (Save, Submit, Approve)
2. THE System SHALL use secondary gray buttons for cancel actions
3. THE System SHALL use destructive red buttons for delete or reject actions
4. THE System SHALL use success green buttons for completion actions
5. THE System SHALL display loading spinner inside button when action is in progress
6. THE System SHALL disable button and show loading state during async operations
7. THE System SHALL provide minimum touch target size of 48x48 pixels for mobile
8. THE System SHALL display button icons from Lucide React library
9. THE System SHALL support button variants: default, outline, ghost, and link
10. THE System SHALL display tooltips on hover for icon-only buttons

### Requirement 27: Toast Notifications

**User Story:** As a user, I want non-intrusive notifications, so that I can be informed of actions without disrupting my work.

#### Acceptance Criteria

1. THE System SHALL display toast notifications in the top-right corner
2. THE System SHALL use green background for success toasts
3. THE System SHALL use red background for error toasts
4. THE System SHALL use blue background for info toasts
5. THE System SHALL use yellow background for warning toasts
6. THE System SHALL auto-dismiss toasts after 5 seconds
7. THE System SHALL allow users to manually dismiss toasts by clicking close button
8. THE System SHALL stack multiple toasts vertically
9. THE System SHALL display toast with icon, title, and optional description
10. THE System SHALL support action buttons within toasts for undo or retry operations

### Requirement 28: Modal and Slide-over Components

**User Story:** As a user, I want focused dialogs for complex actions, so that I can complete multi-step processes without losing context.

#### Acceptance Criteria

1. THE System SHALL display modals centered on screen with overlay background
2. THE System SHALL display slide-overs from the right side of screen
3. THE System SHALL use modals for confirmation dialogs and alerts
4. THE System SHALL use slide-overs for wizards and detailed forms
5. WHEN a modal or slide-over is open, THE System SHALL prevent interaction with background content
6. THE System SHALL allow closing modals by clicking overlay, pressing Escape, or clicking close button
7. THE System SHALL trap keyboard focus within open modals and slide-overs
8. THE System SHALL support multi-step wizards with progress indicator in slide-overs
9. THE System SHALL display loading state in modals during async operations
10. THE System SHALL restore focus to trigger element when modal closes

### Requirement 29: Conditional Visual Formatting

**User Story:** As a user, I want visual indicators for important conditions, so that I can quickly identify issues and take action.

#### Acceptance Criteria

1. WHEN variance exceeds 5%, THE System SHALL display cell with red background and red border
2. WHEN variance is between 2% and 5%, THE System SHALL display cell with orange background
3. WHEN variance is less than 2%, THE System SHALL display cell with light green background
4. WHEN product stock is below reorder point, THE System SHALL display red "Low Stock" badge
5. WHEN mandatory notes are missing, THE System SHALL display red border and shake animation on notes field
6. WHEN a field is auto-calculated, THE System SHALL display yellow background, italic text, and not-allowed cursor
7. WHEN a document is pending approval, THE System SHALL display yellow status badge
8. WHEN a document is approved, THE System SHALL display green status badge
9. WHEN a shift has cash variance, THE System SHALL highlight variance amount in red
10. WHEN a task is overdue, THE System SHALL display red overdue badge

### Requirement 30: Contextual Hints and Help

**User Story:** As a user, I want contextual help, so that I can understand features without external documentation.

#### Acceptance Criteria

1. THE System SHALL display question mark icon next to complex fields
2. WHEN user hovers over or focuses on question mark icon, THE System SHALL display tooltip with explanation
3. THE System SHALL provide optional guided tour for first-time users
4. THE System SHALL allow users to enable or disable guided tour in settings
5. THE System SHALL display contextual hints based on user role and permissions
6. THE System SHALL display inline validation messages below form fields
7. THE System SHALL provide help links in footer for detailed documentation
8. THE System SHALL display empty state messages with helpful actions when lists are empty
9. THE System SHALL provide search functionality in help documentation
10. THE System SHALL track which hints user has seen to avoid repetition

### Requirement 31: Floating Action Button (Mobile)

**User Story:** As a mobile user, I want quick access to primary actions, so that I can perform common tasks efficiently.

#### Acceptance Criteria

1. WHEN on mobile device, THE System SHALL display floating action button (FAB) in bottom-right corner
2. THE System SHALL display FAB with primary action icon (plus sign for create actions)
3. WHEN FAB is tapped, THE System SHALL display menu of quick actions
4. THE System SHALL support quick actions: Daily Inventory, Cash Closure, New Document, New Sale
5. THE System SHALL animate FAB menu expansion with smooth transition
6. THE System SHALL close FAB menu when user taps outside or selects an action
7. THE System SHALL position FAB above bottom navigation bar on mobile
8. THE System SHALL use primary color for FAB background
9. THE System SHALL display FAB with elevation shadow for visual prominence
10. THE System SHALL hide FAB when user scrolls down and show when scrolling up

### Requirement 32: Responsive Card Layout (Mobile)

**User Story:** As a mobile user, I want data displayed in card format, so that I can view information comfortably on small screens.

#### Acceptance Criteria

1. WHEN on mobile device, THE System SHALL convert grid rows to vertical cards
2. THE System SHALL display each card with product name as header
3. THE System SHALL display field labels and values in card body
4. THE System SHALL support swipe gestures on cards for edit and delete actions
5. THE System SHALL display action buttons at bottom of each card
6. THE System SHALL use card shadows for visual separation
7. THE System SHALL support pull-to-refresh gesture for reloading card lists
8. THE System SHALL display loading skeleton cards while data is fetching
9. THE System SHALL support infinite scroll for loading more cards
10. THE System SHALL maintain card state when switching between apps

### Requirement 33: Export Functionality

**User Story:** As a user, I want to export data, so that I can analyze it externally or share with stakeholders.

#### Acceptance Criteria

1. THE System SHALL provide export buttons for Excel and PDF formats
2. THE System SHALL display export buttons prominently in top-right of data views
3. THE System SHALL use recognizable icons for Excel (green spreadsheet) and PDF (red document)
4. WHEN user clicks export button, THE System SHALL generate file with current filtered data
5. THE System SHALL include column headers and formatting in exported files
6. THE System SHALL apply conditional formatting colors in Excel exports
7. THE System SHALL generate PDF exports with company logo and report metadata
8. THE System SHALL display progress indicator during export generation
9. THE System SHALL automatically download generated file to user's device
10. THE System SHALL allow users to customize export filename before download

### Requirement 34: Charts and Visualizations

**User Story:** As a manager, I want visual charts, so that I can understand trends and patterns in data.

#### Acceptance Criteria

1. THE System SHALL implement charts using Recharts library
2. THE System SHALL support chart types: line, bar, pie, and area
3. THE System SHALL display charts with responsive sizing
4. THE System SHALL use consistent color palette from design system in charts
5. THE System SHALL display chart legends with clickable items to toggle series visibility
6. THE System SHALL display tooltips on hover showing exact values
7. THE System SHALL support zooming and panning for time-series charts
8. THE System SHALL display loading skeleton while chart data is being fetched
9. THE System SHALL display empty state message when no data is available for chart
10. THE System SHALL allow exporting charts as PNG images

### Requirement 35: Form Wizard Component

**User Story:** As a user, I want guided multi-step forms, so that I can complete complex processes without confusion.

#### Acceptance Criteria

1. THE System SHALL display wizard forms with step indicator at top
2. THE System SHALL highlight current step in step indicator
3. THE System SHALL display completed steps with checkmark icon
4. THE System SHALL validate current step before allowing navigation to next step
5. THE System SHALL display "Next" button to advance to next step
6. THE System SHALL display "Back" button to return to previous step
7. THE System SHALL display "Submit" button on final step
8. THE System SHALL preserve form data when navigating between steps
9. THE System SHALL display summary of all entered data on final review step
10. THE System SHALL allow editing previous steps from review step

### Requirement 36: Search and Filter Components

**User Story:** As a user, I want to search and filter data, so that I can find specific information quickly.

#### Acceptance Criteria

1. THE System SHALL provide search input with magnifying glass icon
2. THE System SHALL display search results as user types (debounced by 300ms)
3. THE System SHALL highlight matching text in search results
4. THE System SHALL support advanced filters with multiple criteria
5. THE System SHALL display active filters as removable chips
6. THE System SHALL allow saving filter presets for reuse
7. THE System SHALL display filter count badge when filters are active
8. THE System SHALL support date range picker for date filters
9. THE System SHALL support multi-select dropdown for categorical filters
10. THE System SHALL clear all filters with single "Clear Filters" button

### Requirement 37: Loading States and Skeletons

**User Story:** As a user, I want clear loading indicators, so that I know the system is working and not frozen.

#### Acceptance Criteria

1. THE System SHALL display loading spinner for operations taking more than 500ms
2. THE System SHALL display skeleton screens for initial page loads
3. THE System SHALL match skeleton layout to actual content layout
4. THE System SHALL animate skeleton screens with shimmer effect
5. THE System SHALL display progress bar for long-running operations with known duration
6. THE System SHALL display loading overlay with spinner for modal operations
7. THE System SHALL disable interactive elements during loading to prevent duplicate actions
8. THE System SHALL display loading text describing current operation
9. THE System SHALL provide cancel button for cancellable long-running operations
10. THE System SHALL remove loading indicators immediately when operation completes

### Requirement 38: Empty States

**User Story:** As a user, I want helpful empty states, so that I understand why no data is shown and what actions I can take.

#### Acceptance Criteria

1. WHEN a list or grid has no data, THE System SHALL display empty state message
2. THE System SHALL display relevant icon in empty state
3. THE System SHALL display descriptive text explaining why no data is shown
4. THE System SHALL display primary action button in empty state to create first item
5. THE System SHALL display helpful tips or suggestions in empty state
6. THE System SHALL use different empty states for "no data yet" vs "no results found"
7. WHEN filters produce no results, THE System SHALL suggest clearing filters
8. THE System SHALL display illustration or graphic in empty states for visual appeal
9. THE System SHALL maintain consistent empty state design across all modules
10. THE System SHALL allow dismissing empty state hints after first view

### Requirement 39: Notification Center

**User Story:** As a user, I want a centralized notification center, so that I can review all notifications in one place.

#### Acceptance Criteria

1. THE System SHALL display notification bell icon in header with unread count badge
2. WHEN user clicks notification bell, THE System SHALL display dropdown with recent notifications
3. THE System SHALL display notifications with icon, title, message, and timestamp
4. THE System SHALL group notifications by type (approvals, alerts, tasks)
5. THE System SHALL display unread notifications with highlighted background
6. WHEN user clicks a notification, THE System SHALL mark it as read and navigate to related item
7. THE System SHALL provide "Mark all as read" button in notification dropdown
8. THE System SHALL display "View all notifications" link at bottom of dropdown
9. THE System SHALL support notification preferences in user settings
10. THE System SHALL limit dropdown to 10 most recent notifications

### Requirement 40: Progressive Disclosure

**User Story:** As a user, I want to see details on demand, so that I can focus on essential information without clutter.

#### Acceptance Criteria

1. THE System SHALL display summary information by default in list views
2. THE System SHALL provide expand/collapse controls for additional details
3. WHEN user expands a row, THE System SHALL display detailed information inline
4. THE System SHALL support expandable sections in forms for advanced options
5. THE System SHALL remember user's expand/collapse preferences per session
6. THE System SHALL use chevron icons to indicate expandable content
7. THE System SHALL animate expand/collapse transitions smoothly
8. THE System SHALL support "Expand all" and "Collapse all" actions for lists
9. THE System SHALL display essential fields first and optional fields in expandable sections
10. THE System SHALL maintain scroll position when expanding or collapsing content
