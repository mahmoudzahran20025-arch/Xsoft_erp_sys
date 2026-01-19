# 📊 قوالب التقارير المالية

## نظرة عامة

هذا المستند يوضح التقارير المالية الجاهزة للمراجعة من النظام الجديد

---

## 📈 التقارير المتاحة

### 1. تقرير المبيعات اليومي
### 2. تقرير الشيفتات
### 3. تقرير الانحرافات
### 4. تقرير التدفق النقدي
### 5. تقرير المخزون
### 6. تقرير الأداء

---

## 1️⃣ تقرير المبيعات اليومي

### البيانات المطلوبة
```typescript
interface DailySalesReport {
  date: Date
  branch: string
  totalSales: number
  cashSales: number
  cardSales: number
  numberOfTransactions: number
  averageTransaction: number
  topProducts: Array<{
    product: string
    quantity: number
    revenue: number
  }>
}
```

### الاستعلام
```typescript
async function getDailySalesReport(date: Date, branchId: string) {
  // إجمالي المبيعات
  const totalSales = await db
    .select({
      total: sum(sales.total_amount),
      cash: sum(sales.cash_amount),
      card: sum(sales.card_amount),
      count: count()
    })
    .from(sales)
    .where(
      and(
        eq(sales.branch_id, branchId),
        eq(sql`DATE(${sales.sale_date})`, date)
      )
    )
  
  // أفضل المنتجات
  const topProducts = await db
    .select({
      product_name: products.name,
      quantity: sum(saleItems.quantity),
      revenue: sum(saleItems.total_price)
    })
    .from(saleItems)
    .innerJoin(sales, eq(saleItems.sale_id, sales.id))
    .innerJoin(products, eq(saleItems.product_id, products.id))
    .where(
      and(
        eq(sales.branch_id, branchId),
        eq(sql`DATE(${sales.sale_date})`, date)
      )
    )
    .groupBy(products.id)
    .orderBy(desc(sum(saleItems.total_price)))
    .limit(10)
  
  return {
    date,
    totalSales: totalSales[0].total,
    cashSales: totalSales[0].cash,
    cardSales: totalSales[0].card,
    numberOfTransactions: totalSales[0].count,
    averageTransaction: totalSales[0].total / totalSales[0].count,
    topProducts
  }
}
```

### التنسيق للطباعة
```typescript
function formatDailySalesReport(report: DailySalesReport) {
  return `
═══════════════════════════════════════════════
           تقرير المبيعات اليومي
═══════════════════════════════════════════════

التاريخ: ${format(report.date, 'yyyy-MM-dd')}
الفرع: ${report.branch}

───────────────────────────────────────────────
                  الملخص المالي
───────────────────────────────────────────────
إجمالي المبيعات:        ${report.totalSales.toFixed(2)} ريال
المبيعات النقدية:       ${report.cashSales.toFixed(2)} ريال
المبيعات بالبطاقة:      ${report.cardSales.toFixed(2)} ريال

عدد المعاملات:          ${report.numberOfTransactions}
متوسط المعاملة:         ${report.averageTransaction.toFixed(2)} ريال

───────────────────────────────────────────────
              أفضل 10 منتجات
───────────────────────────────────────────────
${report.topProducts.map((p, i) => `
${i + 1}. ${p.product}
   الكمية: ${p.quantity}
   الإيراد: ${p.revenue.toFixed(2)} ريال
`).join('\n')}

═══════════════════════════════════════════════
  `
}
```


---

## 2️⃣ تقرير الشيفتات

### البيانات المطلوبة
```typescript
interface ShiftReport {
  shiftId: string
  date: Date
  branch: string
  cashier: string
  openingBalance: number
  closingBalance: number
  expectedClosing: number
  variance: number
  totalSales: number
  totalExpenses: number
  cashSales: number
  cardSales: number
  expenses: Array<{
    category: string
    amount: number
    notes: string
  }>
}
```

### الاستعلام
```typescript
async function getShiftReport(shiftId: string) {
  const shift = await db.query.cashShifts.findFirst({
    where: eq(cashShifts.id, shiftId),
    with: {
      branch: true,
      cashier: true
    }
  })
  
  const expenses = await db
    .select()
    .from(shiftExpenses)
    .where(eq(shiftExpenses.shift_id, shiftId))
  
  const sales = await db
    .select({
      cash: sum(sales.cash_amount),
      card: sum(sales.card_amount)
    })
    .from(sales)
    .where(eq(sales.shift_id, shiftId))
  
  return {
    ...shift,
    expenses,
    cashSales: sales[0].cash,
    cardSales: sales[0].card
  }
}
```

### التنسيق للطباعة
```typescript
function formatShiftReport(report: ShiftReport) {
  const varianceStatus = report.variance === 0 ? '✅ متطابق' 
    : report.variance > 0 ? '⚠️ زيادة' 
    : '⚠️ نقص'
  
  return `
═══════════════════════════════════════════════
              تقرير إقفال الشيفت
═══════════════════════════════════════════════

التاريخ: ${format(report.date, 'yyyy-MM-dd')}
الفرع: ${report.branch}
الكاشير: ${report.cashier}

───────────────────────────────────────────────
                  الرصيد النقدي
───────────────────────────────────────────────
رصيد الافتتاح:          ${report.openingBalance.toFixed(2)} ريال
رصيد الإقفال الفعلي:    ${report.closingBalance.toFixed(2)} ريال
رصيد الإقفال المتوقع:   ${report.expectedClosing.toFixed(2)} ريال

الفرق:                  ${report.variance.toFixed(2)} ريال ${varianceStatus}

───────────────────────────────────────────────
                  المبيعات
───────────────────────────────────────────────
إجمالي المبيعات:        ${report.totalSales.toFixed(2)} ريال
  - نقدي:               ${report.cashSales.toFixed(2)} ريال
  - بطاقة:              ${report.cardSales.toFixed(2)} ريال

───────────────────────────────────────────────
                  المصروفات
───────────────────────────────────────────────
إجمالي المصروفات:       ${report.totalExpenses.toFixed(2)} ريال

${report.expenses.map(e => `
• ${e.category}: ${e.amount.toFixed(2)} ريال
  ${e.notes}
`).join('\n')}

───────────────────────────────────────────────
                  الحساب
───────────────────────────────────────────────
رصيد الافتتاح:          ${report.openingBalance.toFixed(2)} ريال
+ المبيعات النقدية:     ${report.cashSales.toFixed(2)} ريال
- المصروفات:            ${report.totalExpenses.toFixed(2)} ريال
= المتوقع:              ${report.expectedClosing.toFixed(2)} ريال

الفعلي:                 ${report.closingBalance.toFixed(2)} ريال
الفرق:                  ${report.variance.toFixed(2)} ريال

═══════════════════════════════════════════════
  `
}
```


---

## 3️⃣ تقرير الانحرافات

### البيانات المطلوبة
```typescript
interface VarianceReport {
  date: Date
  branch: string
  totalVariance: number
  criticalItems: Array<{
    product: string
    morningCount: number
    eveningCount: number
    expectedClosing: number
    variance: number
    variancePercentage: number
    notes: string
  }>
  summary: {
    totalItems: number
    itemsWithVariance: number
    criticalVariances: number // > 5%
    warningVariances: number // 2-5%
  }
}
```

### الاستعلام
```typescript
async function getVarianceReport(date: Date, branchId: string) {
  const snapshots = await db
    .select({
      product_name: products.name,
      morning_count: inventoryDailySnapshots.morning_count,
      evening_count: inventoryDailySnapshots.evening_count,
      expected_closing: inventoryDailySnapshots.expected_closing,
      variance: inventoryDailySnapshots.variance,
      variance_percentage: inventoryDailySnapshots.variance_percentage,
      notes: inventoryDailySnapshots.notes
    })
    .from(inventoryDailySnapshots)
    .innerJoin(products, eq(inventoryDailySnapshots.product_id, products.id))
    .where(
      and(
        eq(inventoryDailySnapshots.branch_id, branchId),
        eq(sql`DATE(${inventoryDailySnapshots.snapshot_date})`, date)
      )
    )
    .orderBy(desc(abs(inventoryDailySnapshots.variance_percentage)))
  
  const summary = {
    totalItems: snapshots.length,
    itemsWithVariance: snapshots.filter(s => Math.abs(s.variance) > 0).length,
    criticalVariances: snapshots.filter(s => Math.abs(s.variance_percentage) > 5).length,
    warningVariances: snapshots.filter(s => 
      Math.abs(s.variance_percentage) >= 2 && Math.abs(s.variance_percentage) <= 5
    ).length
  }
  
  return {
    date,
    totalVariance: snapshots.reduce((sum, s) => sum + Math.abs(s.variance), 0),
    criticalItems: snapshots.filter(s => Math.abs(s.variance_percentage) > 2),
    summary
  }
}
```

### التنسيق للطباعة
```typescript
function formatVarianceReport(report: VarianceReport) {
  return `
═══════════════════════════════════════════════
            تقرير الانحرافات اليومي
═══════════════════════════════════════════════

التاريخ: ${format(report.date, 'yyyy-MM-dd')}
الفرع: ${report.branch}

───────────────────────────────────────────────
                    الملخص
───────────────────────────────────────────────
إجمالي الأصناف:         ${report.summary.totalItems}
أصناف بها انحراف:       ${report.summary.itemsWithVariance}
انحرافات حرجة (>5%):    ${report.summary.criticalVariances} 🔴
انحرافات تحذيرية (2-5%): ${report.summary.warningVariances} 🟡

إجمالي الانحراف:        ${report.totalVariance.toFixed(2)} وحدة

───────────────────────────────────────────────
          الأصناف ذات الانحراف الأعلى
───────────────────────────────────────────────
${report.criticalItems.map((item, i) => {
  const status = Math.abs(item.variancePercentage) > 5 ? '🔴' 
    : Math.abs(item.variancePercentage) > 2 ? '🟡' 
    : '🟢'
  
  return `
${i + 1}. ${item.product} ${status}
   العد الصباحي:        ${item.morningCount}
   العد المسائي:        ${item.eveningCount}
   المتوقع:             ${item.expectedClosing.toFixed(2)}
   الانحراف:            ${item.variance.toFixed(2)} (${item.variancePercentage.toFixed(1)}%)
   ${item.notes ? `ملاحظات: ${item.notes}` : ''}
`
}).join('\n')}

───────────────────────────────────────────────
                  التوصيات
───────────────────────────────────────────────
${report.summary.criticalVariances > 0 ? `
⚠️ يوجد ${report.summary.criticalVariances} صنف بانحراف حرج
   يتطلب مراجعة فورية وتحقيق
` : ''}
${report.summary.warningVariances > 0 ? `
⚠️ يوجد ${report.summary.warningVariances} صنف بانحراف تحذيري
   يتطلب متابعة
` : ''}
${report.summary.criticalVariances === 0 && report.summary.warningVariances === 0 ? `
✅ جميع الأصناف ضمن الحدود المقبولة
` : ''}

═══════════════════════════════════════════════
  `
}
```


---

## 4️⃣ تقرير التدفق النقدي

### البيانات المطلوبة
```typescript
interface CashFlowReport {
  startDate: Date
  endDate: Date
  branch: string
  openingBalance: number
  closingBalance: number
  cashInflows: {
    cashSales: number
    cardSales: number
    total: number
  }
  cashOutflows: {
    expenses: number
    total: number
  }
  netCashFlow: number
  dailyBreakdown: Array<{
    date: Date
    sales: number
    expenses: number
    netFlow: number
  }>
}
```

### الاستعلام
```typescript
async function getCashFlowReport(
  startDate: Date, 
  endDate: Date, 
  branchId: string
) {
  // الرصيد الافتتاحي (من أول شيفت في الفترة)
  const firstShift = await db.query.cashShifts.findFirst({
    where: and(
      eq(cashShifts.branch_id, branchId),
      gte(cashShifts.shift_date, startDate)
    ),
    orderBy: asc(cashShifts.shift_date)
  })
  
  // الرصيد الختامي (من آخر شيفت في الفترة)
  const lastShift = await db.query.cashShifts.findFirst({
    where: and(
      eq(cashShifts.branch_id, branchId),
      lte(cashShifts.shift_date, endDate)
    ),
    orderBy: desc(cashShifts.shift_date)
  })
  
  // المبيعات
  const salesData = await db
    .select({
      cash: sum(sales.cash_amount),
      card: sum(sales.card_amount)
    })
    .from(sales)
    .where(
      and(
        eq(sales.branch_id, branchId),
        between(sales.sale_date, startDate, endDate)
      )
    )
  
  // المصروفات
  const expensesData = await db
    .select({
      total: sum(shiftExpenses.amount)
    })
    .from(shiftExpenses)
    .innerJoin(cashShifts, eq(shiftExpenses.shift_id, cashShifts.id))
    .where(
      and(
        eq(cashShifts.branch_id, branchId),
        between(cashShifts.shift_date, startDate, endDate)
      )
    )
  
  // التفصيل اليومي
  const dailyBreakdown = await db
    .select({
      date: sql`DATE(${sales.sale_date})`,
      sales: sum(sales.total_amount),
      expenses: sql`COALESCE(SUM(${shiftExpenses.amount}), 0)`
    })
    .from(sales)
    .leftJoin(cashShifts, eq(sales.shift_id, cashShifts.id))
    .leftJoin(shiftExpenses, eq(cashShifts.id, shiftExpenses.shift_id))
    .where(
      and(
        eq(sales.branch_id, branchId),
        between(sales.sale_date, startDate, endDate)
      )
    )
    .groupBy(sql`DATE(${sales.sale_date})`)
    .orderBy(sql`DATE(${sales.sale_date})`)
  
  return {
    startDate,
    endDate,
    openingBalance: firstShift?.opening_balance || 0,
    closingBalance: lastShift?.closing_balance || 0,
    cashInflows: {
      cashSales: salesData[0].cash,
      cardSales: salesData[0].card,
      total: salesData[0].cash + salesData[0].card
    },
    cashOutflows: {
      expenses: expensesData[0].total,
      total: expensesData[0].total
    },
    netCashFlow: salesData[0].cash - expensesData[0].total,
    dailyBreakdown: dailyBreakdown.map(d => ({
      date: d.date,
      sales: d.sales,
      expenses: d.expenses,
      netFlow: d.sales - d.expenses
    }))
  }
}
```

### التنسيق للطباعة
```typescript
function formatCashFlowReport(report: CashFlowReport) {
  return `
═══════════════════════════════════════════════
            تقرير التدفق النقدي
═══════════════════════════════════════════════

الفترة: ${format(report.startDate, 'yyyy-MM-dd')} إلى ${format(report.endDate, 'yyyy-MM-dd')}
الفرع: ${report.branch}

───────────────────────────────────────────────
                  الملخص المالي
───────────────────────────────────────────────
الرصيد الافتتاحي:       ${report.openingBalance.toFixed(2)} ريال

التدفقات الداخلة:
  المبيعات النقدية:     ${report.cashInflows.cashSales.toFixed(2)} ريال
  المبيعات بالبطاقة:    ${report.cashInflows.cardSales.toFixed(2)} ريال
  ─────────────────────
  الإجمالي:             ${report.cashInflows.total.toFixed(2)} ريال

التدفقات الخارجة:
  المصروفات:            ${report.cashOutflows.expenses.toFixed(2)} ريال
  ─────────────────────
  الإجمالي:             ${report.cashOutflows.total.toFixed(2)} ريال

صافي التدفق النقدي:     ${report.netCashFlow.toFixed(2)} ريال
الرصيد الختامي:         ${report.closingBalance.toFixed(2)} ريال

───────────────────────────────────────────────
              التفصيل اليومي
───────────────────────────────────────────────
${report.dailyBreakdown.map(day => `
${format(day.date, 'yyyy-MM-dd')}
  المبيعات:    ${day.sales.toFixed(2)} ريال
  المصروفات:   ${day.expenses.toFixed(2)} ريال
  الصافي:      ${day.netFlow.toFixed(2)} ريال
`).join('\n')}

═══════════════════════════════════════════════
  `
}
```


---

## 5️⃣ تقرير المخزون

### البيانات المطلوبة
```typescript
interface InventoryReport {
  date: Date
  branch: string
  totalValue: number
  lowStockItems: Array<{
    product: string
    currentBalance: number
    reorderPoint: number
    costPrice: number
    value: number
  }>
  topValueItems: Array<{
    product: string
    currentBalance: number
    costPrice: number
    value: number
  }>
  summary: {
    totalItems: number
    lowStockCount: number
    outOfStockCount: number
  }
}
```

### الاستعلام
```typescript
async function getInventoryReport(branchId: string) {
  // الأرصدة الحالية من VIEW
  const balances = await db
    .select({
      product_id: currentInventoryBalances.product_id,
      product_name: products.name,
      current_balance: currentInventoryBalances.current_balance,
      cost_price: products.cost_price,
      reorder_point: products.reorder_point,
      value: sql`${currentInventoryBalances.current_balance} * ${products.cost_price}`
    })
    .from(currentInventoryBalances)
    .innerJoin(products, eq(currentInventoryBalances.product_id, products.id))
    .where(eq(currentInventoryBalances.branch_id, branchId))
    .orderBy(desc(sql`${currentInventoryBalances.current_balance} * ${products.cost_price}`))
  
  const totalValue = balances.reduce((sum, b) => sum + b.value, 0)
  
  const lowStockItems = balances.filter(b => 
    b.current_balance <= b.reorder_point && b.current_balance > 0
  )
  
  const outOfStockItems = balances.filter(b => b.current_balance <= 0)
  
  return {
    date: new Date(),
    totalValue,
    lowStockItems,
    topValueItems: balances.slice(0, 10),
    summary: {
      totalItems: balances.length,
      lowStockCount: lowStockItems.length,
      outOfStockCount: outOfStockItems.length
    }
  }
}
```

### التنسيق للطباعة
```typescript
function formatInventoryReport(report: InventoryReport) {
  return `
═══════════════════════════════════════════════
              تقرير المخزون
═══════════════════════════════════════════════

التاريخ: ${format(report.date, 'yyyy-MM-dd')}
الفرع: ${report.branch}

───────────────────────────────────────────────
                    الملخص
───────────────────────────────────────────────
إجمالي قيمة المخزون:    ${report.totalValue.toFixed(2)} ريال
عدد الأصناف:            ${report.summary.totalItems}
أصناف منخفضة:           ${report.summary.lowStockCount} 🟡
أصناف نفذت:             ${report.summary.outOfStockCount} 🔴

───────────────────────────────────────────────
          أعلى 10 أصناف من حيث القيمة
───────────────────────────────────────────────
${report.topValueItems.map((item, i) => `
${i + 1}. ${item.product}
   الرصيد:      ${item.currentBalance}
   سعر التكلفة: ${item.costPrice.toFixed(2)} ريال
   القيمة:      ${item.value.toFixed(2)} ريال
`).join('\n')}

${report.lowStockItems.length > 0 ? `
───────────────────────────────────────────────
          أصناف تحتاج إعادة طلب 🟡
───────────────────────────────────────────────
${report.lowStockItems.map(item => `
• ${item.product}
  الرصيد الحالي:  ${item.currentBalance}
  نقطة الطلب:     ${item.reorderPoint}
  القيمة:         ${item.value.toFixed(2)} ريال
`).join('\n')}
` : ''}

${report.summary.outOfStockCount > 0 ? `
───────────────────────────────────────────────
              أصناف نفذت 🔴
───────────────────────────────────────────────
⚠️ يوجد ${report.summary.outOfStockCount} صنف نفذ من المخزون
   يتطلب طلب فوري
` : ''}

═══════════════════════════════════════════════
  `
}
```


---

## 6️⃣ تقرير الأداء الشهري

### البيانات المطلوبة
```typescript
interface PerformanceReport {
  month: string
  year: number
  branch: string
  sales: {
    total: number
    average: number
    growth: number // مقارنة بالشهر السابق
  }
  inventory: {
    averageVariance: number
    criticalDays: number
  }
  shifts: {
    totalShifts: number
    shiftsWithVariance: number
    averageVariance: number
  }
  topPerformers: Array<{
    cashier: string
    totalSales: number
    numberOfShifts: number
    averageSale: number
  }>
}
```

### الاستعلام
```typescript
async function getPerformanceReport(
  month: number, 
  year: number, 
  branchId: string
) {
  const startDate = new Date(year, month - 1, 1)
  const endDate = new Date(year, month, 0)
  
  // المبيعات
  const salesData = await db
    .select({
      total: sum(sales.total_amount),
      count: count()
    })
    .from(sales)
    .where(
      and(
        eq(sales.branch_id, branchId),
        between(sales.sale_date, startDate, endDate)
      )
    )
  
  // الشهر السابق للمقارنة
  const prevStartDate = new Date(year, month - 2, 1)
  const prevEndDate = new Date(year, month - 1, 0)
  
  const prevSalesData = await db
    .select({
      total: sum(sales.total_amount)
    })
    .from(sales)
    .where(
      and(
        eq(sales.branch_id, branchId),
        between(sales.sale_date, prevStartDate, prevEndDate)
      )
    )
  
  const growth = prevSalesData[0].total > 0
    ? ((salesData[0].total - prevSalesData[0].total) / prevSalesData[0].total) * 100
    : 0
  
  // الانحرافات
  const varianceData = await db
    .select({
      avgVariance: avg(abs(inventoryDailySnapshots.variance_percentage)),
      criticalDays: count()
    })
    .from(inventoryDailySnapshots)
    .where(
      and(
        eq(inventoryDailySnapshots.branch_id, branchId),
        between(inventoryDailySnapshots.snapshot_date, startDate, endDate),
        gt(abs(inventoryDailySnapshots.variance_percentage), 5)
      )
    )
  
  // الشيفتات
  const shiftsData = await db
    .select({
      total: count(),
      withVariance: count(sql`CASE WHEN ${cashShifts.variance} != 0 THEN 1 END`),
      avgVariance: avg(abs(cashShifts.variance))
    })
    .from(cashShifts)
    .where(
      and(
        eq(cashShifts.branch_id, branchId),
        between(cashShifts.shift_date, startDate, endDate)
      )
    )
  
  // أفضل الكاشيرات
  const topPerformers = await db
    .select({
      cashier_name: users.full_name,
      total_sales: sum(sales.total_amount),
      shift_count: count(cashShifts.id),
      avg_sale: avg(sales.total_amount)
    })
    .from(cashShifts)
    .innerJoin(users, eq(cashShifts.cashier_id, users.id))
    .leftJoin(sales, eq(cashShifts.id, sales.shift_id))
    .where(
      and(
        eq(cashShifts.branch_id, branchId),
        between(cashShifts.shift_date, startDate, endDate)
      )
    )
    .groupBy(users.id)
    .orderBy(desc(sum(sales.total_amount)))
    .limit(5)
  
  return {
    month: format(startDate, 'MMMM', { locale: ar }),
    year,
    sales: {
      total: salesData[0].total,
      average: salesData[0].total / salesData[0].count,
      growth
    },
    inventory: {
      averageVariance: varianceData[0].avgVariance,
      criticalDays: varianceData[0].criticalDays
    },
    shifts: {
      totalShifts: shiftsData[0].total,
      shiftsWithVariance: shiftsData[0].withVariance,
      averageVariance: shiftsData[0].avgVariance
    },
    topPerformers
  }
}
```

### التنسيق للطباعة
```typescript
function formatPerformanceReport(report: PerformanceReport) {
  const growthIndicator = report.sales.growth > 0 ? '📈' 
    : report.sales.growth < 0 ? '📉' 
    : '➡️'
  
  return `
═══════════════════════════════════════════════
            تقرير الأداء الشهري
═══════════════════════════════════════════════

الشهر: ${report.month} ${report.year}
الفرع: ${report.branch}

───────────────────────────────────────────────
                  المبيعات
───────────────────────────────────────────────
إجمالي المبيعات:        ${report.sales.total.toFixed(2)} ريال
متوسط المبيعة:          ${report.sales.average.toFixed(2)} ريال
النمو:                  ${report.sales.growth.toFixed(1)}% ${growthIndicator}

───────────────────────────────────────────────
                  المخزون
───────────────────────────────────────────────
متوسط الانحراف:         ${report.inventory.averageVariance.toFixed(1)}%
أيام بانحراف حرج:       ${report.inventory.criticalDays} يوم

───────────────────────────────────────────────
                  الشيفتات
───────────────────────────────────────────────
إجمالي الشيفتات:        ${report.shifts.totalShifts}
شيفتات بها فروقات:      ${report.shifts.shiftsWithVariance}
متوسط الفرق:            ${report.shifts.averageVariance.toFixed(2)} ريال

───────────────────────────────────────────────
              أفضل 5 كاشيرات
───────────────────────────────────────────────
${report.topPerformers.map((p, i) => `
${i + 1}. ${p.cashier}
   إجمالي المبيعات:  ${p.totalSales.toFixed(2)} ريال
   عدد الشيفتات:     ${p.numberOfShifts}
   متوسط المبيعة:    ${p.averageSale.toFixed(2)} ريال
`).join('\n')}

───────────────────────────────────────────────
                  التقييم العام
───────────────────────────────────────────────
${report.sales.growth > 10 ? '🌟 أداء ممتاز - نمو قوي في المبيعات' : ''}
${report.sales.growth > 0 && report.sales.growth <= 10 ? '✅ أداء جيد - نمو إيجابي' : ''}
${report.sales.growth < 0 ? '⚠️ يحتاج تحسين - انخفاض في المبيعات' : ''}

${report.inventory.averageVariance < 2 ? '✅ إدارة مخزون ممتازة' : ''}
${report.inventory.averageVariance >= 2 && report.inventory.averageVariance < 5 ? '⚠️ إدارة مخزون تحتاج تحسين' : ''}
${report.inventory.averageVariance >= 5 ? '🔴 إدارة مخزون تحتاج مراجعة عاجلة' : ''}

${report.shifts.shiftsWithVariance / report.shifts.totalShifts < 0.1 ? '✅ إدارة نقدية ممتازة' : ''}
${report.shifts.shiftsWithVariance / report.shifts.totalShifts >= 0.1 ? '⚠️ إدارة نقدية تحتاج تحسين' : ''}

═══════════════════════════════════════════════
  `
}
```

---

## 📤 تصدير التقارير

### تصدير PDF
```typescript
import { jsPDF } from 'jspdf'

async function exportToPDF(report: string, filename: string) {
  const doc = new jsPDF()
  
  // إضافة خط عربي
  doc.addFont('path/to/arabic-font.ttf', 'Arabic', 'normal')
  doc.setFont('Arabic')
  
  // إضافة المحتوى
  doc.text(report, 10, 10)
  
  // حفظ
  doc.save(`${filename}.pdf`)
}
```

### تصدير Excel
```typescript
import * as XLSX from 'xlsx'

async function exportToExcel(data: any[], filename: string) {
  const ws = XLSX.utils.json_to_sheet(data)
  const wb = XLSX.utils.book_new()
  XLSX.utils.book_append_sheet(wb, ws, 'Report')
  
  XLSX.writeFile(wb, `${filename}.xlsx`)
}
```

### إرسال بالبريد
```typescript
async function emailReport(report: string, recipient: string) {
  // استخدام Cloudflare Email Workers
  await fetch('https://api.cloudflare.com/client/v4/accounts/{account_id}/email/routing/rules', {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${process.env.CLOUDFLARE_API_TOKEN}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      to: recipient,
      subject: 'تقرير يومي',
      body: report
    })
  })
}
```

---

## 🔄 جدولة التقارير التلقائية

### Cloudflare Cron Triggers
```typescript
// wrangler.toml
[triggers]
crons = ["0 22 * * *"] # كل يوم الساعة 10 مساءً

// worker.ts
export default {
  async scheduled(event: ScheduledEvent, env: Env, ctx: ExecutionContext) {
    // إنشاء التقارير اليومية
    const branches = await getAllBranches()
    
    for (const branch of branches) {
      const dailySalesReport = await getDailySalesReport(new Date(), branch.id)
      const varianceReport = await getVarianceReport(new Date(), branch.id)
      
      // إرسال للمدير
      await emailReport(
        formatDailySalesReport(dailySalesReport),
        branch.manager_email
      )
    }
  }
}
```

═══════════════════════════════════════════════
