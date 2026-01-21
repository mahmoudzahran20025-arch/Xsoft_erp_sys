/**
 * Database Schema
 * 
 * Main application database schema
 * This is a copy of the worker schema to ensure consistency
 */

import { sqliteTable, text, integer, real } from 'drizzle-orm/sqlite-core'
import { type InferSelectModel } from 'drizzle-orm'

export type Branch = InferSelectModel<typeof branches>
export type User = InferSelectModel<typeof users>
export type Category = InferSelectModel<typeof categories>
export type Product = InferSelectModel<typeof products>
export type InventoryMovement = InferSelectModel<typeof inventoryMovements>
export type Task = InferSelectModel<typeof tasks>
export type AuditLog = InferSelectModel<typeof auditLog>

// ============================================================================
// CORE TABLES
// ============================================================================

/**
 * Branches table - Stores restaurant branch information
 */
export const branches = sqliteTable('branches', {
  id: text('id').primaryKey().$defaultFn(() => crypto.randomUUID()),
  code: text('code').notNull().unique(),
  name: text('name').notNull(),
  status: text('status', { enum: ['active', 'inactive'] })
    .notNull()
    .default('active'),
  created_at: integer('created_at', { mode: 'timestamp' })
    .notNull()
    .$defaultFn(() => new Date()),
  updated_at: integer('updated_at', { mode: 'timestamp' })
    .notNull()
    .$defaultFn(() => new Date()),
})

/**
 * Users table - Stores user information synced from Clerk
 */
export const users = sqliteTable('users', {
  id: text('id').primaryKey().$defaultFn(() => crypto.randomUUID()),
  clerk_id: text('clerk_id').notNull().unique(),
  email: text('email').notNull().unique(),
  full_name: text('full_name').notNull(),
  role: text('role', { enum: ['Admin', 'Manager', 'OperationsManager', 'FinanceManager', 'HRManager', 'Cashier', 'Staff'] }).notNull(),
  branch_id: text('branch_id').references(() => branches.id),
  hourly_rate: real('hourly_rate').notNull().default(0),
  active: integer('active', { mode: 'boolean' }).notNull().default(true),
  created_at: integer('created_at', { mode: 'timestamp' })
    .notNull()
    .$defaultFn(() => new Date()),
  updated_at: integer('updated_at', { mode: 'timestamp' })
    .notNull()
    .$defaultFn(() => new Date()),
})

// ============================================================================
// PRODUCT MANAGEMENT
// ============================================================================

/**
 * Categories table - Product categories
 */
export const categories = sqliteTable('categories', {
  id: text('id').primaryKey().$defaultFn(() => crypto.randomUUID()),
  name: text('name').notNull(),
  description: text('description'),
  created_at: integer('created_at', { mode: 'timestamp' })
    .notNull()
    .$defaultFn(() => new Date()),
  updated_at: integer('updated_at', { mode: 'timestamp' })
    .notNull()
    .$defaultFn(() => new Date()),
})

/**
 * Products table - Store products/inventory items
 */
export const products = sqliteTable('products', {
  id: text('id').primaryKey().$defaultFn(() => crypto.randomUUID()),
  code: text('code').notNull().unique(),
  name: text('name').notNull(),
  description: text('description'),
  category_id: text('category_id').references(() => categories.id),
  unit_price: real('unit_price').notNull().default(0),
  cost_price: real('cost_price').notNull().default(0),
  stock_quantity: integer('stock_quantity').notNull().default(0),
  min_stock_level: integer('min_stock_level').notNull().default(0),
  image_url: text('image_url'),
  status: text('status', { enum: ['active', 'inactive', 'discontinued'] })
    .notNull()
    .default('active'),
  created_at: integer('created_at', { mode: 'timestamp' })
    .notNull()
    .$defaultFn(() => new Date()),
  updated_at: integer('updated_at', { mode: 'timestamp' })
    .notNull()
    .$defaultFn(() => new Date()),
})

// ============================================================================
// INVENTORY MANAGEMENT
// ============================================================================

/**
 * Inventory movements table - Tracks all inventory changes
 */
export const inventoryMovements = sqliteTable('inventory_movements', {
  id: text('id').primaryKey().$defaultFn(() => crypto.randomUUID()),
  product_id: text('product_id').references(() => products.id).notNull(),
  branch_id: text('branch_id').references(() => branches.id).notNull(),
  movement_type: text('movement_type', {
    enum: ['in', 'out', 'adjustment', 'transfer']
  }).notNull(),
  quantity: integer('quantity').notNull(),
  reference_id: text('reference_id'),
  reference_type: text('reference_type', {
    enum: ['purchase', 'sale', 'adjustment', 'transfer']
  }),
  notes: text('notes'),
  created_by: text('created_by').references(() => users.id).notNull(),
  created_at: integer('created_at', { mode: 'timestamp' })
    .notNull()
    .$defaultFn(() => new Date()),
})

/**
 * Daily snapshots table - Daily inventory counts
 */
export const dailySnapshots = sqliteTable('daily_snapshots', {
  id: text('id').primaryKey().$defaultFn(() => crypto.randomUUID()),
  product_id: text('product_id').references(() => products.id).notNull(),
  branch_id: text('branch_id').references(() => branches.id).notNull(),
  snapshot_date: text('snapshot_date').notNull(), // YYYY-MM-DD format
  morning_count: integer('morning_count').notNull().default(0),
  shift_handover: integer('shift_handover').notNull().default(0),
  evening_count: integer('evening_count').notNull().default(0),
  sales_reported: integer('sales_reported').notNull().default(0),
  expected_closing: integer('expected_closing').notNull().default(0),
  variance: integer('variance').notNull().default(0),
  variance_percentage: real('variance_percentage').notNull().default(0),
  notes: text('notes'),
  status: text('status', {
    enum: ['pending', 'approved', 'rejected']
  }).notNull().default('pending'),
  approved_by: text('approved_by').references(() => users.id),
  approved_at: integer('approved_at', { mode: 'timestamp' }),
  created_at: integer('created_at', { mode: 'timestamp' })
    .notNull()
    .$defaultFn(() => new Date()),
})

// ============================================================================
// SALES MANAGEMENT
// ============================================================================

/**
 * Sales table - Sales transactions
 */
export const sales = sqliteTable('sales', {
  id: text('id').primaryKey().$defaultFn(() => crypto.randomUUID()),
  branch_id: text('branch_id').references(() => branches.id).notNull(),
  shift_id: text('shift_id').references(() => shifts.id),
  total_amount: real('total_amount').notNull().default(0),
  payment_method: text('payment_method', {
    enum: ['cash', 'card', 'mobile_money', 'other']
  }).notNull(),
  payment_status: text('payment_status', {
    enum: ['pending', 'paid', 'refunded']
  }).notNull().default('paid'),
  customer_info: text('customer_info'), // JSON string
  notes: text('notes'),
  created_by: text('created_by').references(() => users.id).notNull(),
  created_at: integer('created_at', { mode: 'timestamp' })
    .notNull()
    .$defaultFn(() => new Date()),
})

/**
 * Sale items table - Individual items in a sale
 */
export const saleItems = sqliteTable('sale_items', {
  id: text('id').primaryKey().$defaultFn(() => crypto.randomUUID()),
  sale_id: text('sale_id').references(() => sales.id).notNull(),
  product_id: text('product_id').references(() => products.id).notNull(),
  quantity: integer('quantity').notNull(),
  unit_price: real('unit_price').notNull(),
  total_price: real('total_price').notNull(),
  created_at: integer('created_at', { mode: 'timestamp' })
    .notNull()
    .$defaultFn(() => new Date()),
})

// ============================================================================
// SHIFT MANAGEMENT
// ============================================================================

/**
 * Shifts table - Work shifts
 */
export const shifts = sqliteTable('shifts', {
  id: text('id').primaryKey().$defaultFn(() => crypto.randomUUID()),
  branch_id: text('branch_id').references(() => branches.id).notNull(),
  user_id: text('user_id').references(() => users.id).notNull(),
  shift_type: text('shift_type', {
    enum: ['morning', 'evening', 'night']
  }).notNull(),
  start_time: integer('start_time', { mode: 'timestamp' }).notNull(),
  end_time: integer('end_time', { mode: 'timestamp' }),
  status: text('status', {
    enum: ['active', 'completed', 'cancelled']
  }).notNull().default('active'),
  opening_float: real('opening_float').notNull().default(0),
  closing_float: real('closing_float'),
  total_sales: real('total_sales').notNull().default(0),
  notes: text('notes'),
  created_at: integer('created_at', { mode: 'timestamp' })
    .notNull()
    .$defaultFn(() => new Date()),
})

// ============================================================================
// ATTENDANCE MANAGEMENT
// ============================================================================

/**
 * Attendance table - Employee attendance records
 */
export const attendance = sqliteTable('attendance', {
  id: text('id').primaryKey().$defaultFn(() => crypto.randomUUID()),
  user_id: text('user_id')
    .notNull()
    .references(() => users.id),
  branch_id: text('branch_id')
    .notNull()
    .references(() => branches.id),
  attendance_date: integer('attendance_date', { mode: 'timestamp' }).notNull(),
  check_in_time: integer('check_in_time', { mode: 'timestamp' }),
  check_out_time: integer('check_out_time', { mode: 'timestamp' }),
  work_hours: real('work_hours'),
  status: text('status', {
    enum: ['present', 'absent', 'late', 'half_day'],
  }).notNull(),
  notes: text('notes'),
  created_by: text('created_by')
    .notNull()
    .references(() => users.id),
  created_at: integer('created_at', { mode: 'timestamp' })
    .notNull()
    .$defaultFn(() => new Date()),
  updated_at: integer('updated_at', { mode: 'timestamp' })
    .notNull()
    .$defaultFn(() => new Date()),
})

// ============================================================================
// TASKS MANAGEMENT
// ============================================================================

/**
 * Tasks table - Task management
 */
export const tasks = sqliteTable('tasks', {
  id: text('id').primaryKey().$defaultFn(() => crypto.randomUUID()),
  title: text('title').notNull(),
  description: text('description'),
  assigned_to: text('assigned_to').references(() => users.id),
  assigned_by: text('assigned_by').notNull().references(() => users.id),
  branch_id: text('branch_id').notNull().references(() => branches.id),
  status: text('status', {
    enum: ['pending', 'in_progress', 'completed', 'cancelled'],
  })
    .notNull()
    .default('pending'),
  priority: text('priority', { enum: ['low', 'medium', 'high', 'urgent'] })
    .notNull()
    .default('medium'),
  due_date: integer('due_date', { mode: 'timestamp' }),
  completed_at: integer('completed_at', { mode: 'timestamp' }),
  created_at: integer('created_at', { mode: 'timestamp' })
    .notNull()
    .$defaultFn(() => new Date()),
  updated_at: integer('updated_at', { mode: 'timestamp' })
    .notNull()
    .$defaultFn(() => new Date()),
})

// ============================================================================
// HR / PAYROLL TASKS
// ============================================================================

/**
 * Task definitions - Used for employee task entries
 */
export const taskDefinitions = sqliteTable('task_definitions', {
  id: text('id').primaryKey().$defaultFn(() => crypto.randomUUID()),
  name: text('name').notNull(),
  description: text('description'),
  default_rate: real('default_rate').notNull().default(0),
  active: integer('active', { mode: 'boolean' }).notNull().default(true),
  created_at: integer('created_at', { mode: 'timestamp' })
    .notNull()
    .$defaultFn(() => new Date()),
  updated_at: integer('updated_at', { mode: 'timestamp' })
    .notNull()
    .$defaultFn(() => new Date()),
})

/**
 * Employee task entries - HR / Payroll / Productivity
 */
export const employeeTaskEntries = sqliteTable('employee_task_entries', {
  id: text('id').primaryKey().$defaultFn(() => crypto.randomUUID()),
  employee_id: text('employee_id')
    .notNull()
    .references(() => users.id),
  task_definition_id: text('task_definition_id')
    .notNull()
    .references(() => taskDefinitions.id),
  task_value: real('task_value').notNull(),
  rate: real('rate').notNull(),
  points: real('points').notNull(),
  branch_id: text('branch_id')
    .notNull()
    .references(() => branches.id),
  timestamp: integer('timestamp', { mode: 'timestamp' }).notNull(),
  created_by: text('created_by')
    .notNull()
    .references(() => users.id),
  created_at: integer('created_at', { mode: 'timestamp' })
    .notNull()
    .$defaultFn(() => new Date()),
})

// ============================================================================
// DOCUMENTS MANAGEMENT
// ============================================================================

/**
 * Documents table - Document management
 */
/**
 * Documents table - Inventory documents (Transfers, Returns, Waste)
 */
export const documents = sqliteTable('documents', {
  id: text('id').primaryKey().$defaultFn(() => crypto.randomUUID()),
  document_number: text('document_number').notNull().unique(),
  document_type: text('document_type', {
    enum: ['transfer', 'return', 'waste', 'invoice', 'receipt', 'other']
  }).notNull(),
  status: text('status', {
    enum: ['draft', 'pending', 'approved', 'posted', 'rejected', 'archived']
  }).notNull().default('draft'),
  document_date: integer('document_date', { mode: 'timestamp' })
    .notNull()
    .$defaultFn(() => new Date()),

  // Locations
  branch_id: text('branch_id').references(() => branches.id).notNull(),
  destination_branch_id: text('destination_branch_id').references(() => branches.id), // For transfers

  // Content
  title: text('title'),
  notes: text('notes'),
  total_amount: real('total_amount').notNull().default(0),

  // File Attachment (Optional)
  file_path: text('file_path'),
  file_type: text('file_type'),
  file_size: integer('file_size'),

  created_by: text('created_by').references(() => users.id).notNull(),
  approved_by: text('approved_by').references(() => users.id),
  approved_at: integer('approved_at', { mode: 'timestamp' }),
  created_at: integer('created_at', { mode: 'timestamp' })
    .notNull()
    .$defaultFn(() => new Date()),
  updated_at: integer('updated_at', { mode: 'timestamp' })
    .notNull()
    .$defaultFn(() => new Date()),
})

/**
 * Document Items table - Items within a document
 */
export const documentItems = sqliteTable('document_items', {
  id: text('id').primaryKey().$defaultFn(() => crypto.randomUUID()),
  document_id: text('document_id').references(() => documents.id).notNull(),
  product_id: text('product_id').references(() => products.id).notNull(),
  quantity: integer('quantity').notNull(),
  unit_price: real('unit_price').notNull(), // At time of document
  total_price: real('total_price').notNull(),
  notes: text('notes'),
})

// ============================================================================
// NOTIFICATIONS
// ============================================================================

/**
 * Notifications table - User notifications
 */
export const notifications = sqliteTable('notifications', {
  id: text('id').primaryKey().$defaultFn(() => crypto.randomUUID()),
  user_id: text('user_id').references(() => users.id).notNull(),
  title: text('title').notNull(),
  message: text('message').notNull(),
  type: text('type', {
    enum: ['info', 'warning', 'error', 'success']
  }).notNull().default('info'),
  read: integer('read', { mode: 'boolean' }).notNull().default(false),
  created_at: integer('created_at', { mode: 'timestamp' })
    .notNull()
    .$defaultFn(() => new Date()),
})

// ============================================================================
// AUDIT LOG
// ============================================================================

/**
 * Audit log table - Tracks all important changes
 */
export const auditLog = sqliteTable('audit_log', {
  id: text('id').primaryKey().$defaultFn(() => crypto.randomUUID()),
  user_id: text('user_id').references(() => users.id),
  action: text('action').notNull(),
  table_name: text('table_name').notNull(),
  record_id: text('record_id').notNull(),
  old_values: text('old_values'), // JSON string
  new_values: text('new_values'), // JSON string
  ip_address: text('ip_address'),
  user_agent: text('user_agent'),
  created_at: integer('created_at', { mode: 'timestamp' })
    .notNull()
    .$defaultFn(() => new Date()),
})
