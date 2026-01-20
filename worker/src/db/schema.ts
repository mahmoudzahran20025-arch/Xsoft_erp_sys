/**
 * Database Schema
 * 
 * Reused from main application database schema
 * This ensures consistency between the Worker API and the main application
 */

import { sqliteTable, text, integer, real, index } from 'drizzle-orm/sqlite-core'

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
  role: text('role', { enum: ['Admin', 'Manager', 'Cashier', 'Staff'] }).notNull(),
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

/**
 * Categories table - Stores product categories with hierarchical support
 */
export const categories = sqliteTable('categories', {
  id: text('id').primaryKey().$defaultFn(() => crypto.randomUUID()),
  name: text('name').notNull(),
  parent_id: text('parent_id').references((): any => categories.id),
  active: integer('active', { mode: 'boolean' }).notNull().default(true),
  created_at: integer('created_at', { mode: 'timestamp' })
    .notNull()
    .$defaultFn(() => new Date()),
  updated_at: integer('updated_at', { mode: 'timestamp' })
    .notNull()
    .$defaultFn(() => new Date()),
})

/**
 * Products table - Stores product catalog information
 */
export const products = sqliteTable('products', {
  id: text('id').primaryKey().$defaultFn(() => crypto.randomUUID()),
  code: text('code').notNull().unique(),
  name: text('name').notNull(),
  category_id: text('category_id').references(() => categories.id),
  product_type: text('product_type', {
    enum: ['physical', 'service', 'composite'],
  })
    .notNull()
    .default('physical'),
  unit: text('unit').notNull(),
  cost_price: real('cost_price').notNull().default(0),
  selling_price: real('selling_price').notNull().default(0),
  reorder_point: real('reorder_point').default(0),
  tracking_method: text('tracking_method', {
    enum: ['perpetual', 'periodic'],
  })
    .notNull()
    .default('perpetual'),
  active: integer('active', { mode: 'boolean' }).notNull().default(true),
  created_at: integer('created_at', { mode: 'timestamp' })
    .notNull()
    .$defaultFn(() => new Date()),
  updated_at: integer('updated_at', { mode: 'timestamp' })
    .notNull()
    .$defaultFn(() => new Date()),
})

/**
 * Inventory Movements table - Single Source of Truth for inventory
 */
export const inventoryMovements = sqliteTable(
  'inventory_movements',
  {
    id: text('id').primaryKey().$defaultFn(() => crypto.randomUUID()),
    product_id: text('product_id')
      .notNull()
      .references(() => products.id),
    branch_id: text('branch_id')
      .notNull()
      .references(() => branches.id),
    movement_type: text('movement_type', {
      enum: [
        'purchase',
        'sale',
        'transfer_in',
        'transfer_out',
        'return',
        'waste',
        'adjustment',
        'opening_balance',
      ],
    }).notNull(),
    quantity: real('quantity').notNull(),
    reference_type: text('reference_type'),
    reference_id: text('reference_id'),
    created_by: text('created_by')
      .notNull()
      .references(() => users.id),
    notes: text('notes'),
    created_at: integer('created_at', { mode: 'timestamp' })
      .notNull()
      .$defaultFn(() => new Date()),
  },
  (table) => ({
    productBranchIdx: index('idx_inventory_movements_product_branch').on(
      table.product_id,
      table.branch_id
    ),
    createdAtIdx: index('idx_inventory_movements_created_at').on(table.created_at),
  })
)

// ============================================================================
// OPERATIONAL TABLES
// ============================================================================

/**
 * Shifts table
 */
export const shifts = sqliteTable('shifts', {
  id: text('id').primaryKey().$defaultFn(() => crypto.randomUUID()),
  branch_id: text('branch_id')
    .notNull()
    .references(() => branches.id),
  user_id: text('user_id').notNull(), // User who opened the shift
  open_time: integer('open_time', { mode: 'timestamp' }).notNull().$defaultFn(() => new Date()),
  close_time: integer('close_time', { mode: 'timestamp' }),
  status: text('status', { enum: ['open', 'closed', 'locked'] }).notNull().default('open'),
  opening_balance: real('opening_balance').notNull(),
  closing_balance: real('closing_balance'),
  notes: text('notes'),
  created_at: integer('created_at', { mode: 'timestamp' }).notNull().$defaultFn(() => new Date()),
  updated_at: integer('updated_at', { mode: 'timestamp' }).notNull().$defaultFn(() => new Date()),
})

/**
 * Sales table
 */
export const sales = sqliteTable('sales', {
  id: text('id').primaryKey().$defaultFn(() => crypto.randomUUID()),
  sale_number: text('sale_number').notNull().unique(),
  sale_date: integer('sale_date', { mode: 'timestamp' }).notNull(),
  branch_id: text('branch_id')
    .notNull()
    .references(() => branches.id),
  cashier_id: text('cashier_id')
    .notNull()
    .references(() => users.id),
  shift_id: text('shift_id')
    .notNull()
    .references(() => shifts.id),
  customer_name: text('customer_name'),
  payment_method: text('payment_method', {
    enum: ['cash', 'card', 'mixed'],
  }).notNull(),
  cash_amount: real('cash_amount').notNull().default(0),
  card_amount: real('card_amount').notNull().default(0),
  total_amount: real('total_amount').notNull(),
  notes: text('notes'),
  created_at: integer('created_at', { mode: 'timestamp' })
    .notNull()
    .$defaultFn(() => new Date()),
})

/**
 * Sale Items table
 */
export const saleItems = sqliteTable('sale_items', {
  id: text('id').primaryKey().$defaultFn(() => crypto.randomUUID()),
  sale_id: text('sale_id')
    .notNull()
    .references(() => sales.id),
  product_id: text('product_id')
    .notNull()
    .references(() => products.id),
  quantity: real('quantity').notNull(),
  unit_price: real('unit_price').notNull(),
  total_price: real('total_price').notNull(),
  created_at: integer('created_at', { mode: 'timestamp' })
    .notNull()
    .$defaultFn(() => new Date()),
})

/**
 * Shift Expenses table
 */
export const shiftExpenses = sqliteTable('shift_expenses', {
  id: text('id').primaryKey().$defaultFn(() => crypto.randomUUID()),
  shift_id: text('shift_id')
    .notNull()
    .references(() => shifts.id),
  amount: real('amount').notNull(),
  category: text('category').notNull(),
  notes: text('notes').notNull(),
  created_at: integer('created_at', { mode: 'timestamp' })
    .notNull()
    .$defaultFn(() => new Date()),
})

/**
 * Daily Inventory Snapshots table
 */
export const inventoryDailySnapshots = sqliteTable(
  'inventory_daily_snapshots',
  {
    id: text('id').primaryKey().$defaultFn(() => crypto.randomUUID()),
    snapshot_date: integer('snapshot_date', { mode: 'timestamp' }).notNull(),
    product_id: text('product_id')
      .notNull()
      .references(() => products.id),
    branch_id: text('branch_id')
      .notNull()
      .references(() => branches.id),
    morning_count: real('morning_count').notNull(),
    shift_handover: real('shift_handover').notNull(),
    evening_count: real('evening_count').notNull(),
    sales_reported: real('sales_reported').notNull(),
    expected_closing: real('expected_closing').notNull(),
    variance: real('variance').notNull(),
    variance_percentage: real('variance_percentage').notNull(),
    notes: text('notes'),
    status: text('status', { enum: ['draft', 'approved', 'locked'] })
      .notNull()
      .default('draft'),
    created_by: text('created_by')
      .notNull()
      .references(() => users.id),
    approved_by: text('approved_by').references(() => users.id),
    approved_at: integer('approved_at', { mode: 'timestamp' }),
    created_at: integer('created_at', { mode: 'timestamp' })
      .notNull()
      .$defaultFn(() => new Date()),
    updated_at: integer('updated_at', { mode: 'timestamp' })
      .notNull()
      .$defaultFn(() => new Date()),
  },
  (table) => ({
    uniqueSnapshotIdx: index('idx_unique_snapshot').on(
      table.snapshot_date,
      table.product_id,
      table.branch_id
    ),
  })
)

/**
 * Documents table
 */
export const documents = sqliteTable('documents', {
  id: text('id').primaryKey().$defaultFn(() => crypto.randomUUID()),
  document_type: text('document_type', {
    enum: ['transfer', 'return', 'waste'],
  }).notNull(),
  document_number: text('document_number').notNull().unique(),
  document_date: integer('document_date', { mode: 'timestamp' }).notNull(),
  branch_id: text('branch_id')
    .notNull()
    .references(() => branches.id),
  destination_branch_id: text('destination_branch_id').references(() => branches.id),
  status: text('status', {
    enum: ['draft', 'pending', 'approved', 'posted', 'locked'],
  })
    .notNull()
    .default('draft'),
  total_amount: real('total_amount').notNull().default(0),
  notes: text('notes'),
  created_by: text('created_by')
    .notNull()
    .references(() => users.id),
  approved_by: text('approved_by').references(() => users.id),
  approved_at: integer('approved_at', { mode: 'timestamp' }),
  posted_at: integer('posted_at', { mode: 'timestamp' }),
  created_at: integer('created_at', { mode: 'timestamp' })
    .notNull()
    .$defaultFn(() => new Date()),
  updated_at: integer('updated_at', { mode: 'timestamp' })
    .notNull()
    .$defaultFn(() => new Date()),
})

/**
 * Document Items table
 */
export const documentItems = sqliteTable('document_items', {
  id: text('id').primaryKey().$defaultFn(() => crypto.randomUUID()),
  document_id: text('document_id')
    .notNull()
    .references(() => documents.id),
  product_id: text('product_id')
    .notNull()
    .references(() => products.id),
  quantity: real('quantity').notNull(),
  unit_price: real('unit_price').notNull(),
  total_price: real('total_price').notNull(),
  notes: text('notes'),
})

// ============================================================================
// MANAGEMENT TABLES
// ============================================================================

/**
 * Attendance table
 */
export const attendance = sqliteTable(
  'attendance',
  {
    id: text('id').primaryKey().$defaultFn(() => crypto.randomUUID()),
    user_id: text('user_id')
      .notNull()
      .references(() => users.id),
    branch_id: text('branch_id')
      .notNull()
      .references(() => branches.id),
    attendance_date: integer('attendance_date', { mode: 'timestamp' }).notNull(),
    check_in_time: integer('check_in_time', { mode: 'timestamp' }).notNull(),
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
  },
  (table) => ({
    uniqueAttendanceIdx: index('idx_unique_attendance').on(
      table.user_id,
      table.attendance_date
    ),
  })
)

/**
 * Tasks table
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

/**
 * Notifications table
 */
export const notifications = sqliteTable(
  'notifications',
  {
    id: text('id').primaryKey().$defaultFn(() => crypto.randomUUID()),
    user_id: text('user_id')
      .notNull()
      .references(() => users.id),
    notification_type: text('notification_type', {
      enum: [
        'approval_required',
        'variance_alert',
        'low_stock',
        'task_assigned',
        'shift_variance',
      ],
    }).notNull(),
    title: text('title').notNull(),
    message: text('message').notNull(),
    related_entity_type: text('related_entity_type'),
    related_entity_id: text('related_entity_id'),
    is_read: integer('is_read', { mode: 'boolean' }).notNull().default(false),
    read_at: integer('read_at', { mode: 'timestamp' }),
    created_at: integer('created_at', { mode: 'timestamp' })
      .notNull()
      .$defaultFn(() => new Date()),
  },
  (table) => ({
    userReadIdx: index('idx_notifications_user_read').on(
      table.user_id,
      table.is_read
    ),
  })
)

/**
 * Audit Logs table
 */
export const auditLogs = sqliteTable(
  'audit_logs',
  {
    id: text('id').primaryKey().$defaultFn(() => crypto.randomUUID()),
    user_id: text('user_id')
      .notNull()
      .references(() => users.id),
    action: text('action', {
      enum: ['create', 'update', 'delete', 'approve', 'post'],
    }).notNull(),
    entity_type: text('entity_type').notNull(),
    entity_id: text('entity_id').notNull(),
    changes: text('changes').notNull(),
    ip_address: text('ip_address').notNull(),
    created_at: integer('created_at', { mode: 'timestamp' })
      .notNull()
      .$defaultFn(() => new Date()),
  },
  (table) => ({
    entityIdx: index('idx_audit_logs_entity').on(table.entity_type, table.entity_id),
    userIdx: index('idx_audit_logs_user').on(table.user_id),
  })
)

/**
 * System Settings table
 */
export const systemSettings = sqliteTable('system_settings', {
  id: text('id').primaryKey().$defaultFn(() => crypto.randomUUID()),
  setting_key: text('setting_key').notNull().unique(),
  setting_value: text('setting_value').notNull(),
  setting_type: text('setting_type', {
    enum: ['string', 'number', 'boolean', 'json'],
  }).notNull(),
  updated_by: text('updated_by').references(() => users.id),
  updated_at: integer('updated_at', { mode: 'timestamp' })
    .notNull()
    .$defaultFn(() => new Date()),
})

export const templates = sqliteTable('templates', {
  id: text('id').primaryKey().$defaultFn(() => crypto.randomUUID()),
  name: text('name').notNull(),
  type: text('type', {
    enum: ['purchase_order', 'branch_setup'],
  }).notNull(),
  scope: text('scope', { enum: ['global', 'branch'] })
    .notNull()
    .default('global'),
  branch_id: text('branch_id').references(() => branches.id),
  version: integer('version').notNull().default(1),
  active: integer('active', { mode: 'boolean' }).notNull().default(true),
  created_by: text('created_by')
    .notNull()
    .references(() => users.id),
  created_at: integer('created_at', { mode: 'timestamp' })
    .notNull()
    .$defaultFn(() => new Date()),
})

export const templateLines = sqliteTable(
  'template_lines',
  {
    id: text('id').primaryKey().$defaultFn(() => crypto.randomUUID()),
    template_id: text('template_id')
      .notNull()
      .references(() => templates.id),
    line_type: text('line_type', {
      enum: ['category', 'product'],
    }).notNull(),
    category_id: text('category_id').references(() => categories.id),
    product_id: text('product_id').references(() => products.id),
    default_qty: real('default_qty'),
    sort_order: integer('sort_order').notNull().default(0),
    validation_rules: text('validation_rules'),
    created_at: integer('created_at', { mode: 'timestamp' })
      .notNull()
      .$defaultFn(() => new Date()),
  },
  (table) => ({
    templateIdx: index('idx_template_lines_template').on(table.template_id),
  })
)


// ============================================================================
// TYPE EXPORTS
// ============================================================================

export type Branch = typeof branches.$inferSelect
export type NewBranch = typeof branches.$inferInsert

export type User = typeof users.$inferSelect
export type NewUser = typeof users.$inferInsert

export type Category = typeof categories.$inferSelect
export type NewCategory = typeof categories.$inferInsert

export type Product = typeof products.$inferSelect
export type NewProduct = typeof products.$inferInsert

export type InventoryMovement = typeof inventoryMovements.$inferSelect
export type NewInventoryMovement = typeof inventoryMovements.$inferInsert

export type Sale = typeof sales.$inferSelect
export type NewSale = typeof sales.$inferInsert

export type SaleItem = typeof saleItems.$inferSelect
export type NewSaleItem = typeof saleItems.$inferInsert

export type Shift = typeof shifts.$inferSelect
export type NewShift = typeof shifts.$inferInsert

export type Attendance = typeof attendance.$inferSelect
export type NewAttendance = typeof attendance.$inferInsert

export type Task = typeof tasks.$inferSelect
export type NewTask = typeof tasks.$inferInsert

export type Notification = typeof notifications.$inferSelect
export type NewNotification = typeof notifications.$inferInsert

export type AuditLog = typeof auditLogs.$inferSelect
export type NewAuditLog = typeof auditLogs.$inferInsert

export type SystemSetting = typeof systemSettings.$inferSelect
export type NewSystemSetting = typeof systemSettings.$inferInsert

export type Template = typeof templates.$inferSelect
export type NewTemplate = typeof templates.$inferInsert

export type TemplateLine = typeof templateLines.$inferSelect
export type NewTemplateLine = typeof templateLines.$inferInsert

/**
 * Payroll Runs table
 */
export const payrollRuns = sqliteTable('payroll_runs', {
  id: text('id').primaryKey().$defaultFn(() => crypto.randomUUID()),
  start_date: integer('start_date', { mode: 'timestamp' }).notNull(),
  end_date: integer('end_date', { mode: 'timestamp' }).notNull(),
  run_date: integer('run_date', { mode: 'timestamp' }).notNull(),
  status: text('status', { enum: ['draft', 'locked', 'paid'] }).notNull().default('draft'),
  created_by: text('created_by').notNull().references(() => users.id),
  created_at: integer('created_at', { mode: 'timestamp' }).notNull().$defaultFn(() => new Date()),
});

/**
 * User Points table
 */
export const userPoints = sqliteTable('user_points', {
  id: text('id').primaryKey().$defaultFn(() => crypto.randomUUID()),
  user_id: text('user_id').notNull().references(() => users.id),
  points: integer('points').notNull(),
  source: text('source').notNull(), // e.g., 'task_completion', 'performance_bonus'
  related_entity_id: text('related_entity_id'),
  created_at: integer('created_at', { mode: 'timestamp' }).notNull().$defaultFn(() => new Date()),
});