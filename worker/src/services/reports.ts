/**
 * Reports Service
 * 
 * Business logic for generating reports and analytics
 */

import { eq, and, gte, lte, sum, count, sql, desc } from 'drizzle-orm';
import { getDatabase, schema } from '../db';
import { Env } from '../types/env';
import { getOperationalDate } from '../utils/date-utils';

/**
 * Sales report data
 */
export interface SalesReport {
  total_sales: number;
  total_transactions: number;
  average_transaction: number;
  cash_sales: number;
  card_sales: number;
  sales_by_branch: {
    branch_id: string;
    branch_name: string;
    total_sales: number;
    transaction_count: number;
  }[];
  sales_by_product: {
    product_id: string;
    product_name: string;
    quantity_sold: number;
    total_revenue: number;
  }[];
  sales_by_day: {
    date: string;
    total_sales: number;
    transaction_count: number;
  }[];
}

/**
 * Variance report data
 */
export interface VarianceReportItem {
  snapshot_date: string;
  branch_id: string;
  branch_name: string;
  product_id: string;
  product_code: string;
  product_name: string;
  morning_count: number;
  evening_count: number;
  expected_closing: number;
  actual_closing: number;
  variance: number;
  variance_percentage: number;
}

export interface DailyInventoryReport {
  date: string;
  branch_name: string;
  items: {
    product_name: string;
    product_code: string;
    opening_balance: number;
    inflows: number;
    outflows: number;
    waste: number;
    returns: number;
    expected_closing: number;
    closing_balance: number;
    variance: number;
    notes: string;
  }[];
}

export interface MonthlyInventoryReport {
  month: string;
  branch_name: string;
  total_inflows: number;
  total_outflows: number;
  net_consumption: number;
  total_variance: number;
  top_variance_reasons: { reason: string; count: number }[];
  daily_trends: { date: string; balance: number }[];
}

/**
 * Inventory report data
 */
export interface InventoryReport {
  total_products: number;
  low_stock_items: number;
  out_of_stock_items: number;
  total_inventory_value: number;
  inventory_by_branch: {
    branch_id: string;
    branch_name: string;
    product_count: number;
    total_value: number;
    low_stock_count: number;
  }[];
  inventory_by_category: {
    category_id: string | null;
    category_name: string | null;
    product_count: number;
    total_value: number;
  }[];
  top_moving_products: {
    product_id: string;
    product_name: string;
    total_movements: number;
    net_quantity: number;
  }[];
}

/**
 * Dashboard metrics
 */
export interface DashboardMetrics {
  today_sales: number;
  today_transactions: number;
  active_shifts: number;
  low_stock_alerts: number;
  pending_approvals: number;
  recent_sales: {
    id: string;
    sale_number: string;
    sale_date: Date;
    total_amount: number;
    branch_name: string;
    cashier_name: string;
  }[];
  top_products_today: {
    product_id: string;
    product_name: string;
    quantity_sold: number;
    revenue: number;
  }[];
}

/**
 * Get sales report with date range filtering
 */
export async function getSalesReport(
  _env: Env,
  options: {
    start_date?: Date;
    end_date?: Date;
    branch_id?: string;
  } = {}
): Promise<SalesReport> {
  const db = getDatabase();

  // Build where conditions
  const conditions = [];

  if (options.start_date) {
    conditions.push(gte(schema.sales.sale_date, options.start_date.toISOString()));
  }

  if (options.end_date) {
    conditions.push(lte(schema.sales.sale_date, options.end_date.toISOString()));
  }

  if (options.branch_id) {
    conditions.push(eq(schema.sales.branch_id, options.branch_id));
  }

  // Get overall totals
  const totalsResult = await db
    .select({
      total_sales: sum(schema.sales.total_amount),
      total_transactions: count(),
      cash_sales: sum(schema.sales.cash_amount),
      card_sales: sum(schema.sales.card_amount),
    })
    .from(schema.sales)
    .where(conditions.length > 0 ? and(...conditions) : undefined)
    .get();

  const total_sales = Number(totalsResult?.total_sales ?? 0);
  const total_transactions = Number(totalsResult?.total_transactions ?? 0);
  const cash_sales = Number(totalsResult?.cash_sales ?? 0);
  const card_sales = Number(totalsResult?.card_sales ?? 0);
  const average_transaction = total_transactions > 0 ? total_sales / total_transactions : 0;

  // Get sales by branch
  const salesByBranchQuery = db
    .select({
      branch_id: schema.sales.branch_id,
      branch_name: schema.branches.name,
      total_sales: sum(schema.sales.total_amount),
      transaction_count: count(),
    })
    .from(schema.sales)
    .leftJoin(schema.branches, eq(schema.sales.branch_id, schema.branches.id))
    .groupBy(schema.sales.branch_id, schema.branches.name);

  if (conditions.length > 0) {
    salesByBranchQuery.where(and(...conditions));
  }

  const salesByBranchRaw = await salesByBranchQuery.all();
  const sales_by_branch = salesByBranchRaw.map((row) => ({
    branch_id: row.branch_id,
    branch_name: row.branch_name || 'Unknown',
    total_sales: Number(row.total_sales ?? 0),
    transaction_count: Number(row.transaction_count ?? 0),
  }));

  // Get sales by product
  const salesByProductQuery = db
    .select({
      product_id: schema.saleItems.product_id,
      product_name: schema.products.name,
      quantity_sold: sum(schema.saleItems.quantity),
      total_revenue: sum(schema.saleItems.total_price),
    })
    .from(schema.saleItems)
    .leftJoin(schema.sales, eq(schema.saleItems.sale_id, schema.sales.id))
    .leftJoin(schema.products, eq(schema.saleItems.product_id, schema.products.id))
    .groupBy(schema.saleItems.product_id, schema.products.name);

  if (conditions.length > 0) {
    salesByProductQuery.where(and(...conditions));
  }

  const salesByProductRaw = await salesByProductQuery.all();
  const sales_by_product = salesByProductRaw.map((row) => ({
    product_id: row.product_id,
    product_name: row.product_name || 'Unknown',
    quantity_sold: Number(row.quantity_sold ?? 0),
    total_revenue: Number(row.total_revenue ?? 0),
  }));

  // Get sales by day
  const salesByDayQuery = db
    .select({
      date: sql<string>`date(${schema.sales.sale_date})`,
      total_sales: sum(schema.sales.total_amount),
      transaction_count: count(),
    })
    .from(schema.sales)
    .groupBy(sql`date(${schema.sales.sale_date})`);

  if (conditions.length > 0) {
    salesByDayQuery.where(and(...conditions));
  }

  const salesByDayRaw = await salesByDayQuery.all();
  const sales_by_day = salesByDayRaw.map((row) => ({
    date: row.date,
    total_sales: Number(row.total_sales ?? 0),
    transaction_count: Number(row.transaction_count ?? 0),
  }));

  return {
    total_sales,
    total_transactions,
    average_transaction,
    cash_sales,
    card_sales,
    sales_by_branch,
    sales_by_product,
    sales_by_day,
  };
}

/**
 * Get inventory report
 */
export async function getInventoryReport(
  _env: Env,
  options: {
    branch_id?: string;
  } = {}
): Promise<InventoryReport> {
  const db = getDatabase();

  // Get total products
  const totalProductsResult = await db
    .select({
      count: count(),
    })
    .from(schema.products)
    .where(eq(schema.products.active, true))
    .get();

  const total_products = Number(totalProductsResult?.count ?? 0);

  // Get inventory balances by product and branch
  const movementConditions = [];
  if (options.branch_id) {
    movementConditions.push(eq(schema.inventoryMovements.branch_id, options.branch_id));
  }

  const inventoryBalances = await db
    .select({
      product_id: schema.inventoryMovements.product_id,
      branch_id: schema.inventoryMovements.branch_id,
      balance: sum(schema.inventoryMovements.quantity),
    })
    .from(schema.inventoryMovements)
    .where(movementConditions.length > 0 ? and(...movementConditions) : undefined)
    .groupBy(schema.inventoryMovements.product_id, schema.inventoryMovements.branch_id)
    .all();

  // Get product details
  const products = await db
    .select({
      id: schema.products.id,
      name: schema.products.name,
      cost_price: schema.products.cost_price,
      reorder_point: schema.products.reorder_point,
      category_id: schema.products.category_id,
    })
    .from(schema.products)
    .where(eq(schema.products.active, true))
    .all();

  const productMap = new Map(products.map((p) => [p.id, p]));

  // Calculate low stock and out of stock
  let low_stock_items = 0;
  let out_of_stock_items = 0;
  let total_inventory_value = 0;

  for (const balance of inventoryBalances) {
    const product = productMap.get(balance.product_id);
    if (!product) continue;

    const qty = Number(balance.balance ?? 0);
    const reorder = Number(product.reorder_point ?? 0);

    if (qty === 0) {
      out_of_stock_items++;
    } else if (qty < reorder) {
      low_stock_items++;
    }

    total_inventory_value += qty * Number(product.cost_price);
  }

  // Get inventory by branch
  const branchConditions = [];
  if (options.branch_id) {
    branchConditions.push(eq(schema.inventoryMovements.branch_id, options.branch_id));
  }

  const inventoryByBranchRaw = await db
    .select({
      branch_id: schema.inventoryMovements.branch_id,
      branch_name: schema.branches.name,
      product_id: schema.inventoryMovements.product_id,
      balance: sum(schema.inventoryMovements.quantity),
    })
    .from(schema.inventoryMovements)
    .leftJoin(schema.branches, eq(schema.inventoryMovements.branch_id, schema.branches.id))
    .where(branchConditions.length > 0 ? and(...branchConditions) : undefined)
    .groupBy(schema.inventoryMovements.branch_id, schema.branches.name, schema.inventoryMovements.product_id)
    .all();

  // Aggregate by branch
  const branchMap = new Map<string, {
    branch_id: string;
    branch_name: string;
    product_count: number;
    total_value: number;
    low_stock_count: number;
  }>();

  for (const row of inventoryByBranchRaw) {
    const product = productMap.get(row.product_id);
    if (!product) continue;

    const qty = Number(row.balance ?? 0);
    const value = qty * Number(product.cost_price);
    const reorder = Number(product.reorder_point ?? 0);
    const isLowStock = qty > 0 && qty < reorder;

    if (!branchMap.has(row.branch_id)) {
      branchMap.set(row.branch_id, {
        branch_id: row.branch_id,
        branch_name: row.branch_name || 'Unknown',
        product_count: 0,
        total_value: 0,
        low_stock_count: 0,
      });
    }

    const branchData = branchMap.get(row.branch_id)!;
    branchData.product_count++;
    branchData.total_value += value;
    if (isLowStock) {
      branchData.low_stock_count++;
    }
  }

  const inventory_by_branch = Array.from(branchMap.values());

  // Get inventory by category
  const inventoryByCategoryRaw = await db
    .select({
      category_id: schema.products.category_id,
      category_name: schema.categories.name,
      product_id: schema.products.id,
      cost_price: schema.products.cost_price,
    })
    .from(schema.products)
    .leftJoin(schema.categories, eq(schema.products.category_id, schema.categories.id))
    .where(eq(schema.products.active, true))
    .all();

  const categoryMap = new Map<string, {
    category_id: string | null;
    category_name: string | null;
    product_count: number;
    total_value: number;
  }>();

  for (const row of inventoryByCategoryRaw) {
    const categoryKey = row.category_id || 'uncategorized';

    if (!categoryMap.has(categoryKey)) {
      categoryMap.set(categoryKey, {
        category_id: row.category_id,
        category_name: row.category_name || 'Uncategorized',
        product_count: 0,
        total_value: 0,
      });
    }

    const categoryData = categoryMap.get(categoryKey)!;
    categoryData.product_count++;

    // Calculate total value for this product across all branches
    const productBalances = inventoryBalances.filter((b) => b.product_id === row.product_id);
    const totalQty = productBalances.reduce((sum, b) => sum + Number(b.balance ?? 0), 0);
    categoryData.total_value += totalQty * Number(row.cost_price);
  }

  const inventory_by_category = Array.from(categoryMap.values());

  // Get top moving products
  const topMovingProductsRaw = await db
    .select({
      product_id: schema.inventoryMovements.product_id,
      product_name: schema.products.name,
      total_movements: count(),
      net_quantity: sum(schema.inventoryMovements.quantity),
    })
    .from(schema.inventoryMovements)
    .leftJoin(schema.products, eq(schema.inventoryMovements.product_id, schema.products.id))
    .groupBy(schema.inventoryMovements.product_id, schema.products.name)
    .orderBy(desc(count()))
    .limit(10)
    .all();

  const top_moving_products = topMovingProductsRaw.map((row) => ({
    product_id: row.product_id,
    product_name: row.product_name || 'Unknown',
    total_movements: Number(row.total_movements ?? 0),
    net_quantity: Number(row.net_quantity ?? 0),
  }));

  return {
    total_products,
    low_stock_items,
    out_of_stock_items,
    total_inventory_value,
    inventory_by_branch,
    inventory_by_category,
    top_moving_products,
  };
}

/**
 * Get variance report based on daily inventory snapshots
 */
export async function getVarianceReport(
  _env: Env,
  options: {
    branch_id?: string;
    product_id?: string;
    start_date?: Date;
    end_date?: Date;
  } = {}
): Promise<VarianceReportItem[]> {
  const db = getDatabase();
  const conditions = [] as any[];

  if (options.branch_id) {
    conditions.push(eq(schema.inventoryDailySnapshots.branch_id, options.branch_id));
  }
  if (options.product_id) {
    conditions.push(eq(schema.inventoryDailySnapshots.product_id, options.product_id));
  }
  if (options.start_date) {
    conditions.push(gte(schema.inventoryDailySnapshots.snapshot_date, options.start_date.toISOString()));
  }
  if (options.end_date) {
    conditions.push(lte(schema.inventoryDailySnapshots.snapshot_date, options.end_date.toISOString()));
  }

  const rows = await db
    .select({
      snapshot_date: schema.inventoryDailySnapshots.snapshot_date,
      branch_id: schema.inventoryDailySnapshots.branch_id,
      branch_name: schema.branches.name,
      product_id: schema.inventoryDailySnapshots.product_id,
      product_code: schema.products.code,
      product_name: schema.products.name,
      morning_count: schema.inventoryDailySnapshots.morning_count,
      evening_count: schema.inventoryDailySnapshots.evening_count,
      expected_closing: schema.inventoryDailySnapshots.expected_closing,
      variance: schema.inventoryDailySnapshots.variance,
      variance_percentage: schema.inventoryDailySnapshots.variance_percentage,
    })
    .from(schema.inventoryDailySnapshots)
    .leftJoin(schema.products, eq(schema.inventoryDailySnapshots.product_id, schema.products.id))
    .leftJoin(schema.branches, eq(schema.inventoryDailySnapshots.branch_id, schema.branches.id))
    .where(conditions.length ? and(...conditions) : undefined)
    .orderBy(desc(schema.inventoryDailySnapshots.snapshot_date))
    .all();

  return rows.map((row) => ({
    snapshot_date: new Date(row.snapshot_date).toISOString(),
    branch_id: row.branch_id,
    branch_name: row.branch_name || 'Unknown',
    product_id: row.product_id,
    product_code: row.product_code || 'Unknown',
    product_name: row.product_name || 'Unknown',
    morning_count: Number(row.morning_count ?? 0),
    evening_count: Number(row.evening_count ?? 0),
    expected_closing: Number(row.expected_closing ?? 0),
    actual_closing: Number(row.evening_count ?? 0),
    variance: Number(row.variance ?? 0),
    variance_percentage: Number(row.variance_percentage ?? 0),
  }));
}

/**
 * Get dashboard metrics
 */
export async function getDashboardMetrics(
  _env: Env,
  options: {
    branch_id?: string;
  } = {}
): Promise<DashboardMetrics> {
  const db = getDatabase();



  // Get today's date range (Operational Day)
  const today = new Date();
  const operationalDateStr = getOperationalDate(today);

  // Operational day starts at 9:00 AM of the operational date
  const startOfDay = new Date(operationalDateStr);
  startOfDay.setHours(9, 0, 0, 0);

  // Operational day ends at 7:00 AM of the NEXT day
  const endOfDay = new Date(startOfDay);
  endOfDay.setDate(endOfDay.getDate() + 1);
  endOfDay.setHours(7, 0, 0, 0);

  // Build conditions for today's sales
  const todayConditions = [
    gte(schema.sales.sale_date, startOfDay.toISOString()),
    lte(schema.sales.sale_date, endOfDay.toISOString()),
  ];

  if (options.branch_id) {
    todayConditions.push(eq(schema.sales.branch_id, options.branch_id));
  }

  // Get today's sales totals
  const todaySalesResult = await db
    .select({
      total_sales: sum(schema.sales.total_amount),
      total_transactions: count(),
    })
    .from(schema.sales)
    .where(and(...todayConditions))
    .get();

  const today_sales = Number(todaySalesResult?.total_sales ?? 0);
  const today_transactions = Number(todaySalesResult?.total_transactions ?? 0);

  // Get active shifts count
  const activeShiftsConditions = [eq(schema.shifts.status, 'open')];
  if (options.branch_id) {
    activeShiftsConditions.push(eq(schema.shifts.branch_id, options.branch_id));
  }

  const activeShiftsResult = await db
    .select({
      count: count(),
    })
    .from(schema.shifts)
    .where(and(...activeShiftsConditions))
    .get();

  const active_shifts = Number(activeShiftsResult?.count ?? 0);

  // Get low stock alerts
  const inventoryBalances = await db
    .select({
      product_id: schema.inventoryMovements.product_id,
      branch_id: schema.inventoryMovements.branch_id,
      balance: sum(schema.inventoryMovements.quantity),
    })
    .from(schema.inventoryMovements)
    .where(options.branch_id ? eq(schema.inventoryMovements.branch_id, options.branch_id) : undefined)
    .groupBy(schema.inventoryMovements.product_id, schema.inventoryMovements.branch_id)
    .all();

  const products = await db
    .select({
      id: schema.products.id,
      reorder_point: schema.products.reorder_point,
    })
    .from(schema.products)
    .where(eq(schema.products.active, true))
    .all();

  const productMap = new Map(products.map((p) => [p.id, p]));

  let low_stock_alerts = 0;
  for (const balance of inventoryBalances) {
    const product = productMap.get(balance.product_id);
    if (!product) continue;

    const qty = Number(balance.balance ?? 0);
    const reorder = Number(product.reorder_point ?? 0);

    if (qty > 0 && qty < reorder) {
      low_stock_alerts++;
    }
  }

  // Get pending approvals (documents in pending status)
  const pendingApprovalsConditions = [eq(schema.documents.status, 'pending')];
  if (options.branch_id) {
    pendingApprovalsConditions.push(eq(schema.documents.branch_id, options.branch_id));
  }

  const pendingApprovalsResult = await db
    .select({
      count: count(),
    })
    .from(schema.documents)
    .where(and(...pendingApprovalsConditions))
    .get();

  const pending_approvals = Number(pendingApprovalsResult?.count ?? 0);

  // Get recent sales
  const recentSalesQuery = db
    .select({
      id: schema.sales.id,
      sale_number: schema.sales.sale_number,
      sale_date: schema.sales.sale_date,
      total_amount: schema.sales.total_amount,
      branch_name: schema.branches.name,
      cashier_name: schema.users.full_name,
    })
    .from(schema.sales)
    .leftJoin(schema.branches, eq(schema.sales.branch_id, schema.branches.id))
    .leftJoin(schema.users, eq(schema.sales.cashier_id, schema.users.id))
    .orderBy(desc(schema.sales.sale_date))
    .limit(5);

  if (options.branch_id) {
    recentSalesQuery.where(eq(schema.sales.branch_id, options.branch_id));
  }

  const recentSalesRaw = await recentSalesQuery.all();
  const recent_sales = recentSalesRaw.map((row) => ({
    id: row.id,
    sale_number: row.sale_number,
    sale_date: new Date(row.sale_date),
    total_amount: row.total_amount,
    branch_name: row.branch_name || 'Unknown',
    cashier_name: row.cashier_name || 'Unknown',
  }));

  // Get top products today
  const topProductsTodayQuery = db
    .select({
      product_id: schema.saleItems.product_id,
      product_name: schema.products.name,
      quantity_sold: sum(schema.saleItems.quantity),
      revenue: sum(schema.saleItems.total_price),
    })
    .from(schema.saleItems)
    .leftJoin(schema.sales, eq(schema.saleItems.sale_id, schema.sales.id))
    .leftJoin(schema.products, eq(schema.saleItems.product_id, schema.products.id))
    .where(and(...todayConditions))
    .groupBy(schema.saleItems.product_id, schema.products.name)
    .orderBy(desc(sum(schema.saleItems.quantity)))
    .limit(5);

  const topProductsTodayRaw = await topProductsTodayQuery.all();
  const top_products_today = topProductsTodayRaw.map((row) => ({
    product_id: row.product_id,
    product_name: row.product_name || 'Unknown',
    quantity_sold: Number(row.quantity_sold ?? 0),
    revenue: Number(row.revenue ?? 0),
  }));

  return {
    today_sales,
    today_transactions,
    active_shifts,
    low_stock_alerts,
    pending_approvals,
    recent_sales,
    top_products_today,
  };
}

/**
 * Get specialized Daily Inventory Report
 */
export async function getDailyInventoryReport(
  _env: Env,
  branchId: string,
  date: string // YYYY-MM-DD
): Promise<DailyInventoryReport> {
  const db = getDatabase();

  const snapshots = await db
    .select({
      product_name: schema.products.name,
      product_code: schema.products.code,
      morning_count: schema.inventoryDailySnapshots.morning_count,
      evening_count: schema.inventoryDailySnapshots.evening_count,
      expected_closing: schema.inventoryDailySnapshots.expected_closing,
      variance: schema.inventoryDailySnapshots.variance,
      notes: schema.inventoryDailySnapshots.notes,
      product_id: schema.inventoryDailySnapshots.product_id,
    })
    .from(schema.inventoryDailySnapshots)
    .leftJoin(schema.products, eq(schema.inventoryDailySnapshots.product_id, schema.products.id))
    .where(
      and(
        eq(schema.inventoryDailySnapshots.branch_id, branchId),
        eq(schema.inventoryDailySnapshots.snapshot_date, date)
      )
    )
    .all();

  const movements = await db
    .select({
      product_id: schema.inventoryMovements.product_id,
      type: schema.inventoryMovements.movement_type,
      quantity: schema.inventoryMovements.quantity,
    })
    .from(schema.inventoryMovements)
    .where(
      and(
        eq(schema.inventoryMovements.branch_id, branchId),
        sql`date(${schema.inventoryMovements.created_at}) = ${date}`
      )
    )
    .all();

  const reportItems = snapshots.map(s => {
    const itemMovements = movements.filter(m => m.product_id === s.product_id);
    const inflows = itemMovements.filter(m => m.quantity > 0).reduce((acc, m) => acc + m.quantity, 0);
    const outflows = itemMovements.filter(m => m.quantity < 0 && m.type !== 'waste' && m.type !== 'return').reduce((acc, m) => acc + Math.abs(m.quantity), 0);
    const waste = itemMovements.filter(m => m.type === 'waste').reduce((acc, m) => acc + Math.abs(m.quantity), 0);
    const returns = itemMovements.filter(m => m.type === 'return').reduce((acc, m) => acc + Math.abs(m.quantity), 0);

    return {
      product_name: s.product_name || 'Unknown',
      product_code: s.product_code || 'Unknown',
      opening_balance: Number(s.morning_count),
      inflows,
      outflows,
      waste,
      returns,
      expected_closing: Number(s.expected_closing),
      closing_balance: Number(s.evening_count),
      variance: Number(s.variance),
      notes: s.notes || '',
    };
  });

  const branch = await db.select().from(schema.branches).where(eq(schema.branches.id, branchId)).get();

  return {
    date,
    branch_name: branch?.name || 'Unknown',
    items: reportItems
  };
}

/**
 * Get specialized Monthly Inventory Report
 */
export async function getMonthlyInventoryReport(
  _env: Env,
  branchId: string,
  month: string // YYYY-MM
): Promise<MonthlyInventoryReport> {
  const db = getDatabase();

  const snapshots = await db
    .select({
      date: schema.inventoryDailySnapshots.snapshot_date,
      variance: schema.inventoryDailySnapshots.variance,
      morning_count: schema.inventoryDailySnapshots.morning_count,
      evening_count: schema.inventoryDailySnapshots.evening_count,
    })
    .from(schema.inventoryDailySnapshots)
    .where(
      and(
        eq(schema.inventoryDailySnapshots.branch_id, branchId),
        sql`strftime('%Y-%m', ${schema.inventoryDailySnapshots.snapshot_date}) = ${month}`
      )
    )
    .all();

  const movements = await db
    .select({
      type: schema.inventoryMovements.movement_type,
      quantity: schema.inventoryMovements.quantity,
    })
    .from(schema.inventoryMovements)
    .where(
      and(
        eq(schema.inventoryMovements.branch_id, branchId),
        sql`strftime('%Y-%m', ${schema.inventoryMovements.created_at}) = ${month}`
      )
    )
    .all();

  const total_inflows = movements.filter(m => m.quantity > 0).reduce((acc, m) => acc + m.quantity, 0);
  const total_outflows = movements.filter(m => m.quantity < 0).reduce((acc, m) => acc + Math.abs(m.quantity), 0);
  const total_variance = snapshots.reduce((acc, s) => acc + Number(s.variance), 0);

  const branch = await db.select().from(schema.branches).where(eq(schema.branches.id, branchId)).get();

  return {
    month,
    branch_name: branch?.name || 'Unknown',
    total_inflows,
    total_outflows,
    net_consumption: total_outflows, // Simplified
    total_variance,
    top_variance_reasons: [], // Requires notes analysis or reason field
    daily_trends: snapshots.map(s => ({ date: s.date, balance: Number(s.evening_count) }))
  };
}

