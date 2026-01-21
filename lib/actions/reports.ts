'use server'

import { auth } from '@clerk/nextjs/server'
import { shouldSkipAuth, DEV_MOCK_USER } from '@/lib/config'

// Auth helper that respects dev mode bypass
async function getServerUserId(): Promise<string | null> {
  if (shouldSkipAuth()) {
    return DEV_MOCK_USER.clerk_id
  }
  const { userId } = await auth()
  return userId
}
import { api } from '@/lib/api-client'

// ============================================================================
// Types
// ============================================================================

export interface ReportFilters {
  date_from?: Date
  date_to?: Date
  branch_ids?: string[]
  category_ids?: string[]
  product_ids?: string[]
}

export interface InventoryReportItem {
  product_id: string
  product_code: string
  product_name: string
  category_name: string
  branch_id: string
  branch_name: string
  current_balance: number
  unit: string
  cost_price: number
  selling_price: number
  inventory_value: number
  reorder_point: number
  below_reorder: boolean
}

export interface SalesReportItem {
  date: string
  branch_id: string
  branch_name: string
  product_id: string
  product_code: string
  product_name: string
  category_name: string
  quantity_sold: number
  revenue: number
  cost: number
  profit: number
}

export interface VarianceReportItem {
  snapshot_date: string
  branch_id: string
  branch_name: string
  product_id: string
  product_code: string
  product_name: string
  morning_count: number
  evening_count: number
  expected_closing: number
  actual_closing: number
  variance: number
  variance: number
  variance_percentage: number
}

export interface DashboardKPIs {
  today_sales: number
  today_transactions: number
  active_shifts: number
  low_stock_alerts: number
  pending_approvals: number
  recent_sales: {
    id: string
    sale_number: string
    sale_date: string
    total_amount: number
    branch_name: string
    cashier_name: string
  }[]
  top_products_today: {
    product_id: string
    product_name: string
    quantity_sold: number
    revenue: number
  }[]
}

// ============================================================================
// Inventory Report
// ============================================================================

export async function getInventoryReport(
  filters: ReportFilters = {}
): Promise<{ success: boolean; data?: InventoryReportItem[]; error?: string }> {
  try {
    const { userId } = await auth()
    if (!userId) {
      return { success: false, error: 'Unauthorized' }
    }

    // Get data from worker API
    const response = await api.post('/api/reports/inventory', {
      filters,
    })

    if (!response.success) {
      throw new Error(response.error || 'Failed to fetch inventory report')
    }

    return { success: true, data: response.data }
  } catch (error) {
    console.error('Error fetching inventory report:', error)
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to fetch inventory report',
    }
  }
}

// ============================================================================
// Sales Report
// ============================================================================

export async function getSalesReport(
  filters: ReportFilters = {}
): Promise<{ success: boolean; data?: SalesReportItem[]; error?: string }> {
  try {
    const { userId } = await auth()
    if (!userId) {
      return { success: false, error: 'Unauthorized' }
    }

    // Get data from worker API
    const response = await api.post('/api/reports/sales', {
      filters,
    })

    if (!response.success) {
      throw new Error(response.error || 'Failed to fetch sales report')
    }

    return { success: true, data: response.data }
  } catch (error) {
    console.error('Error fetching sales report:', error)
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to fetch sales report',
    }
  }
}

// ============================================================================
// Variance Report
// ============================================================================

export async function getVarianceReport(
  filters: ReportFilters = {}
): Promise<{ success: boolean; data?: VarianceReportItem[]; error?: string }> {
  try {
    const { userId } = await auth()
    if (!userId) {
      return { success: false, error: 'Unauthorized' }
    }

    // Get data from worker API
    const response = await api.post('/api/reports/variance', {
      filters,
    })

    if (!response.success) {
      throw new Error(response.error || 'Failed to fetch variance report')
    }

    return { success: true, data: response.data }
  } catch (error) {
    console.error('Error fetching variance report:', error)
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to fetch variance report',
    }
  }
}

// ============================================================================
// Export Functions
// ============================================================================

export async function exportInventoryReport(
  filters: ReportFilters = {},
  format: 'csv' | 'excel' = 'csv'
): Promise<{ success: boolean; data?: string; error?: string }> {
  try {
    const report = await getInventoryReport(filters)
    if (!report.success || !report.data) {
      return { success: false, error: report.error || 'Failed to get report data' }
    }

    // Convert to CSV format
    const headers = [
      'Product ID',
      'Product Code',
      'Product Name',
      'Category',
      'Branch',
      'Current Balance',
      'Unit',
      'Cost Price',
      'Selling Price',
      'Inventory Value',
      'Reorder Point',
      'Below Reorder',
    ]

    const csvData = report.data.map((item: InventoryReportItem) => [
      item.product_id,
      item.product_code,
      item.product_name,
      item.category_name,
      item.branch_name,
      item.current_balance.toString(),
      item.unit,
      item.cost_price.toString(),
      item.selling_price.toString(),
      item.inventory_value.toString(),
      item.reorder_point.toString(),
      item.below_reorder.toString(),
    ])

    const csvContent = [headers, ...csvData]
      .map((row) => row.join(','))
      .join('\n')

    return { success: true, data: csvContent }
  } catch (error) {
    console.error('Error exporting inventory report:', error)
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to export inventory report',
    }
  }
}

export async function exportSalesReport(
  filters: ReportFilters = {},
  format: 'csv' | 'excel' = 'csv'
): Promise<{ success: boolean; data?: string; error?: string }> {
  try {
    const report = await getSalesReport(filters)
    if (!report.success || !report.data) {
      return { success: false, error: report.error || 'Failed to get report data' }
    }

    // Convert to CSV format
    const headers = [
      'Date',
      'Branch',
      'Product ID',
      'Product Code',
      'Product Name',
      'Category',
      'Quantity Sold',
      'Revenue',
      'Cost',
      'Profit',
    ]

    const csvData = report.data.map((item: SalesReportItem) => [
      item.date,
      item.branch_name,
      item.product_id,
      item.product_code,
      item.product_name,
      item.category_name,
      item.quantity_sold.toString(),
      item.revenue.toString(),
      item.cost.toString(),
      item.profit.toString(),
    ])

    const csvContent = [headers, ...csvData]
      .map((row) => row.join(','))
      .join('\n')

    return { success: true, data: csvContent }
  } catch (error) {
    console.error('Error exporting sales report:', error)
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to export sales report',
    }
  }
}

// ============================================================================
// Dashboard Summary
// ============================================================================

export async function getReportSummary(
  filters: ReportFilters = {}
): Promise<{ success: boolean; data?: DashboardKPIs; error?: string }> {
  try {
    const { userId } = await auth()
    if (!userId) {
      return { success: false, error: 'Unauthorized' }
    }

    // Get data from worker API
    const response = await api.get('/api/reports/dashboard')

    if (!response.success) {
      throw new Error(response.error?.message || 'Failed to fetch dashboard summary')
    }

    return { success: true, data: response.data }
  } catch (error) {
    console.error('Error fetching dashboard summary:', error)
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to fetch dashboard summary',
    }
  }
}
