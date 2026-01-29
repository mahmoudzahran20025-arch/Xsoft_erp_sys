/**
 * Database Schema
 * 
 * @context-tracked: This file is monitored by the Orchestration System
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
  created_at: text('created_at')
    .notNull()
    .$defaultFn(() => new Date().toISOString()),
  updated_at: text('updated_at')
    .notNull()
    .$defaultFn(() => new Date().toISOString()),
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
  created_at: text('created_at')
    .notNull()
    .$defaultFn(() => new Date().toISOString()),
  updated_at: text('updated_at')
    .notNull()
    .$defaultFn(() => new Date().toISOString()),
})

/**
 * Categories table - Stores product categories with hierarchical support
 */
export const categories = sqliteTable('categories', {
  id: text('id').primaryKey().$defaultFn(() => crypto.randomUUID()),
  name: text('name').notNull(),
  parent_id: text('parent_id').references((): any => categories.id),
  active: integer('active', { mode: 'boolean' }).notNull().default(true),
  created_at: text('created_at')
    .notNull()
    .$defaultFn(() => new Date().toISOString()),
  updated_at: text('updated_at')
    .notNull()
    .$defaultFn(() => new Date().toISOString()),
})

/**
 * Products table - Stores product catalog information
 */
export const products = sqliteTable('products', {
  id: text('id').primaryKey().$defaultFn(() => crypto.randomUUID()),
  code: text('code').notNull().unique(),
  name: text('name').notNull(),
  category_id: text('category_id').references(() => categories.id),
  sub_category: text('sub_category'),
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
  created_at: text('created_at')
    .notNull()
    .$defaultFn(() => new Date().toISOString()),
  updated_at: text('updated_at')
    .notNull()
    .$defaultFn(() => new Date().toISOString()),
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
    document_id: text('document_id').references(() => documents.id),
    sale_id: text('sale_id').references(() => sales.id),
    created_by: text('created_by')
      .notNull()
      .references(() => users.id),
    notes: text('notes'),
    running_balance: real('running_balance'),
    cost_impact: real('cost_impact'),
    event_group_id: text('event_group_id').references(() => eventGroups.id),
    date_bucket_day: text('date_bucket_day'),
    date_bucket_month: text('date_bucket_month'),
    created_at: text('created_at')
      .notNull()
      .$defaultFn(() => new Date().toISOString()),
  },
  (table) => ({
    productBranchIdx: index('idx_inventory_movements_product_branch').on(
      table.product_id,
      table.branch_id
    ),
    eventGroupIdx: index('idx_inventory_movements_event_group').on(table.event_group_id),
    createdAtIdx: index('idx_inventory_movements_created_at').on(table.created_at),
    productIdIdx: index('idx_inventory_movements_product_id').on(table.product_id),
    branchIdIdx: index('idx_inventory_movements_branch_id').on(table.branch_id),
  })
)

// ============================================================================
// OPERATIONAL TABLES
// ============================================================================

/**
 * Shifts table
 */
/**
 * Shifts table (Consolidated - formerly cash_shifts)
 */
export const shifts = sqliteTable('cash_shifts', {
  id: text('id').primaryKey().$defaultFn(() => crypto.randomUUID()),
  shift_date: integer('shift_date', { mode: 'timestamp' }).notNull(),
  branch_id: text('branch_id').notNull().references(() => branches.id),
  cashier_id: text('cashier_id').notNull().references(() => users.id), // User who opened the shift
  opening_balance: real('opening_balance').notNull(),
  closing_balance: real('closing_balance'),
  expected_closing: real('expected_closing'),
  variance: real('variance'),

  // V2 Financial Summary
  total_sales: real('total_sales'),
  total_expenses: real('total_expenses'),
  financial_summary: text('financial_summary', { mode: 'json' }), // JSON snapshot of close {cash, visa, etc}
  discrepancy_reason: text('discrepancy_reason'),

  status: text('status', { enum: ['open', 'closed', 'locked'] }).notNull().default('open'),
  notes: text('notes'),
  opened_at: integer('opened_at', { mode: 'timestamp' }).notNull(),
  closed_at: integer('closed_at', { mode: 'timestamp' }),
});

/**
 * User Transactions (Employee Ledger)
 * Tracks shortages, overages, and payroll deductions
 */
export const userTransactions = sqliteTable('user_transactions', {
  id: text('id').primaryKey().$defaultFn(() => crypto.randomUUID()),
  user_id: text('user_id').notNull().references(() => users.id),
  transaction_type: text('transaction_type', {
    enum: ['shortage', 'overage', 'loan', 'advance', 'repayment', 'bonus', 'penalty']
  }).notNull(),
  amount: real('amount').notNull(),
  shift_id: text('shift_id').references(() => shifts.id),
  reference_document_id: text('reference_document_id'), // Optional link to a document
  notes: text('notes'),
  created_by: text('created_by').notNull().references(() => users.id),
  created_at: integer('created_at', { mode: 'timestamp' }).notNull().$defaultFn(() => new Date()),
});

/**
 * Sales table
 */
export const sales = sqliteTable('sales', {
  id: text('id').primaryKey().$defaultFn(() => crypto.randomUUID()),
  sale_number: text('sale_number').notNull().unique(),
  sale_date: text('sale_date').notNull(),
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
  subtotal: real('subtotal').default(0),
  discount_amount: real('discount_amount').default(0),
  profit: real('profit').default(0),
  date_bucket_day: text('date_bucket_day'),
  date_bucket_week: text('date_bucket_week'),
  date_bucket_month: text('date_bucket_month'),
  notes: text('notes'),
  created_at: text('created_at')
    .notNull()
    .$defaultFn(() => new Date().toISOString()),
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
  created_at: text('created_at')
    .notNull()
    .$defaultFn(() => new Date().toISOString()),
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
  created_at: text('created_at')
    .notNull()
    .$defaultFn(() => new Date().toISOString()),
})

/**
 * Daily Inventory Snapshots table
 */
export const inventoryDailySnapshots = sqliteTable(
  'inventory_daily_snapshots',
  {
    id: text('id').primaryKey().$defaultFn(() => crypto.randomUUID()),
    snapshot_date: text('snapshot_date').notNull(),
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
    actual_closing: real('actual_closing'),
    date_bucket_day: text('date_bucket_day'),
    date_bucket_month: text('date_bucket_month'),
    notes: text('notes'),
    status: text('status', { enum: ['draft', 'approved', 'locked'] })
      .notNull()
      .default('draft'),
    created_by: text('created_by')
      .notNull()
      .references(() => users.id),
    approved_by: text('approved_by').references(() => users.id),
    approved_at: text('approved_at'),
    created_at: text('created_at')
      .notNull()
      .$defaultFn(() => new Date().toISOString()),
    updated_at: text('updated_at')
      .notNull()
      .$defaultFn(() => new Date().toISOString()),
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
/**
 * Documents table
 * Implements "Enterprise Workflow" V2
 */
export const documents = sqliteTable('documents', {
  id: text('id').primaryKey().$defaultFn(() => crypto.randomUUID()),
  document_type: text('document_type', {
    enum: ['factory_order', 'expense', 'shift_close', 'transfer', 'return', 'waste', 'invoice', 'receipt', 'warehouse_request', 'other'],
  }).notNull(),
  document_number: text('document_number').notNull().unique(),
  document_date: integer('document_date', { mode: 'timestamp' }).notNull(),
  branch_id: text('branch_id')
    .notNull()
    .references(() => branches.id),
  destination_branch_id: text('destination_branch_id').references(() => branches.id),
  status: text('status', {
    enum: ['draft', 'submitted', 'approved', 'dispatched', 'received', 'discrepancy', 'reconciled', 'closed', 'pending', 'posted', 'locked'], // kept legacy statuses for safety
  })
    .notNull()
    .default('draft'),

  // Link to Active Shift (Hard Linkage)
  shift_id: text('shift_id').references(() => shifts.id),

  // V2 Workflow Fields
  current_authority: text('current_authority', {
    enum: ['branch', 'factory', 'ops_manager', 'admin']
  }),
  has_discrepancy: integer('has_discrepancy', { mode: 'boolean' }).default(false),
  locked: integer('locked', { mode: 'boolean' }).default(false),

  fulfillment_status: text('fulfillment_status', {
    enum: ['pending', 'partial', 'fulfilled', 'disputed']
  }).default('pending'),
  total_amount: real('total_amount').notNull().default(0),
  notes: text('notes'),
  created_by: text('created_by')
    .notNull()
    .references(() => users.id),
  approved_by: text('approved_by').references(() => users.id),
  approved_at: integer('approved_at', { mode: 'timestamp' }),
  posted_at: integer('posted_at', { mode: 'timestamp' }),

  // Financial Fields (V2)
  payment_method: text('payment_method', { enum: ['cash', 'bank_transfer', 'check', 'credit'] }),
  external_reference: text('external_reference'), // For Invoice # or Receipt #
  supplier_id: text('supplier_id').references(() => suppliers.id), // Link to Supplier
  created_at: integer('created_at', { mode: 'timestamp' })
    .notNull()
    .$defaultFn(() => new Date()),
  updated_at: integer('updated_at', { mode: 'timestamp' })
    .notNull()
    .$defaultFn(() => new Date()),
})

/**
 * Suppliers table (New V2)
 */
export const suppliers = sqliteTable('suppliers', {
  id: text('id').primaryKey().$defaultFn(() => crypto.randomUUID()),
  name: text('name').notNull(),
  contact_person: text('contact_person'),
  phone: text('phone'),
  email: text('email'),
  tax_id: text('tax_id'),
  address: text('address'),
  active: integer('active', { mode: 'boolean' }).notNull().default(true),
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

  // The "Golden Rule" Quantities
  requested_quantity: real('requested_quantity'), // Branch asks
  accepted_quantity: real('accepted_quantity'), // Factory/Manager approves (was used as 'approved')
  dispatched_quantity: real('dispatched_quantity'), // Factory sends
  received_quantity: real('received_quantity'), // Branch receives

  // Legacy/Compatibility
  quantity: real('quantity').notNull(), // Defaults to accepted or requested

  // Costs
  unit_price: real('unit_price'), // Sales price / Transfer price
  unit_cost_estimated: real('unit_cost_estimated'),
  unit_cost_actual: real('unit_cost_actual'),

  line_status: text('line_status', { enum: ['ok', 'discrepancy'] }).default('ok'),

  rejection_reason: text('rejection_reason'),
  total_price: real('total_price').notNull(),
  notes: text('notes'),
  created_at: integer('created_at', { mode: 'timestamp' })
    .notNull()
    .$defaultFn(() => new Date()),
})

/**
 * Document Discrepancies (New V2)
 */
export const documentDiscrepancies = sqliteTable('document_discrepancies', {
  id: text('id').primaryKey().$defaultFn(() => crypto.randomUUID()),
  document_id: text('document_id').notNull().references(() => documents.id),
  document_item_id: text('document_item_id').notNull().references(() => documentItems.id),

  expected_qty: real('expected_qty').notNull(),
  actual_qty: real('actual_qty').notNull(),
  difference_qty: real('difference_qty').notNull(),

  reason_code: text('reason_code', { enum: ['shortage', 'damage', 'loss', 'count_error', 'custom'] }).notNull(),
  note: text('note'),
  resolution_type: text('resolution_type', { enum: ['waste', 'adjustment', 'supplier_claim', 'ignore'] }),

  reported_by: text('reported_by').notNull(),
  reported_at: integer('reported_at', { mode: 'timestamp' }).notNull().$defaultFn(() => new Date()),

  resolved: integer('resolved', { mode: 'boolean' }).default(false),
  resolved_by: text('resolved_by'),
  resolved_at: integer('resolved_at', { mode: 'timestamp' }),
})

/**
 * Document Audit Log (New V2)
 */
export const documentAuditLog = sqliteTable('document_audit_log', {
  id: text('id').primaryKey().$defaultFn(() => crypto.randomUUID()),
  document_id: text('document_id').notNull().references(() => documents.id),
  action: text('action', {
    enum: ['submit', 'approve', 'dispatch', 'receive', 'adjust', 'reconcile', 'reject', 'close']
  }).notNull(),

  from_status: text('from_status'),
  to_status: text('to_status'),

  performed_by: text('performed_by').notNull(),
  performed_by_role: text('performed_by_role'),
  performed_at: integer('performed_at', { mode: 'timestamp' }).notNull().$defaultFn(() => new Date()),

  snapshot: text('snapshot'), // JSON of values at the time
})

/**
 * Inventory Balances table - Snapshotted real-time balance
 */
export const inventoryBalances = sqliteTable(
  'inventory_balances',
  {
    branch_id: text('branch_id')
      .notNull()
      .references(() => branches.id),
    product_id: text('product_id')
      .notNull()
      .references(() => products.id),
    quantity: real('quantity').notNull().default(0),
    last_transaction_id: text('last_transaction_id'),
    last_updated_at: text('last_updated_at')
      .notNull()
      .$defaultFn(() => new Date().toISOString()),
    version: integer('version').notNull().default(1),
  },
  (table) => ({
    pk: index('idx_inventory_balances_pk').on(table.branch_id, table.product_id),
  })
)

/**
 * Event Groups table - For grouping related inventory operations
 */
export const eventGroups = sqliteTable('event_groups', {
  id: text('id').primaryKey().$defaultFn(() => crypto.randomUUID()),
  type: text('type', { enum: ['delivery', 'audit', 'shift_closure', 'return'] }).notNull(),
  status: text('status', { enum: ['pending', 'processing', 'completed', 'failed'] })
    .notNull()
    .default('pending'),
  metadata: text('metadata'), // JSON string
  created_by: text('created_by')
    .notNull()
    .references(() => users.id),
  created_at: text('created_at')
    .notNull()
    .$defaultFn(() => new Date().toISOString()),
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
    attendance_date: text('attendance_date').notNull(),
    check_in_time: text('check_in_time').notNull(),
    check_out_time: text('check_out_time'),
    work_hours: real('work_hours'),
    status: text('status', {
      enum: ['present', 'absent', 'late', 'half_day'],
    }).notNull(),
    notes: text('notes'),
    manager_notes: text('manager_notes'),
    penalty_status: text('penalty_status', {
      enum: ['none', 'warning', 'deduction']
    }).default('none'),
    penalty_amount: real('penalty_amount'),
    reviewed_by: text('reviewed_by').references(() => users.id),
    scheduled_shift: text('scheduled_shift'),
    delay_minutes: integer('delay_minutes').default(0),
    total_hours_worked: real('total_hours_worked'),
    created_by: text('created_by')
      .notNull()
      .references(() => users.id),
    created_at: text('created_at')
      .notNull()
      .$defaultFn(() => new Date().toISOString()),
    updated_at: text('updated_at')
      .notNull()
      .$defaultFn(() => new Date().toISOString()),
  },
  (table) => ({
    uniqueAttendanceIdx: index('idx_unique_attendance').on(
      table.user_id,
      table.attendance_date
    ),
  })
)

/**
 * Attendance Requests (Exemptions) table
 */
export const attendanceRequests = sqliteTable('attendance_requests', {
  id: text('id').primaryKey().$defaultFn(() => crypto.randomUUID()),
  user_id: text('user_id').notNull().references(() => users.id),
  branch_id: text('branch_id').notNull().references(() => branches.id),
  type: text('type', {
    enum: ['late_entry', 'early_exit', 'leave', 'remote_work', 'other']
  }).notNull(),
  request_date: text('request_date').notNull(), // The effective operational date
  reason: text('reason').notNull(),
  status: text('status', {
    enum: ['pending', 'approved', 'rejected']
  }).notNull().default('pending'),
  manager_notes: text('manager_notes'),
  reviewed_by: text('reviewed_by').references(() => users.id),
  created_at: text('created_at').notNull().$defaultFn(() => new Date().toISOString()),
  updated_at: text('updated_at').notNull().$defaultFn(() => new Date().toISOString()),
}, (table) => ({
  reqUserDateIdx: index('idx_att_req_user_date').on(table.user_id, table.request_date),
}))

/**
 * Employee Schedules table - Weekly schedule templates
 */
export const employeeSchedules = sqliteTable(
  'employee_schedules',
  {
    id: text('id').primaryKey().$defaultFn(() => crypto.randomUUID()),
    user_id: text('user_id')
      .notNull()
      .references(() => users.id),
    branch_id: text('branch_id')
      .notNull()
      .references(() => branches.id),
    day_of_week: integer('day_of_week').notNull(), // 0-6 (Sunday-Saturday)
    shift_type: text('shift_type', {
      enum: ['morning', 'evening', 'between', 'off'],
    }).notNull(),
    start_time: text('start_time'), // HH:MM
    end_time: text('end_time'), // HH:MM
    is_off: integer('is_off', { mode: 'boolean' }).notNull().default(false),
    created_at: text('created_at')
      .notNull()
      .$defaultFn(() => new Date().toISOString()),
    updated_at: text('updated_at')
      .notNull()
      .$defaultFn(() => new Date().toISOString()),
  },
  (table) => ({
    userDayIdx: index('idx_employee_schedules_user_day').on(
      table.user_id,
      table.day_of_week
    ),
  })
)

/**
 * Tasks table
 */
export const tasks = sqliteTable('tasks', {
  id: text('id').primaryKey().$defaultFn(() => crypto.randomUUID()),
  group_id: text('group_id'), // Link shared tasks across branches
  title: text('title').notNull(),
  description: text('description'),
  assigned_to: text('assigned_to').notNull().references(() => users.id),
  branch_id: text('branch_id').notNull().references(() => branches.id),
  status: text('status', {
    enum: ['pending', 'in_progress', 'completed', 'cancelled'],
  })
    .notNull()
    .default('pending'),
  priority: text('priority', { enum: ['low', 'medium', 'high', 'urgent'] })
    .notNull()
    .default('medium'),
  due_date: text('due_date').notNull(),
  completed_at: text('completed_at'),
  notes: text('notes'),
  created_by: text('created_by').notNull().references(() => users.id),
  created_at: text('created_at')
    .notNull()
    .$defaultFn(() => new Date().toISOString()),
  updated_at: text('updated_at')
    .notNull()
    .$defaultFn(() => new Date().toISOString()),
  task_type: text('task_type').default('one_time'),
  task_value: integer('task_value').default(70),
  actual_points_earned: integer('actual_points_earned'),
  completion_rate: integer('completion_rate'),
  manager_notes: text('manager_notes'),
  employee_notes: text('employee_notes'),
  completion_time_minutes: integer('completion_time_minutes'),
  recurrence_pattern: text('recurrence_pattern'),
  scheduled_date: text('scheduled_date'),
  assigned_at: text('assigned_at'),
  started_at: text('started_at'),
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
  created_at: text('created_at')
    .notNull()
    .$defaultFn(() => new Date().toISOString()),
  updated_at: text('updated_at')
    .notNull()
    .$defaultFn(() => new Date().toISOString()),
})

/**
 * Employee task entries - HR / Payroll / Productivity
 */
/**
 * Employee Task Entries - Used for HR/payroll performance tracking
 */
export const employeeTaskEntries = sqliteTable('employee_task_entries', {
  id: text('id').primaryKey().$defaultFn(() => crypto.randomUUID()),
  employee_id: text('employee_id').notNull().references(() => users.id),
  branch_id: text('branch_id').notNull().references(() => branches.id),
  task_definition_id: text('task_definition_id').notNull().references(() => taskDefinitions.id),
  task_value: real('task_value').notNull(),
  rate: real('rate').notNull(),
  points: real('points').notNull(),
  timestamp: integer('timestamp', { mode: 'timestamp' }).notNull(),
  status: text('status', { enum: ['pending', 'approved', 'rejected'] }).default('pending'),
  notes: text('notes'),
  created_by: text('created_by').notNull().references(() => users.id),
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
    read_at: text('read_at'),
    created_at: text('created_at')
      .notNull()
      .$defaultFn(() => new Date().toISOString()),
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
    created_at: text('created_at')
      .notNull()
      .$defaultFn(() => new Date().toISOString()),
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
  updated_at: text('updated_at')
    .notNull()
    .$defaultFn(() => new Date().toISOString()),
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
  created_at: text('created_at')
    .notNull()
    .$defaultFn(() => new Date().toISOString()),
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
    created_at: text('created_at')
      .notNull()
      .$defaultFn(() => new Date().toISOString()),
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

export type Document = typeof documents.$inferSelect
export type NewDocument = typeof documents.$inferInsert

export type DocumentItem = typeof documentItems.$inferSelect
export type NewDocumentItem = typeof documentItems.$inferInsert

export type InventoryBalance = typeof inventoryBalances.$inferSelect
export type NewInventoryBalance = typeof inventoryBalances.$inferInsert

export type EventGroup = typeof eventGroups.$inferSelect
export type NewEventGroup = typeof eventGroups.$inferInsert

export type UserTransaction = typeof userTransactions.$inferSelect
export type NewUserTransaction = typeof userTransactions.$inferInsert

/**
 * Payroll Runs table
 */
export const payrollRuns = sqliteTable('payroll_runs', {
  id: text('id').primaryKey().$defaultFn(() => crypto.randomUUID()),
  start_date: text('start_date').notNull(),
  end_date: text('end_date').notNull(),
  run_date: text('run_date').notNull(),
  status: text('status', { enum: ['draft', 'locked', 'paid'] }).notNull().default('draft'),
  created_by: text('created_by').notNull().references(() => users.id),
  created_at: text('created_at').notNull().$defaultFn(() => new Date().toISOString()),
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
  created_at: text('created_at').notNull().$defaultFn(() => new Date().toISOString()),
});