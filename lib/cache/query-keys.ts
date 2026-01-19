/**
 * Centralized query keys for React Query caching
 * This ensures consistent cache invalidation across the application
 */

export const queryKeys = {
  // Branches
  branches: {
    all: ['branches'] as const,
    list: () => [...queryKeys.branches.all, 'list'] as const,
    detail: (id: string) => [...queryKeys.branches.all, 'detail', id] as const,
  },

  // Products
  products: {
    all: ['products'] as const,
    list: (filters?: Record<string, any>) =>
      [...queryKeys.products.all, 'list', filters] as const,
    detail: (id: string) => [...queryKeys.products.all, 'detail', id] as const,
    search: (query: string) =>
      [...queryKeys.products.all, 'search', query] as const,
  },

  // Categories
  categories: {
    all: ['categories'] as const,
    list: () => [...queryKeys.categories.all, 'list'] as const,
    tree: () => [...queryKeys.categories.all, 'tree'] as const,
    detail: (id: string) =>
      [...queryKeys.categories.all, 'detail', id] as const,
  },

  // Inventory
  inventory: {
    all: ['inventory'] as const,
    balances: (branchId?: string) =>
      [...queryKeys.inventory.all, 'balances', branchId] as const,
    movements: (filters?: Record<string, any>) =>
      [...queryKeys.inventory.all, 'movements', filters] as const,
    balance: (productId: string, branchId: string) =>
      [...queryKeys.inventory.all, 'balance', productId, branchId] as const,
  },

  // Snapshots
  snapshots: {
    all: ['snapshots'] as const,
    list: (filters?: Record<string, any>) =>
      [...queryKeys.snapshots.all, 'list', filters] as const,
    detail: (id: string) => [...queryKeys.snapshots.all, 'detail', id] as const,
    variance: (filters?: Record<string, any>) =>
      [...queryKeys.snapshots.all, 'variance', filters] as const,
  },

  // Documents
  documents: {
    all: ['documents'] as const,
    list: (filters?: Record<string, any>) =>
      [...queryKeys.documents.all, 'list', filters] as const,
    detail: (id: string) => [...queryKeys.documents.all, 'detail', id] as const,
  },

  // Sales
  sales: {
    all: ['sales'] as const,
    list: (filters?: Record<string, any>) =>
      [...queryKeys.sales.all, 'list', filters] as const,
    detail: (id: string) => [...queryKeys.sales.all, 'detail', id] as const,
    reports: (filters?: Record<string, any>) =>
      [...queryKeys.sales.all, 'reports', filters] as const,
  },

  // Shifts
  shifts: {
    all: ['shifts'] as const,
    list: (filters?: Record<string, any>) =>
      [...queryKeys.shifts.all, 'list', filters] as const,
    detail: (id: string) => [...queryKeys.shifts.all, 'detail', id] as const,
    active: (cashierId: string) =>
      [...queryKeys.shifts.all, 'active', cashierId] as const,
  },

  // Attendance
  attendance: {
    all: ['attendance'] as const,
    list: (filters?: Record<string, any>) =>
      [...queryKeys.attendance.all, 'list', filters] as const,
    detail: (id: string) => [...queryKeys.attendance.all, 'detail', id] as const,
    stats: (filters?: Record<string, any>) =>
      [...queryKeys.attendance.all, 'stats', filters] as const,
  },

  // Tasks
  tasks: {
    all: ['tasks'] as const,
    list: (filters?: Record<string, any>) =>
      [...queryKeys.tasks.all, 'list', filters] as const,
    detail: (id: string) => [...queryKeys.tasks.all, 'detail', id] as const,
    overdue: () => [...queryKeys.tasks.all, 'overdue'] as const,
  },

  // Notifications
  notifications: {
    all: ['notifications'] as const,
    list: (userId: string) =>
      [...queryKeys.notifications.all, 'list', userId] as const,
    unreadCount: (userId: string) =>
      [...queryKeys.notifications.all, 'unreadCount', userId] as const,
  },

  // Audit Logs
  auditLogs: {
    all: ['auditLogs'] as const,
    list: (filters?: Record<string, any>) =>
      [...queryKeys.auditLogs.all, 'list', filters] as const,
  },

  // Reports
  reports: {
    all: ['reports'] as const,
    inventory: (filters?: Record<string, any>) =>
      [...queryKeys.reports.all, 'inventory', filters] as const,
    sales: (filters?: Record<string, any>) =>
      [...queryKeys.reports.all, 'sales', filters] as const,
    variance: (filters?: Record<string, any>) =>
      [...queryKeys.reports.all, 'variance', filters] as const,
    cashFlow: (filters?: Record<string, any>) =>
      [...queryKeys.reports.all, 'cashFlow', filters] as const,
    kpis: () => [...queryKeys.reports.all, 'kpis'] as const,
  },

  // Settings
  settings: {
    all: ['settings'] as const,
    list: () => [...queryKeys.settings.all, 'list'] as const,
    detail: (key: string) => [...queryKeys.settings.all, 'detail', key] as const,
  },

  // Users
  users: {
    all: ['users'] as const,
    list: () => [...queryKeys.users.all, 'list'] as const,
    detail: (id: string) => [...queryKeys.users.all, 'detail', id] as const,
    current: () => [...queryKeys.users.all, 'current'] as const,
  },
} as const
