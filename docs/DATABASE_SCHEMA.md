# 📚 Database Schema Documentation

This document provides a detailed overview of the database schema defined in `worker/src/db/schema.ts`.

> **Last Verified:** 2026-01-26
> **Status:** Synced with `schema.ts` and `migrations/0005_operational_factory_updates.sql`

It is reused from the main application to ensure consistency between the Worker API and the main application.

---

## 📦 Core Tables

### 🏪 `branches`
*Stores restaurant branch information*

| Column | Type | Constraints | Description |
|---|---|---|---|
| `id` | `text` | PRIMARY KEY | Unique identifier (UUID) |
| `code` | `text` | NOT NULL, UNIQUE | Unique code for the branch |
| `name` | `text` | NOT NULL | Name of the branch |
| `status` | `text` | NOT NULL, DEFAULT 'active' | Status of the branch (`active`, `inactive`) |
| `created_at` | `text` | NOT NULL, DEFAULT (current time) | Timestamp of creation |
| `updated_at` | `text` | NOT NULL, DEFAULT (current time) | Timestamp of last update |

### 👤 `users`
*Stores user information synced from Clerk*

| Column | Type | Constraints | Description |
|---|---|---|---|
| `id` | `text` | PRIMARY KEY | Unique identifier (UUID) |
| `clerk_id` | `text` | NOT NULL, UNIQUE | ID from Clerk authentication service |
| `email` | `text` | NOT NULL, UNIQUE | User's email address |
| `full_name` | `text` | NOT NULL | User's full name |
| `role` | `text` | NOT NULL | User's role (`Admin`, `Manager`, `OperationsManager`, `FinanceManager`, `HRManager`, `Cashier`, `Staff`) |
| `branch_id` | `text` | FOREIGN KEY (`branches.id`) | The branch the user belongs to |
| `hourly_rate` | `real` | NOT NULL, DEFAULT 0 | Hourly rate for the user |
| `active` | `integer` | NOT NULL, DEFAULT true | Whether the user is active |
| `created_at` | `text` | NOT NULL, DEFAULT (current time) | Timestamp of creation |
| `updated_at` | `text` | NOT NULL, DEFAULT (current time) | Timestamp of last update |

### 🏷️ `categories`
*Stores product categories with hierarchical support*

| Column | Type | Constraints | Description |
|---|---|---|---|
| `id` | `text` | PRIMARY KEY | Unique identifier (UUID) |
| `name` | `text` | NOT NULL | Name of the category |
| `parent_id`| `text` | FOREIGN KEY (`categories.id`) | Self-referencing key for sub-categories |
| `active` | `integer` | NOT NULL, DEFAULT true | Whether the category is active |
| `created_at` | `text` | NOT NULL, DEFAULT (current time) | Timestamp of creation |
| `updated_at` | `text` | NOT NULL, DEFAULT (current time) | Timestamp of last update |

### 📦 `products`
*Stores product catalog information*

| Column | Type | Constraints | Description |
|---|---|---|---|
| `id` | `text` | PRIMARY KEY | Unique identifier (UUID) |
| `code` | `text` | NOT NULL, UNIQUE | Unique code for the product |
| `name` | `text` | NOT NULL | Name of the product |
| `category_id`| `text` | FOREIGN KEY (`categories.id`) | The category the product belongs to |
| `product_type`| `text` | NOT NULL, DEFAULT 'physical' | Type of product (`physical`, `service`, `composite`) |
| `unit` | `text` | NOT NULL | Unit of measure |
| `cost_price`| `real` | NOT NULL, DEFAULT 0 | The cost price of the product |
| `selling_price`| `real`| NOT NULL, DEFAULT 0 | The selling price of the product |
| `reorder_point`| `real`| DEFAULT 0 | Reorder point for inventory |
| `tracking_method`| `text`| NOT NULL, DEFAULT 'perpetual' | Inventory tracking method (`perpetual`, `periodic`) |
| `active` | `integer` | NOT NULL, DEFAULT true | Whether the product is active |
| `created_at` | `text` | NOT NULL, DEFAULT (current time) | Timestamp of creation |
| `updated_at` | `text` | NOT NULL, DEFAULT (current time) | Timestamp of last update |

### 🚚 `inventoryMovements`
*Single Source of Truth for inventory changes*

| Column | Type | Constraints | Description |
|---|---|---|---|
| `id` | `text` | PRIMARY KEY | Unique identifier (UUID) |
| `product_id` | `text` | NOT NULL, FOREIGN KEY (`products.id`) | The product being moved |
| `branch_id` | `text` | NOT NULL, FOREIGN KEY (`branches.id`) | The branch where the movement occurred |
| `movement_type`| `text` | NOT NULL | Type of movement (`purchase`, `sale`, `transfer_in`, `transfer_out`, `return`, `waste`, `adjustment`, `opening_balance`) |
| `quantity` | `real` | NOT NULL | The quantity moved |
| `reference_type`| `text`| | Type of the reference document |
| `reference_id`| `text`| | ID of the reference document |
| `created_by` | `text` | NOT NULL, FOREIGN KEY (`users.id`) | User who recorded the movement |
| `notes` | `text` | | Additional notes |
| `running_balance` | `real` | | **(Mig 004)** Running balance after movement |
| `cost_impact` | `real` | | **(Mig 004)** Cost impact of the movement |
| `date_bucket_day` | `text` | | **(Mig 004)** Analytics bucket (YYYY-MM-DD) |
| `date_bucket_month` | `text` | | **(Mig 004)** Analytics bucket (YYYY-MM-01) |
| `created_at` | `text` | NOT NULL, DEFAULT (current time) | Timestamp of creation |
**Indexes:** `idx_inventory_movements_product_branch`, `idx_inventory_movements_created_at`, `idx_inventory_movements_product_id`, `idx_inventory_movements_branch_id`

---

## ⚙️ Operational Tables

### ⏱️ `shifts`
*Stores shift information for cashiers*

| Column | Type | Constraints | Description |
|---|---|---|---|
| `id` | `text` | PRIMARY KEY | Unique identifier (UUID) |
| `branch_id` | `text` | NOT NULL, FOREIGN KEY (`branches.id`) | The branch where the shift occurred |
| `user_id` | `text` | NOT NULL | User who opened the shift |
| `open_time` | `text` | NOT NULL, DEFAULT (current time) | Time the shift was opened |
| `close_time`| `text` | | Time the shift was closed |
| `status` | `text` | NOT NULL, DEFAULT 'open' | Status of the shift (`open`, `closed`, `locked`) |
| `opening_balance` | `real`| NOT NULL | Cash balance at the start of the shift |
| `closing_balance` | `real`| | Cash balance at the end of the shift |
| `notes` | `text` | | Notes about the shift |
| `operational_date` | `text` | | **(Mig 005)** Logical business date for the shift |
| `total_sales` | `real` | DEFAULT 0 | **(Mig 004)** Analytics: Total sales |
| `total_expenses` | `real` | DEFAULT 0 | **(Mig 004)** Analytics: Total expenses |
| `net_cash` | `real` | DEFAULT 0 | **(Mig 004)** Analytics: Net cash |
| `date_bucket_day` | `text` | | **(Mig 004)** Analytics bucket |
| `date_bucket_month` | `text` | | **(Mig 004)** Analytics bucket |
| `created_at` | `text` | NOT NULL, DEFAULT (current time) | Timestamp of creation |
| `updated_at` | `text` | NOT NULL, DEFAULT (current time) | Timestamp of last update |

### 🛒 `sales`
*Stores sales transaction information*

| Column | Type | Constraints | Description |
|---|---|---|---|
| `id` | `text` | PRIMARY KEY | Unique identifier (UUID) |
| `sale_number`| `text` | NOT NULL, UNIQUE | Unique number for the sale |
| `sale_date`| `text` | NOT NULL | Date of the sale |
| `branch_id` | `text` | NOT NULL, FOREIGN KEY (`branches.id`) | Branch where the sale occurred |
| `cashier_id` | `text` | NOT NULL, FOREIGN KEY (`users.id`) | Cashier who processed the sale |
| `shift_id` | `text` | NOT NULL, FOREIGN KEY (`shifts.id`) | Shift during which the sale occurred |
| `customer_name`| `text`| | Name of the customer |
| `payment_method`| `text`| NOT NULL | Payment method (`cash`, `card`, `mixed`) |
| `cash_amount`| `real` | NOT NULL, DEFAULT 0 | Amount paid in cash |
| `card_amount`| `real` | NOT NULL, DEFAULT 0 | Amount paid by card |
| `total_amount`| `real` | NOT NULL | Total amount of the sale |
| `subtotal` | `real` | DEFAULT 0 | **(Mig 004)** distinct from total incl tax/discount |
| `discount_amount` | `real` | DEFAULT 0 | **(Mig 004)** Discount amount |
| `profit` | `real` | DEFAULT 0 | **(Mig 004)** Gross profit |
| `date_bucket_day` | `text` | | **(Mig 004)** Analytics bucket |
| `date_bucket_month` | `text` | | **(Mig 004)** Analytics bucket |
| `notes` | `text` | | Notes about the sale |
| `created_at` | `text` | NOT NULL, DEFAULT (current time) | Timestamp of creation |

### 🧾 `saleItems`
*Stores individual items within a sale*

| Column | Type | Constraints | Description |
|---|---|---|---|
| `id` | `text` | PRIMARY KEY | Unique identifier (UUID) |
| `sale_id` | `text` | NOT NULL, FOREIGN KEY (`sales.id`) | The sale this item belongs to |
| `product_id` | `text` | NOT NULL, FOREIGN KEY (`products.id`) | The product sold |
| `quantity` | `real` | NOT NULL | Quantity of the product sold |
| `unit_price`| `real` | NOT NULL | Price per unit |
| `total_price`| `real` | NOT NULL | Total price for this line item |
| `created_at` | `text` | NOT NULL, DEFAULT (current time) | Timestamp of creation |

### 💸 `shiftExpenses`
*Stores expenses recorded during a shift*

| Column | Type | Constraints | Description |
|---|---|---|---|
| `id` | `text` | PRIMARY KEY | Unique identifier (UUID) |
| `shift_id` | `text` | NOT NULL, FOREIGN KEY (`shifts.id`) | The shift during which the expense occurred |
| `amount` | `real` | NOT NULL | Amount of the expense |
| `category` | `text` | NOT NULL | Category of the expense |
| `notes` | `text` | NOT NULL | Notes about the expense |
| `created_at` | `text` | NOT NULL, DEFAULT (current time) | Timestamp of creation |

### 📅 `inventoryDailySnapshots`
*Stores daily inventory counts and variances*

| Column | Type | Constraints | Description |
|---|---|---|---|
| `id` | `text` | PRIMARY KEY | Unique identifier (UUID) |
| `snapshot_date` | `text` | NOT NULL | The date of the snapshot |
| `product_id` | `text` | NOT NULL, FOREIGN KEY (`products.id`) | The product being snapshotted |
| `branch_id` | `text` | NOT NULL, FOREIGN KEY (`branches.id`) | The branch for the snapshot |
| `morning_count`| `real` | NOT NULL | Inventory count in the morning |
| `shift_handover`|`real` | NOT NULL | Inventory count at shift handover |
| `evening_count`| `real` | NOT NULL | Inventory count in the evening |
| `sales_reported`|`real` | NOT NULL | Sales reported for the day |
| `expected_closing`|`real`| NOT NULL | Expected closing inventory |
| `variance` | `real` | NOT NULL | Variance between expected and actual closing |
| `variance_percentage`|`real`| NOT NULL | Variance as a percentage |
| `actual_closing` | `real` | | **(Mig 004)** Actual closing count entered |
| `date_bucket_day` | `text` | | **(Mig 004)** Analytics bucket |
| `date_bucket_month` | `text` | | **(Mig 004)** Analytics bucket |
| `notes` | `text` | | Notes about the snapshot |
| `status` | `text` | NOT NULL, DEFAULT 'draft' | Status of the snapshot (`draft`, `approved`, `locked`) |
| `created_by` | `text` | NOT NULL, FOREIGN KEY (`users.id`) | User who created the snapshot |
| `approved_by`| `text` | FOREIGN KEY (`users.id`) | User who approved the snapshot |
| `approved_at`| `text` | | Timestamp of approval |
| `created_at` | `text` | NOT NULL, DEFAULT (current time) | Timestamp of creation |
| `updated_at` | `text` | NOT NULL, DEFAULT (current time) | Timestamp of last update |
**Indexes:** `idx_unique_snapshot`

### 📄 `documents`
*Stores various business documents like transfers and returns*

| Column | Type | Constraints | Description |
|---|---|---|---|
| `id` | `text` | PRIMARY KEY | Unique identifier (UUID) |
| `document_type`| `text` | NOT NULL | Type of document (`transfer`, `return`, `waste`, `invoice`, `receipt`, `factory_request`, `warehouse_request`, `other`) |
| `document_number`|`text` | NOT NULL, UNIQUE | Unique number for the document |
| `document_date`| `text` | NOT NULL | Date of the document |
| `branch_id` | `text` | NOT NULL, FOREIGN KEY (`branches.id`) | The origin branch |
| `destination_branch_id`| `text` | FOREIGN KEY (`branches.id`) | The destination branch (for transfers) |
| `status` | `text` | NOT NULL, DEFAULT 'draft' | Status (`draft`, `pending`, `approved`, `posted`, `locked`) |
| `fulfillment_status`| `text`| DEFAULT 'pending' | Fulfillment status (`pending`, `partial`, `fulfilled`, `disputed`) |
| `total_amount`| `real` | NOT NULL, DEFAULT 0 | Total amount of the document |
| `notes` | `text` | | Notes about the document |
| `created_by` | `text` | NOT NULL, FOREIGN KEY (`users.id`) | User who created the document |
| `approved_by`| `text` | FOREIGN KEY (`users.id`) | User who approved the document |
| `approved_at`| `text` | | Timestamp of approval |
| `posted_at`| `text` | | Timestamp when posted |
| `created_at` | `text` | NOT NULL, DEFAULT (current time) | Timestamp of creation |
| `updated_at` | `text` | NOT NULL, DEFAULT (current time) | Timestamp of last update |

### 📝 `documentItems`
*Stores line items for documents*

| Column | Type | Constraints | Description |
|---|---|---|---|
| `id` | `text` | PRIMARY KEY | Unique identifier (UUID) |
| `document_id` | `text` | NOT NULL, FOREIGN KEY (`documents.id`) | The document this item belongs to |
| `product_id` | `text` | NOT NULL, FOREIGN KEY (`products.id`) | The product on this line |
| `quantity` | `real` | NOT NULL | Quantity of the product |
| `requested_quantity`| `real`| | Original requested quantity |
| `accepted_quantity`| `real`| | Fulfilled quantity |
| `rejection_reason`| `text`| | Reason for rejection if any |
| `unit_price`| `real` | NOT NULL | Price per unit |
| `total_price`| `real` | NOT NULL | Total price for this line |
| `notes` | `text` | | Notes for this line item |

---

## 👔 Management Tables

### 🕰️ `attendance`
*Stores employee attendance records*

| Column | Type | Constraints | Description |
|---|---|---|---|
| `id` | `text` | PRIMARY KEY | Unique identifier (UUID) |
| `user_id` | `text` | NOT NULL, FOREIGN KEY (`users.id`) | The user whose attendance is recorded |
| `branch_id` | `text` | NOT NULL, FOREIGN KEY (`branches.id`) | The branch where attendance was recorded |
| `attendance_date`| `text`| NOT NULL | The date of attendance |
| `check_in_time`| `text`| NOT NULL | Time the user checked in |
| `check_out_time`| `text`| | Time the user checked out |
| `work_hours` | `real` | | Total work hours |
| `status` | `text` | NOT NULL | Attendance status (`present`, `absent`, `late`, `half_day`) |
| `notes` | `text` | | User's notes |
| `manager_notes`| `text`| | Manager's notes |
| `penalty_status`| `text`| DEFAULT 'none' | Penalty status (`none`, `warning`, `deduction`) |
| `penalty_amount`| `real`| | Penalty amount if any |
| `reviewed_by`| `text` | FOREIGN KEY (`users.id`) | User who reviewed the record |
| `created_by` | `text` | NOT NULL, FOREIGN KEY (`users.id`) | User who created the record |
| `created_at` | `text` | NOT NULL, DEFAULT (current time) | Timestamp of creation |
| `updated_at` | `text` | NOT NULL, DEFAULT (current time) | Timestamp of last update |
**Indexes:** `idx_unique_attendance`

### 🙏 `attendanceRequests`
*Stores employee requests for attendance exemptions*

| Column | Type | Constraints | Description |
|---|---|---|---|
| `id` | `text` | PRIMARY KEY | Unique identifier (UUID) |
| `user_id` | `text` | NOT NULL, FOREIGN KEY (`users.id`) | The user making the request |
| `branch_id` | `text` | NOT NULL, FOREIGN KEY (`branches.id`) | The branch for the request |
| `type` | `text` | NOT NULL | Type of request (`late_entry`, `early_exit`, `leave`, `remote_work`, `other`) |
| `request_date`| `text`| NOT NULL | The effective date of the request |
| `reason` | `text` | NOT NULL | Reason for the request |
| `status` | `text` | NOT NULL, DEFAULT 'pending' | Status (`pending`, `approved`, `rejected`) |
| `manager_notes`| `text`| | Manager's notes |
| `reviewed_by`| `text` | FOREIGN KEY (`users.id`) | User who reviewed the request |
| `created_at` | `text` | NOT NULL, DEFAULT (current time) | Timestamp of creation |
| `updated_at` | `text` | NOT NULL, DEFAULT (current time) | Timestamp of last update |
**Indexes:** `idx_att_req_user_date`

### 📅 `employeeSchedules`
*Stores weekly schedule templates for employees*

| Column | Type | Constraints | Description |
|---|---|---|---|
| `id` | `text` | PRIMARY KEY | Unique identifier (UUID) |
| `user_id` | `text` | NOT NULL, FOREIGN KEY (`users.id`) | The user for this schedule |
| `branch_id` | `text` | NOT NULL, FOREIGN KEY (`branches.id`) | The branch for this schedule |
| `day_of_week`| `integer`| NOT NULL | 0-6 (Sunday-Saturday) |
| `shift_type`| `text` | NOT NULL | Type of shift (`morning`, `evening`, `between`, `off`) |
| `start_time`| `text` | | Start time (HH:MM) |
| `end_time` | `text` | | End time (HH:MM) |
| `is_off` | `integer`| NOT NULL, DEFAULT false | Whether this is a day off |
| `created_at` | `text` | NOT NULL, DEFAULT (current time) | Timestamp of creation |
| `updated_at` | `text` | NOT NULL, DEFAULT (current time) | Timestamp of last update |
**Indexes:** `idx_employee_schedules_user_day`

### ✅ `tasks`
*Stores tasks assigned to users*

| Column | Type | Constraints | Description |
|---|---|---|---|
| `id` | `text` | PRIMARY KEY | Unique identifier (UUID) |
| `group_id` | `text` | | Link for shared tasks across branches |
| `title` | `text` | NOT NULL | Title of the task |
| `description`| `text` | | Description of the task |
| `assigned_to`| `text` | NOT NULL, FOREIGN KEY (`users.id`) | User the task is assigned to |
| `branch_id` | `text` | NOT NULL, FOREIGN KEY (`branches.id`) | The branch for the task |
| `status` | `text` | NOT NULL, DEFAULT 'pending' | Status (`pending`, `in_progress`, `completed`, `cancelled`) |
| `priority` | `text` | NOT NULL, DEFAULT 'medium' | Priority (`low`, `medium`, `high`, `urgent`) |
| `due_date` | `text` | NOT NULL | Due date for the task |
| `completed_at`| `text` | | Timestamp when completed |
| `notes` | `text` | | Notes about the task |
| `created_by` | `text` | NOT NULL, FOREIGN KEY (`users.id`) | User who created the task |
| `created_at` | `text` | NOT NULL, DEFAULT (current time) | Timestamp of creation |
| `updated_at` | `text` | NOT NULL, DEFAULT (current time) | Timestamp of last update |

---

## 💼 HR / Payroll Tables

### 📋 `taskDefinitions`
*Stores definitions for employee tasks used in payroll*

| Column | Type | Constraints | Description |
|---|---|---|---|
| `id` | `text` | PRIMARY KEY | Unique identifier (UUID) |
| `name` | `text` | NOT NULL | Name of the task |
| `description`| `text` | | Description of the task |
| `default_rate`| `real`| NOT NULL, DEFAULT 0 | Default rate for this task |
| `active` | `integer`| NOT NULL, DEFAULT true | Whether the definition is active |
| `created_at` | `text` | NOT NULL, DEFAULT (current time) | Timestamp of creation |
| `updated_at` | `text` | NOT NULL, DEFAULT (current time) | Timestamp of last update |

### 📤 `employeeTaskEntries`
*Stores entries of tasks completed by employees for payroll/productivity*

| Column | Type | Constraints | Description |
|---|---|---|---|
| `id` | `text` | PRIMARY KEY | Unique identifier (UUID) |
| `employee_id` | `text` | NOT NULL, FOREIGN KEY (`users.id`) | The employee who completed the task |
| `task_definition_id`| `text` | NOT NULL, FOREIGN KEY (`taskDefinitions.id`)| The task that was completed |
| `task_value` | `real` | NOT NULL | The value/quantity of the task performed |
| `rate` | `real` | NOT NULL | The rate at which the task was paid |
| `points` | `real` | NOT NULL | Points awarded for the task |
| `branch_id` | `text` | NOT NULL, FOREIGN KEY (`branches.id`) | The branch where the task was performed |
| `timestamp` | `text` | NOT NULL | Timestamp of task completion |
| `created_by` | `text` | NOT NULL, FOREIGN KEY (`users.id`) | User who created the entry |
| `created_at` | `text` | NOT NULL, DEFAULT (current time) | Timestamp of creation |

### 💰 `payrollRuns`
*Stores payroll run information*

| Column | Type | Constraints | Description |
|---|---|---|---|
| `id` | `text` | PRIMARY KEY | Unique identifier (UUID) |
| `start_date`| `text` | NOT NULL | Start date of the payroll period |
| `end_date` | `text` | NOT NULL | End date of the payroll period |
| `run_date` | `text` | NOT NULL | Date the payroll was run |
| `status` | `text` | NOT NULL, DEFAULT 'draft' | Status of the payroll run (`draft`, `locked`, `paid`) |
| `created_by` | `text` | NOT NULL, FOREIGN KEY (`users.id`) | User who created the payroll run |
| `created_at` | `text` | NOT NULL, DEFAULT (current time) | Timestamp of creation |

### ⭐ `userPoints`
*Stores points awarded to users*

| Column | Type | Constraints | Description |
|---|---|---|---|
| `id` | `text` | PRIMARY KEY | Unique identifier (UUID) |
| `user_id` | `text` | NOT NULL, FOREIGN KEY (`users.id`) | User who received the points |
| `points` | `integer`| NOT NULL | Number of points |
| `source` | `text` | NOT NULL | Source of the points (e.g., 'task_completion', 'performance_bonus') |
| `related_entity_id`| `text`| | ID of the related entity (e.g., task ID) |
| `created_at` | `text` | NOT NULL, DEFAULT (current time) | Timestamp of creation |

---

## ⚙️ System & Audit Tables

### 🔔 `notifications`
*Stores system notifications for users*

| Column | Type | Constraints | Description |
|---|---|---|---|
| `id` | `text` | PRIMARY KEY | Unique identifier (UUID) |
| `user_id` | `text` | NOT NULL, FOREIGN KEY (`users.id`) | User to be notified |
| `notification_type`| `text` | NOT NULL | Type of notification (`approval_required`, `variance_alert`, `low_stock`, `task_assigned`, `shift_variance`) |
| `title` | `text` | NOT NULL | Title of the notification |
| `message` | `text` | NOT NULL | Message body |
| `related_entity_type`| `text` | | Type of the related entity |
| `related_entity_id`| `text` | | ID of the related entity |
| `is_read` | `integer`| NOT NULL, DEFAULT false | Whether the notification has been read |
| `read_at` | `text` | | Timestamp when read |
| `created_at` | `text` | NOT NULL, DEFAULT (current time) | Timestamp of creation |
**Indexes:** `idx_notifications_user_read`

### 👁️ `auditLogs`
*Stores logs of actions performed in the system*

| Column | Type | Constraints | Description |
|---|---|---|---|
| `id` | `text` | PRIMARY KEY | Unique identifier (UUID) |
| `user_id` | `text` | NOT NULL, FOREIGN KEY (`users.id`) | User who performed the action |
| `action` | `text` | NOT NULL | The action performed (`create`, `update`, `delete`, `approve`, `post`) |
| `entity_type`| `text` | NOT NULL | The type of entity that was changed |
| `entity_id`| `text` | NOT NULL | The ID of the entity that was changed |
| `changes` | `text` | NOT NULL | A description or JSON of the changes |
| `ip_address`| `text` | NOT NULL | IP address of the user |
| `created_at` | `text` | NOT NULL, DEFAULT (current time) | Timestamp of creation |
**Indexes:** `idx_audit_logs_entity`, `idx_audit_logs_user`

### 🔧 `systemSettings`
*Stores system-wide settings*

| Column | Type | Constraints | Description |
|---|---|---|---|
| `id` | `text` | PRIMARY KEY | Unique identifier (UUID) |
| `setting_key`| `text` | NOT NULL, UNIQUE | The key for the setting |
| `setting_value`| `text`| NOT NULL | The value for the setting |
| `setting_type`| `text` | NOT NULL | The data type of the setting (`string`, `number`, `boolean`, `json`) |
| `updated_by` | `text` | FOREIGN KEY (`users.id`) | The last user to update the setting |
| `updated_at` | `text` | NOT NULL, DEFAULT (current time) | Timestamp of last update |

### 🧩 `templates`
*Stores templates for various entities like purchase orders*

| Column | Type | Constraints | Description |
|---|---|---|---|
| `id` | `text` | PRIMARY KEY | Unique identifier (UUID) |
| `name` | `text` | NOT NULL | Name of the template |
| `type` | `text` | NOT NULL | Type of template (`purchase_order`, `branch_setup`) |
| `scope` | `text` | NOT NULL, DEFAULT 'global' | Scope of the template (`global`, `branch`) |
| `branch_id` | `text` | FOREIGN KEY (`branches.id`) | Branch this template belongs to if scope is 'branch' |
| `version` | `integer`| NOT NULL, DEFAULT 1 | Version number of the template |
| `active` | `integer`| NOT NULL, DEFAULT true | Whether the template is active |
| `created_by` | `text` | NOT NULL, FOREIGN KEY (`users.id`) | User who created the template |
| `created_at` | `text` | NOT NULL, DEFAULT (current time) | Timestamp of creation |

### Lines `templateLines`
*Stores line items for templates*

| Column | Type | Constraints | Description |
|---|---|---|---|
| `id` | `text` | PRIMARY KEY | Unique identifier (UUID) |
| `template_id`| `text` | NOT NULL, FOREIGN KEY (`templates.id`) | The template this line belongs to |
| `line_type`| `text` | NOT NULL | Type of line (`category`, `product`) |
| `category_id`| `text` | FOREIGN KEY (`categories.id`) | The category for this line |
| `product_id`| `text` | FOREIGN KEY (`products.id`) | The product for this line |
| `default_qty`| `real` | | Default quantity for this line |
| `sort_order` | `integer`| NOT NULL, DEFAULT 0 | Sort order for this line |
| `validation_rules`| `text`| | Validation rules for this line |
| `created_at` | `text` | NOT NULL, DEFAULT (current time) | Timestamp of creation |
**Indexes:** `idx_template_lines_template`
