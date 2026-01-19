'use server'

import { auth } from '@clerk/nextjs/server'
import { getDb } from '@/lib/db'
import {
  products,
  branches,
  inventoryMovements,
  sales,
  saleItems,
  inventoryDailySnapshots,
  cashShifts,
  shiftExpenses,
  categories,
} from '@/db/schema'
import { eq, and, gte, lte, sql, desc, asc, inArray } from 'drizzle-orm'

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
  variance: number
  variance_percentage: number
  status: string
}

export interface CashFlowReportItem {
  shift_date: string
  branch_id: string
  branch_name: string
  cashier_name: string
  opening_balance: number
  closing_balance: number
  expected_closing: number
  variance: number
  total_sales: number
  total_expenses: number
  cash_sales: number
  card_sales: number
}

// ============================================================================
// Inventory Report
// ============================================================================

export async function getInventoryReport(filters: ReportFilters = {}) {
  try {
    const { userId } = await auth()
    if (!userId) {
      return { success: false, error: 'Unauthorized' }
    }

    // @ts-expect-error - D1 binding will be available in Cloudflare Workers context
    const db = getDb(globalThis.DB)

    // Build the query with filters
    const conditions = []

    if (filters.branch_ids && filters.branch_ids.length > 0) {
      conditions.push(inArray(branches.id, filters.branch_ids))
    }

    if (filters.category_ids && filters.category_ids.length > 0) {
      conditions.push(inArray(products.category_id, filters.category_ids))
    }

    if (filters.product_ids && filters.product_ids.length > 0) {
      conditions.push(inArray(products.id, filters.product_ids))
    }

    // Get current inventory balances by product and branch
    const inventoryData = await db
      .select({
        product_id: products.id,
        product_code: products.code,
        product_name: products.name,
        category_name: categories.name,
        branch_id: branches.id,
        branch_name: branches.name,
        current_balance: sql<number>`COALESCE(SUM(${inventoryMovements.quantity}), 0)`,
        unit: products.unit,
        cost_price: products.cost_price,
        selling_price: products.selling_price,
        reorder_point: products.reorder_point,
      })
      .from(products)
      .leftJoin(categories, eq(products.category_id, categories.id))
      .leftJoin(
        inventoryMovements,
        eq(products.id, inventoryMovements.product_id)
      )
      .leftJoin(branches, eq(inventoryMovements.branch_id, branches.id))
      .where(conditions.length > 0 ? and(...conditions) : undefined)
      .groupBy(
        products.id,
        products.code,
        products.name,
        categories.name,
        branches.id,
        branches.name,
        products.unit,
        products.cost_price,
        products.selling_price,
        products.reorder_point
      )

    // Calculate inventory value and check reorder point
    const reportData: InventoryReportItem[] = inventoryData.map((item) => ({
      product_id: item.product_id,
      product_code: item.product_code,
      product_name: item.product_name,
      category_name: item.category_name || 'Uncategorized',
      branch_id: item.branch_id || '',
      branch_name: item.branch_name || '',
      current_balance: item.current_balance,
      unit: item.unit,
      cost_price: item.cost_price,
      selling_price: item.selling_price,
      inventory_value: item.current_balance * item.cost_price,
      reorder_point: item.reorder_point || 0,
      below_reorder: item.current_balance < (item.reorder_point || 0),
    }))

    return { success: true, data: reportData }
  } catch (error) {
    console.error('Error generating inventory report:', error)
    return { success: false, error: 'Failed to generate inventory report' }
  }
}

// ============================================================================
// Sales Report
// ============================================================================

export async function getSalesReport(filters: ReportFilters = {}) {
  try {
    const { userId } = await auth()
    if (!userId) {
      return { success: false, error: 'Unauthorized' }
    }

    // @ts-expect-error - D1 binding will be available in Cloudflare Workers context
    const db = getDb(globalThis.DB)

    // Build the query with filters
    const conditions = []

    if (filters.date_from) {
      const dateFrom = filters.date_from instanceof Date 
        ? filters.date_from 
        : new Date(filters.date_from)
      conditions.push(gte(sales.sale_date, dateFrom))
    }

    if (filters.date_to) {
      const dateTo = filters.date_to instanceof Date 
        ? filters.date_to 
        : new Date(filters.date_to)
      conditions.push(lte(sales.sale_date, dateTo))
    }

    if (filters.branch_ids && filters.branch_ids.length > 0) {
      conditions.push(inArray(sales.branch_id, filters.branch_ids))
    }

    if (filters.category_ids && filters.category_ids.length > 0) {
      conditions.push(inArray(products.category_id, filters.category_ids))
    }

    if (filters.product_ids && filters.product_ids.length > 0) {
      conditions.push(inArray(saleItems.product_id, filters.product_ids))
    }

    // Get sales data with product details
    const salesData = await db
      .select({
        date: sales.sale_date,
        branch_id: sales.branch_id,
        branch_name: branches.name,
        product_id: products.id,
        product_code: products.code,
        product_name: products.name,
        category_name: categories.name,
        quantity_sold: sql<number>`SUM(${saleItems.quantity})`,
        revenue: sql<number>`SUM(${saleItems.total_price})`,
        cost_price: products.cost_price,
      })
      .from(sales)
      .innerJoin(branches, eq(sales.branch_id, branches.id))
      .innerJoin(saleItems, eq(sales.id, saleItems.sale_id))
      .innerJoin(products, eq(saleItems.product_id, products.id))
      .leftJoin(categories, eq(products.category_id, categories.id))
      .where(conditions.length > 0 ? and(...conditions) : undefined)
      .groupBy(
        sales.sale_date,
        sales.branch_id,
        branches.name,
        products.id,
        products.code,
        products.name,
        categories.name,
        products.cost_price
      )
      .orderBy(desc(sales.sale_date))

    // Calculate profit
    const reportData: SalesReportItem[] = salesData.map((item) => {
      const cost = item.quantity_sold * item.cost_price
      const profit = item.revenue - cost
      return {
        date: new Date(item.date).toISOString().split('T')[0],
        branch_id: item.branch_id,
        branch_name: item.branch_name,
        product_id: item.product_id,
        product_code: item.product_code,
        product_name: item.product_name,
        category_name: item.category_name || 'Uncategorized',
        quantity_sold: item.quantity_sold,
        revenue: item.revenue,
        cost,
        profit,
      }
    })

    return { success: true, data: reportData }
  } catch (error) {
    console.error('Error generating sales report:', error)
    return { success: false, error: 'Failed to generate sales report' }
  }
}

// ============================================================================
// Variance Report
// ============================================================================

export async function getVarianceReport(filters: ReportFilters = {}) {
  try {
    const { userId } = await auth()
    if (!userId) {
      return { success: false, error: 'Unauthorized' }
    }

    // @ts-expect-error - D1 binding will be available in Cloudflare Workers context
    const db = getDb(globalThis.DB)

    // Build the query with filters
    const conditions = []

    if (filters.date_from) {
      const dateFrom = filters.date_from instanceof Date 
        ? filters.date_from 
        : new Date(filters.date_from)
      conditions.push(
        gte(inventoryDailySnapshots.snapshot_date, dateFrom)
      )
    }

    if (filters.date_to) {
      const dateTo = filters.date_to instanceof Date 
        ? filters.date_to 
        : new Date(filters.date_to)
      conditions.push(
        lte(inventoryDailySnapshots.snapshot_date, dateTo)
      )
    }

    if (filters.branch_ids && filters.branch_ids.length > 0) {
      conditions.push(
        inArray(inventoryDailySnapshots.branch_id, filters.branch_ids)
      )
    }

    if (filters.category_ids && filters.category_ids.length > 0) {
      conditions.push(inArray(products.category_id, filters.category_ids))
    }

    if (filters.product_ids && filters.product_ids.length > 0) {
      conditions.push(
        inArray(inventoryDailySnapshots.product_id, filters.product_ids)
      )
    }

    // Get variance data
    const varianceData = await db
      .select({
        snapshot_date: inventoryDailySnapshots.snapshot_date,
        branch_id: inventoryDailySnapshots.branch_id,
        branch_name: branches.name,
        product_id: inventoryDailySnapshots.product_id,
        product_code: products.code,
        product_name: products.name,
        morning_count: inventoryDailySnapshots.morning_count,
        evening_count: inventoryDailySnapshots.evening_count,
        expected_closing: inventoryDailySnapshots.expected_closing,
        variance: inventoryDailySnapshots.variance,
        variance_percentage: inventoryDailySnapshots.variance_percentage,
        status: inventoryDailySnapshots.status,
      })
      .from(inventoryDailySnapshots)
      .innerJoin(
        branches,
        eq(inventoryDailySnapshots.branch_id, branches.id)
      )
      .innerJoin(
        products,
        eq(inventoryDailySnapshots.product_id, products.id)
      )
      .where(conditions.length > 0 ? and(...conditions) : undefined)
      .orderBy(desc(inventoryDailySnapshots.snapshot_date))

    const reportData: VarianceReportItem[] = varianceData.map((item) => ({
      snapshot_date: new Date(item.snapshot_date).toISOString().split('T')[0],
      branch_id: item.branch_id,
      branch_name: item.branch_name,
      product_id: item.product_id,
      product_code: item.product_code,
      product_name: item.product_name,
      morning_count: item.morning_count,
      evening_count: item.evening_count,
      expected_closing: item.expected_closing,
      variance: item.variance,
      variance_percentage: item.variance_percentage,
      status: item.status,
    }))

    return { success: true, data: reportData }
  } catch (error) {
    console.error('Error generating variance report:', error)
    return { success: false, error: 'Failed to generate variance report' }
  }
}

// ============================================================================
// Cash Flow Report
// ============================================================================

export async function getCashFlowReport(filters: ReportFilters = {}) {
  try {
    const { userId } = await auth()
    if (!userId) {
      return { success: false, error: 'Unauthorized' }
    }

    // @ts-expect-error - D1 binding will be available in Cloudflare Workers context
    const db = getDb(globalThis.DB)

    // Build the query with filters
    const conditions = []

    if (filters.date_from) {
      const dateFrom = filters.date_from instanceof Date 
        ? filters.date_from 
        : new Date(filters.date_from)
      conditions.push(gte(cashShifts.shift_date, dateFrom))
    }

    if (filters.date_to) {
      const dateTo = filters.date_to instanceof Date 
        ? filters.date_to 
        : new Date(filters.date_to)
      conditions.push(lte(cashShifts.shift_date, dateTo))
    }

    if (filters.branch_ids && filters.branch_ids.length > 0) {
      conditions.push(inArray(cashShifts.branch_id, filters.branch_ids))
    }

    // Get cash flow data
    const cashFlowData = await db
      .select({
        shift_date: cashShifts.shift_date,
        branch_id: cashShifts.branch_id,
        branch_name: branches.name,
        cashier_name: sql<string>`'Cashier'`, // TODO: Join with users table
        opening_balance: cashShifts.opening_balance,
        closing_balance: cashShifts.closing_balance,
        expected_closing: cashShifts.expected_closing,
        variance: cashShifts.variance,
        total_sales: cashShifts.total_sales,
        total_expenses: cashShifts.total_expenses,
        cash_sales: sql<number>`COALESCE(${cashShifts.total_sales}, 0)`, // Simplified - should calculate from sales
        card_sales: sql<number>`0`, // Simplified - should calculate from sales
      })
      .from(cashShifts)
      .innerJoin(branches, eq(cashShifts.branch_id, branches.id))
      .where(conditions.length > 0 ? and(...conditions) : undefined)
      .orderBy(desc(cashShifts.shift_date))

    const reportData: CashFlowReportItem[] = cashFlowData.map((item) => ({
      shift_date: new Date(item.shift_date).toISOString().split('T')[0],
      branch_id: item.branch_id,
      branch_name: item.branch_name,
      cashier_name: item.cashier_name,
      opening_balance: item.opening_balance,
      closing_balance: item.closing_balance || 0,
      expected_closing: item.expected_closing || 0,
      variance: item.variance || 0,
      total_sales: item.total_sales || 0,
      total_expenses: item.total_expenses || 0,
      cash_sales: item.cash_sales,
      card_sales: item.card_sales,
    }))

    return { success: true, data: reportData }
  } catch (error) {
    console.error('Error generating cash flow report:', error)
    return { success: false, error: 'Failed to generate cash flow report' }
  }
}

// ============================================================================
// Report Summary Statistics
// ============================================================================

export async function getReportSummary(filters: ReportFilters = {}) {
  try {
    const { userId } = await auth()
    if (!userId) {
      return { success: false, error: 'Unauthorized' }
    }

    // Get all reports
    const [inventoryResult, salesResult, varianceResult, cashFlowResult] =
      await Promise.all([
        getInventoryReport(filters),
        getSalesReport(filters),
        getVarianceReport(filters),
        getCashFlowReport(filters),
      ])

    if (
      !inventoryResult.success ||
      !salesResult.success ||
      !varianceResult.success ||
      !cashFlowResult.success
    ) {
      return { success: false, error: 'Failed to generate report summary' }
    }

    // Calculate summary statistics
    const totalInventoryValue = inventoryResult.data.reduce(
      (sum, item) => sum + item.inventory_value,
      0
    )

    const totalRevenue = salesResult.data.reduce(
      (sum, item) => sum + item.revenue,
      0
    )

    const totalProfit = salesResult.data.reduce(
      (sum, item) => sum + item.profit,
      0
    )

    const averageVariancePercentage =
      varianceResult.data.length > 0
        ? varianceResult.data.reduce(
            (sum, item) => sum + Math.abs(item.variance_percentage),
            0
          ) / varianceResult.data.length
        : 0

    const totalCashFlow = cashFlowResult.data.reduce(
      (sum, item) => sum + item.total_sales - item.total_expenses,
      0
    )

    const lowStockItems = inventoryResult.data.filter(
      (item) => item.below_reorder
    ).length

    const criticalVariances = varianceResult.data.filter(
      (item) => Math.abs(item.variance_percentage) > 5
    ).length

    return {
      success: true,
      data: {
        total_inventory_value: totalInventoryValue,
        total_revenue: totalRevenue,
        total_profit: totalProfit,
        profit_margin: totalRevenue > 0 ? (totalProfit / totalRevenue) * 100 : 0,
        average_variance_percentage: averageVariancePercentage,
        total_cash_flow: totalCashFlow,
        low_stock_items: lowStockItems,
        critical_variances: criticalVariances,
      },
    }
  } catch (error) {
    console.error('Error generating report summary:', error)
    return { success: false, error: 'Failed to generate report summary' }
  }
}
