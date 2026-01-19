import { sqliteTable, text, integer, real, index } from 'drizzle-orm/sqlite-core'

// ============================================================================
// CORE TABLES
// ============================================================================

/**
 * Branches table - Stores restaurant branch information
 * Requirements: 2.1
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
    .$defaultFn(() => new Date())
    .$onUpdate(() => new Date()),
})

/**
 * Users table - Stores user information synced from Clerk
 * Requirements: 1.1, 1.2, 1.3
 */
export const users = sqliteTable('users', {
  id: text('id').primaryKey().$defaultFn(() => crypto.randomUUID()),
  clerk_id: text('clerk_id').notNull().unique(),
  email: text('email').notNull().unique(),
  full_name: text('full_name').notNull(),
  role: text('role', { enum: ['Admin', 'Manager', 'Cashier', 'Staff'] }).notNull(),
  branch_id: text('branch_id').references(() => branches.id),
  active: integer('active', { mode: 'boolean' }).notNull().default(true),
  created_at: integer('created_at', { mode: 'timestamp' })
    .notNull()
    .$defaultFn(() => new Date()),
  updated_at: integer('updated_at', { mode: 'timestamp' })
    .notNull()
    .$defaultFn(() => new Date())
    .$onUpdate(() => new Date()),
})

/**
 * Categories table - Stores product categories with hierarchical support
 * Requirements: 3.7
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
    .$defaultFn(() => new Date())
    .$onUpdate(() => new Date()),
})

/**
 * Products table - Stores product catalog information
 * Requirements: 3.1, 3.2, 3.3, 3.4, 3.5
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
    .$defaultFn(() => new Date())
    .$onUpdate(() => new Date()),
})

/**
 * Inventory Movements table - Single Source of Truth for inventory
 * All inventory balances are calculated from this table
 * Requirements: 4.1, 4.2, 4.3, 4.4, 4.7, 4.8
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
    quantity: real('quantity').notNull(), // positive for increase, negative for decrease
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
 * Daily Inventory Snapshots table - Immutable physical inventory counts
 * Requirements: 5.1, 5.2, 5.3, 5.4, 5.5, 5.6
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
      .$defaultFn(() => new Date())
      .$onUpdate(() => new Date()),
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
 * Documents table - Transfer, return, and waste documents
 * Requirements: 6.1, 6.2, 6.3, 6.4, 6.5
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
    .$defaultFn(() => new Date())
    .$onUpdate(() => new Date()),
})

/**
 * Document Items table - Line items for documents
 * Requirements: 6.14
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
  created_at: integer('created_at', { mode: 'timestamp' })
    .notNull()
    .$defaultFn(() => new Date()),
})

/**
 * Sales table - Point of sale transactions
 * Requirements: 7.1, 7.2, 7.6, 7.11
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
    .references((): any => cashShifts.id),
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
 * Sale Items table - Line items for sales
 * Requirements: 7.3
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
 * Cash Shifts table - Cashier shift management
 * Requirements: 8.1, 8.2, 8.3, 8.4
 */
export const cashShifts = sqliteTable('cash_shifts', {
  id: text('id').primaryKey().$defaultFn(() => crypto.randomUUID()),
  shift_date: integer('shift_date', { mode: 'timestamp' }).notNull(),
  branch_id: text('branch_id')
    .notNull()
    .references(() => branches.id),
  cashier_id: text('cashier_id')
    .notNull()
    .references(() => users.id),
  opening_balance: real('opening_balance').notNull(),
  closing_balance: real('closing_balance'),
  expected_closing: real('expected_closing'),
  variance: real('variance'),
  total_sales: real('total_sales'),
  total_expenses: real('total_expenses'),
  status: text('status', { enum: ['open', 'closed', 'reconciled'] })
    .notNull()
    .default('open'),
  notes: text('notes'),
  opened_at: integer('opened_at', { mode: 'timestamp' })
    .notNull()
    .$defaultFn(() => new Date()),
  closed_at: integer('closed_at', { mode: 'timestamp' }),
})

/**
 * Shift Expenses table - Expenses during cash shifts
 * Requirements: 8.11
 */
export const shiftExpenses = sqliteTable('shift_expenses', {
  id: text('id').primaryKey().$defaultFn(() => crypto.randomUUID()),
  shift_id: text('shift_id')
    .notNull()
    .references(() => cashShifts.id),
  amount: real('amount').notNull(),
  category: text('category').notNull(),
  notes: text('notes').notNull(),
  created_at: integer('created_at', { mode: 'timestamp' })
    .notNull()
    .$defaultFn(() => new Date()),
})


// ============================================================================
// MANAGEMENT TABLES
// ============================================================================

/**
 * Attendance table - Employee attendance tracking
 * Requirements: 9.1, 9.2, 9.3, 9.4, 9.5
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
      .$defaultFn(() => new Date())
      .$onUpdate(() => new Date()),
  },
  (table) => ({
    uniqueAttendanceIdx: index('idx_unique_attendance').on(
      table.user_id,
      table.attendance_date
    ),
  })
)

/**
 * Tasks table - Task management and assignment
 * Requirements: 10.1, 10.2, 10.3, 10.4, 10.5
 */
export const tasks = sqliteTable('tasks', {
  id: text('id').primaryKey().$defaultFn(() => crypto.randomUUID()),
  title: text('title').notNull(),
  description: text('description').notNull(),
  assigned_to: text('assigned_to')
    .notNull()
    .references(() => users.id),
  branch_id: text('branch_id')
    .notNull()
    .references(() => branches.id),
  due_date: integer('due_date', { mode: 'timestamp' }).notNull(),
  priority: text('priority', { enum: ['low', 'medium', 'high'] })
    .notNull()
    .default('medium'),
  status: text('status', {
    enum: ['pending', 'in_progress', 'completed', 'cancelled'],
  })
    .notNull()
    .default('pending'),
  completed_at: integer('completed_at', { mode: 'timestamp' }),
  notes: text('notes'),
  created_by: text('created_by')
    .notNull()
    .references(() => users.id),
  created_at: integer('created_at', { mode: 'timestamp' })
    .notNull()
    .$defaultFn(() => new Date()),
  updated_at: integer('updated_at', { mode: 'timestamp' })
    .notNull()
    .$defaultFn(() => new Date())
    .$onUpdate(() => new Date()),
})

/**
 * Notifications table - System notifications for users
 * Requirements: 11.1, 11.2, 11.3, 11.4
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
 * Audit Logs table - Immutable audit trail for all system changes
 * Requirements: 12.1, 12.2, 12.3, 12.4, 12.5, 12.6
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
    changes: text('changes').notNull(), // JSON string containing old_value and new_value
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
 * System Settings table - Configurable system settings
 * Requirements: 16.1, 16.2, 16.3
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
    .$defaultFn(() => new Date())
    .$onUpdate(() => new Date()),
})


// ============================================================================
// DATABASE VIEWS
// ============================================================================

/**
 * Current Inventory Balances View - Computed from inventory_movements
 * This view provides real-time inventory balances calculated from the
 * Single Source of Truth (inventory_movements table)
 * Requirements: 4.5, 4.6
 */
export const currentInventoryBalances = sqliteTable('current_inventory_balances', {
  product_id: text('product_id').notNull(),
  branch_id: text('branch_id').notNull(),
  current_balance: real('current_balance').notNull(),
  last_movement_at: integer('last_movement_at', { mode: 'timestamp' }),
})

// ============================================================================
// TYPE EXPORTS
// ============================================================================

// Export types for use in application code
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

export type InventoryDailySnapshot = typeof inventoryDailySnapshots.$inferSelect
export type NewInventoryDailySnapshot = typeof inventoryDailySnapshots.$inferInsert

export type Document = typeof documents.$inferSelect
export type NewDocument = typeof documents.$inferInsert

export type DocumentItem = typeof documentItems.$inferSelect
export type NewDocumentItem = typeof documentItems.$inferInsert

export type Sale = typeof sales.$inferSelect
export type NewSale = typeof sales.$inferInsert

export type SaleItem = typeof saleItems.$inferSelect
export type NewSaleItem = typeof saleItems.$inferInsert

export type CashShift = typeof cashShifts.$inferSelect
export type NewCashShift = typeof cashShifts.$inferInsert

export type ShiftExpense = typeof shiftExpenses.$inferSelect
export type NewShiftExpense = typeof shiftExpenses.$inferInsert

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

export type CurrentInventoryBalance = typeof currentInventoryBalances.$inferSelect

// ============================================================================
// RELATIONS
// ============================================================================

import { relations } from 'drizzle-orm'

export const usersRelations = relations(users, ({ one, many }) => ({
  branch: one(branches, {
    fields: [users.branch_id],
    references: [branches.id],
  }),
  attendance: many(attendance),
  tasks: many(tasks),
  notifications: many(notifications),
}))

export const branchesRelations = relations(branches, ({ many }) => ({
  users: many(users),
  attendance: many(attendance),
}))

export const attendanceRelations = relations(attendance, ({ one }) => ({
  user: one(users, {
    fields: [attendance.user_id],
    references: [users.id],
  }),
  branch: one(branches, {
    fields: [attendance.branch_id],
    references: [branches.id],
  }),
  creator: one(users, {
    fields: [attendance.created_by],
    references: [users.id],
  }),
}))
