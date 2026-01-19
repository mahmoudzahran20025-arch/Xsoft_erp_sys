# 🔄 خطة ترحيل البيانات من النظام القديم إلى النظام الجديد

## نظرة عامة

هذا المستند يوضح كيفية ترحيل البيانات من النظام القديم (6 جداول) إلى النظام الجديد (18 جدول)

---

## 📊 مقارنة الأنظمة

### النظام القديم (Legacy)
```
6 جداول:
1. items (المنتجات)
2. daily_inventory (الجرد اليومي)
3. shifts (الشيفتات)
4. shift_items (أصناف الشيفت)
5. shift_denominations (فئات النقود)
6. shift_staff_balance (رصيد الموظفين)
7. shift_returns (المرتجعات)
```

### النظام الجديد (New)
```
18 جدول رئيسي:
- branches, users, categories, products
- inventory_movements, inventory_daily_snapshots
- documents, document_items
- sales, sale_items
- cash_shifts, shift_expenses
- attendance, tasks
- notifications, audit_logs, system_settings
- current_inventory_balances (VIEW)
```

---

## 🎯 استراتيجية الترحيل

### المبدأ الأساسي
**لا نقوم بنسخ البيانات المحسوبة - نعيد حسابها من المصدر**

### الخطوات الرئيسية
1. **إنشاء Master Data** (branches, users, categories)
2. **ترحيل المنتجات** (items → products)
3. **إعادة بناء حركات المخزون** (من daily_inventory)
4. **ترحيل الشيفتات والمبيعات** (shifts → cash_shifts + sales)
5. **التحقق من صحة البيانات**

---

## 📝 خطة الترحيل التفصيلية

### المرحلة 1: إعداد Master Data

#### 1.1 إنشاء الفروع (branches)
```typescript
// إذا كانت الفروع موجودة في النظام القديم كـ text
// نستخرج القيم الفريدة ونحولها إلى جدول branches

const legacyBranches = await db.execute(`
  SELECT DISTINCT branch FROM daily_inventory
  UNION
  SELECT DISTINCT branch FROM shifts
`)

// إنشاء سجلات في branches
for (const branch of legacyBranches) {
  await db.insert(branches).values({
    code: branch.branch,
    name: branch.branch, // أو اسم أفضل
    status: 'active'
  })
}
```


#### 1.2 إنشاء المستخدمين (users)
```typescript
// استخراج أسماء الموظفين من النظام القديم
const legacyEmployees = await db.execute(`
  SELECT DISTINCT employee FROM items
  UNION
  SELECT DISTINCT cashier FROM shifts
`)

// إنشاء mapping table مؤقت
const employeeMapping = new Map()

for (const emp of legacyEmployees) {
  const userId = crypto.randomUUID()
  
  await db.insert(users).values({
    id: userId,
    clerk_id: `legacy_${emp.employee}`, // مؤقت حتى يسجل دخول
    email: `${emp.employee}@temp.com`, // مؤقت
    full_name: emp.employee,
    role: 'Staff', // تحديد الدور يدوياً لاحقاً
    active: true
  })
  
  employeeMapping.set(emp.employee, userId)
}

// حفظ mapping للاستخدام في المراحل التالية
await fs.writeFile('employee_mapping.json', JSON.stringify(Object.fromEntries(employeeMapping)))
```

#### 1.3 إنشاء الفئات (categories)
```typescript
// استخراج الفئات من النظام القديم
const legacyCategories = await db.execute(`
  SELECT DISTINCT category FROM items
`)

const categoryMapping = new Map()

for (const cat of legacyCategories) {
  const categoryId = crypto.randomUUID()
  
  await db.insert(categories).values({
    id: categoryId,
    name: cat.category,
    active: true
  })
  
  categoryMapping.set(cat.category, categoryId)
}

await fs.writeFile('category_mapping.json', JSON.stringify(Object.fromEntries(categoryMapping)))
```

---

### المرحلة 2: ترحيل المنتجات

#### 2.1 ترحيل items → products
```typescript
// قراءة mappings
const branchMapping = JSON.parse(await fs.readFile('branch_mapping.json'))
const categoryMapping = JSON.parse(await fs.readFile('category_mapping.json'))

// ترحيل المنتجات
const legacyItems = await db.execute(`SELECT * FROM items`)

const productMapping = new Map()

for (const item of legacyItems) {
  const productId = crypto.randomUUID()
  
  await db.insert(products).values({
    id: productId,
    code: item.code || `PROD-${item.id}`,
    name: item.name,
    category_id: categoryMapping.get(item.category),
    product_type: 'physical',
    unit: item.unit || 'unit',
    cost_price: item.cost_price || 0,
    selling_price: item.selling_price || 0,
    reorder_point: item.reorder_point || 0,
    tracking_method: 'perpetual',
    active: true
  })
  
  productMapping.set(item.id, productId)
}

await fs.writeFile('product_mapping.json', JSON.stringify(Object.fromEntries(productMapping)))
```


---

### المرحلة 3: إعادة بناء حركات المخزون

#### 3.1 استراتيجية إعادة البناء
```
⚠️ مهم جداً: لا ننسخ stock_current من النظام القديم
✅ نعيد بناء الحركات من daily_inventory
✅ الرصيد الحالي = SUM(inventory_movements)
```

#### 3.2 إنشاء opening_balance من أول جرد
```typescript
// قراءة mappings
const productMapping = JSON.parse(await fs.readFile('product_mapping.json'))
const branchMapping = JSON.parse(await fs.readFile('branch_mapping.json'))
const employeeMapping = JSON.parse(await fs.readFile('employee_mapping.json'))

// الحصول على أول جرد لكل منتج في كل فرع
const firstInventories = await db.execute(`
  SELECT 
    item_id,
    branch,
    MIN(date) as first_date,
    morning_count
  FROM daily_inventory
  GROUP BY item_id, branch
`)

// إنشاء opening_balance movements
for (const inv of firstInventories) {
  await db.insert(inventoryMovements).values({
    product_id: productMapping.get(inv.item_id),
    branch_id: branchMapping.get(inv.branch),
    movement_type: 'opening_balance',
    quantity: inv.morning_count,
    reference_type: 'migration',
    reference_id: 'initial_balance',
    created_by: employeeMapping.get('System'), // مستخدم النظام
    notes: `Opening balance from legacy system (${inv.first_date})`,
    created_at: new Date(inv.first_date)
  })
}
```

#### 3.3 إنشاء حركات من الفروقات اليومية
```typescript
// الحصول على جميع الجرود بعد اليوم الأول
const dailyInventories = await db.execute(`
  SELECT * FROM daily_inventory
  ORDER BY date, item_id, branch
`)

for (const inv of dailyInventories) {
  // حساب الفرق بين evening_count و morning_count
  const variance = inv.evening_count - inv.morning_count
  
  if (variance !== 0) {
    // إنشاء حركة adjustment للفرق
    await db.insert(inventoryMovements).values({
      product_id: productMapping.get(inv.item_id),
      branch_id: branchMapping.get(inv.branch),
      movement_type: variance > 0 ? 'purchase' : 'sale',
      quantity: Math.abs(variance),
      reference_type: 'daily_inventory',
      reference_id: inv.id,
      created_by: employeeMapping.get(inv.employee || 'System'),
      notes: `Migrated from daily_inventory: ${inv.notes || ''}`,
      created_at: new Date(inv.date)
    })
  }
}
```


#### 3.4 ترحيل daily_inventory → inventory_daily_snapshots
```typescript
// ترحيل سجلات الجرد اليومي
for (const inv of dailyInventories) {
  // حساب القيم المتوقعة (لا ننسخها من النظام القديم)
  const expectedClosing = inv.morning_count + inv.shift_handover - inv.sales_reported
  const variance = inv.evening_count - expectedClosing
  const variancePercentage = expectedClosing !== 0 
    ? (variance / expectedClosing) * 100 
    : 0
  
  await db.insert(inventoryDailySnapshots).values({
    snapshot_date: new Date(inv.date),
    product_id: productMapping.get(inv.item_id),
    branch_id: branchMapping.get(inv.branch),
    morning_count: inv.morning_count,
    shift_handover: inv.shift_handover || 0,
    evening_count: inv.evening_count,
    sales_reported: inv.sales_reported || 0,
    expected_closing: expectedClosing,
    variance: variance,
    variance_percentage: variancePercentage,
    notes: inv.notes,
    status: 'locked', // البيانات القديمة تعتبر مقفلة
    created_by: employeeMapping.get(inv.employee || 'System'),
    approved_by: employeeMapping.get('System'),
    approved_at: new Date(inv.date),
    created_at: new Date(inv.date)
  })
}
```

---

### المرحلة 4: ترحيل الشيفتات والمبيعات

#### 4.1 ترحيل shifts → cash_shifts
```typescript
const legacyShifts = await db.execute(`SELECT * FROM shifts ORDER BY date`)

const shiftMapping = new Map()

for (const shift of legacyShifts) {
  const shiftId = crypto.randomUUID()
  
  // حساب القيم (لا ننسخها)
  const totalSales = await calculateShiftSales(shift.id) // من shift_items
  const totalExpenses = await calculateShiftExpenses(shift.id)
  const expectedClosing = shift.opening_balance + totalSales - totalExpenses
  const variance = shift.closing_balance - expectedClosing
  
  await db.insert(cashShifts).values({
    id: shiftId,
    shift_date: new Date(shift.date),
    branch_id: branchMapping.get(shift.branch),
    cashier_id: employeeMapping.get(shift.cashier),
    opening_balance: shift.opening_balance,
    closing_balance: shift.closing_balance,
    expected_closing: expectedClosing,
    variance: variance,
    total_sales: totalSales,
    total_expenses: totalExpenses,
    status: 'reconciled',
    notes: shift.notes,
    opened_at: new Date(shift.date),
    closed_at: new Date(shift.date)
  })
  
  shiftMapping.set(shift.id, shiftId)
}

await fs.writeFile('shift_mapping.json', JSON.stringify(Object.fromEntries(shiftMapping)))
```


#### 4.2 ترحيل shift_items → sales + sale_items
```typescript
const shiftMapping = JSON.parse(await fs.readFile('shift_mapping.json'))

// تجميع shift_items حسب الشيفت
const shiftItems = await db.execute(`
  SELECT * FROM shift_items ORDER BY shift_id
`)

// إنشاء مبيعة واحدة لكل شيفت (أو تقسيمها حسب المنطق)
let currentShiftId = null
let saleId = null
let saleNumber = 1

for (const item of shiftItems) {
  // إذا شيفت جديد، أنشئ مبيعة جديدة
  if (item.shift_id !== currentShiftId) {
    currentShiftId = item.shift_id
    saleId = crypto.randomUUID()
    
    const shift = await db.query.cashShifts.findFirst({
      where: eq(cashShifts.id, shiftMapping.get(item.shift_id))
    })
    
    await db.insert(sales).values({
      id: saleId,
      sale_number: `SALE-${String(saleNumber).padStart(6, '0')}`,
      sale_date: shift.shift_date,
      branch_id: shift.branch_id,
      cashier_id: shift.cashier_id,
      shift_id: shiftMapping.get(item.shift_id),
      payment_method: 'cash', // افتراضي
      cash_amount: item.total_price,
      card_amount: 0,
      total_amount: item.total_price,
      notes: 'Migrated from legacy shift_items'
    })
    
    saleNumber++
  }
  
  // إضافة صنف المبيعة
  await db.insert(saleItems).values({
    sale_id: saleId,
    product_id: productMapping.get(item.item_id),
    quantity: item.quantity,
    unit_price: item.unit_price,
    total_price: item.total_price
  })
  
  // إنشاء حركة مخزون للمبيعة
  await db.insert(inventoryMovements).values({
    product_id: productMapping.get(item.item_id),
    branch_id: shift.branch_id,
    movement_type: 'sale',
    quantity: -item.quantity, // سالب للمبيعات
    reference_type: 'sale',
    reference_id: saleId,
    created_by: shift.cashier_id,
    notes: 'Sale from migrated shift',
    created_at: shift.shift_date
  })
}
```

#### 4.3 ترحيل shift_returns → documents (return)
```typescript
const shiftReturns = await db.execute(`SELECT * FROM shift_returns`)

for (const ret of shiftReturns) {
  const docId = crypto.randomUUID()
  
  await db.insert(documents).values({
    id: docId,
    document_type: 'return',
    document_number: `RET-${ret.id}`,
    document_date: new Date(ret.date),
    branch_id: branchMapping.get(ret.branch),
    status: 'locked',
    total_amount: ret.amount,
    notes: ret.notes,
    created_by: employeeMapping.get(ret.employee || 'System'),
    approved_by: employeeMapping.get('System'),
    approved_at: new Date(ret.date),
    posted_at: new Date(ret.date)
  })
  
  // إنشاء حركة مخزون للمرتجع
  await db.insert(inventoryMovements).values({
    product_id: productMapping.get(ret.item_id),
    branch_id: branchMapping.get(ret.branch),
    movement_type: 'return',
    quantity: ret.quantity, // موجب للمرتجعات
    reference_type: 'document',
    reference_id: docId,
    created_by: employeeMapping.get(ret.employee || 'System'),
    notes: 'Return from legacy system',
    created_at: new Date(ret.date)
  })
}
```


---

### المرحلة 5: التحقق من صحة البيانات

#### 5.1 التحقق من الأرصدة
```typescript
// مقارنة الأرصدة بين النظامين
const legacyBalances = await db.execute(`
  SELECT 
    item_id,
    branch,
    stock_current
  FROM items
`)

for (const legacy of legacyBalances) {
  // حساب الرصيد من النظام الجديد
  const newBalance = await db
    .select({ total: sum(inventoryMovements.quantity) })
    .from(inventoryMovements)
    .where(
      and(
        eq(inventoryMovements.product_id, productMapping.get(legacy.item_id)),
        eq(inventoryMovements.branch_id, branchMapping.get(legacy.branch))
      )
    )
  
  const difference = Math.abs(newBalance.total - legacy.stock_current)
  
  if (difference > 0.01) { // tolerance للأخطاء العشرية
    console.warn(`⚠️ Balance mismatch for product ${legacy.item_id}:`)
    console.warn(`   Legacy: ${legacy.stock_current}`)
    console.warn(`   New: ${newBalance.total}`)
    console.warn(`   Difference: ${difference}`)
  }
}
```

#### 5.2 التحقق من المبيعات
```typescript
// مقارنة إجمالي المبيعات
const legacyTotalSales = await db.execute(`
  SELECT SUM(total_price) as total FROM shift_items
`)

const newTotalSales = await db
  .select({ total: sum(sales.total_amount) })
  .from(sales)

console.log(`Legacy total sales: ${legacyTotalSales[0].total}`)
console.log(`New total sales: ${newTotalSales[0].total}`)
console.log(`Difference: ${Math.abs(legacyTotalSales[0].total - newTotalSales[0].total)}`)
```

#### 5.3 التحقق من الشيفتات
```typescript
// مقارنة عدد الشيفتات
const legacyShiftCount = await db.execute(`SELECT COUNT(*) as count FROM shifts`)
const newShiftCount = await db.select({ count: count() }).from(cashShifts)

console.log(`Legacy shifts: ${legacyShiftCount[0].count}`)
console.log(`New shifts: ${newShiftCount[0].count}`)
```

#### 5.4 التحقق من حركات المخزون
```typescript
// التحقق من أن كل حركة لها reference صحيح
const orphanedMovements = await db
  .select()
  .from(inventoryMovements)
  .where(
    and(
      isNotNull(inventoryMovements.reference_id),
      // التحقق من وجود reference
    )
  )

if (orphanedMovements.length > 0) {
  console.warn(`⚠️ Found ${orphanedMovements.length} orphaned movements`)
}
```


---

## 🛠️ سكريبت الترحيل الكامل

### migration-script.ts
```typescript
import { db } from '@/lib/db/client'
import * as schema from '@/db/schema'
import fs from 'fs/promises'

interface MigrationMappings {
  branches: Map<string, string>
  employees: Map<string, string>
  categories: Map<string, string>
  products: Map<string, string>
  shifts: Map<string, string>
}

async function runMigration() {
  console.log('🚀 Starting migration from legacy system...')
  
  const mappings: MigrationMappings = {
    branches: new Map(),
    employees: new Map(),
    categories: new Map(),
    products: new Map(),
    shifts: new Map()
  }
  
  try {
    // المرحلة 1: Master Data
    console.log('\n📋 Phase 1: Creating master data...')
    await migrateBranches(mappings)
    await migrateEmployees(mappings)
    await migrateCategories(mappings)
    
    // المرحلة 2: المنتجات
    console.log('\n📦 Phase 2: Migrating products...')
    await migrateProducts(mappings)
    
    // المرحلة 3: حركات المخزون
    console.log('\n📊 Phase 3: Rebuilding inventory movements...')
    await rebuildInventoryMovements(mappings)
    await migrateDailySnapshots(mappings)
    
    // المرحلة 4: الشيفتات والمبيعات
    console.log('\n💰 Phase 4: Migrating shifts and sales...')
    await migrateShifts(mappings)
    await migrateShiftItems(mappings)
    await migrateShiftReturns(mappings)
    
    // المرحلة 5: التحقق
    console.log('\n✅ Phase 5: Validating data...')
    await validateMigration(mappings)
    
    console.log('\n🎉 Migration completed successfully!')
    
  } catch (error) {
    console.error('❌ Migration failed:', error)
    throw error
  }
}

// تشغيل الترحيل
runMigration()
  .then(() => process.exit(0))
  .catch(() => process.exit(1))
```

---

## ⚠️ تحذيرات مهمة

### 1. النسخ الاحتياطي
```bash
# قبل البدء، احفظ نسخة من قاعدة البيانات القديمة
cp legacy_database.db legacy_database.backup.db
```

### 2. البيئة المنفصلة
```bash
# لا تقم بالترحيل مباشرة على الإنتاج
# استخدم بيئة تطوير أو staging أولاً
```

### 3. التحقق المستمر
```typescript
// بعد كل مرحلة، تحقق من النتائج
// لا تنتقل للمرحلة التالية إلا بعد التأكد
```

### 4. القيم المحسوبة
```typescript
// ⚠️ لا تنسخ القيم المحسوبة من النظام القديم
// ❌ stock_current
// ❌ total_sales
// ❌ expected_closing
// ✅ احسبها من جديد في النظام الجديد
```


---

## 📊 جدول الترحيل

| الجدول القديم | الجدول الجديد | الطريقة | الملاحظات |
|---------------|---------------|---------|-----------|
| items.branch (text) | branches | استخراج + إنشاء | تحويل text إلى FK |
| items.employee (text) | users | استخراج + إنشاء | تحويل text إلى FK |
| items.category (text) | categories | استخراج + إنشاء | تحويل text إلى FK |
| items | products | ترحيل مباشر | مع تحديث FK |
| - | inventory_movements | إعادة بناء | من daily_inventory |
| daily_inventory | inventory_daily_snapshots | ترحيل + إعادة حساب | لا ننسخ القيم المحسوبة |
| shifts | cash_shifts | ترحيل + إعادة حساب | لا ننسخ total_sales |
| shift_items | sales + sale_items | تحويل + تقسيم | مع إنشاء inventory_movements |
| shift_returns | documents + inventory_movements | تحويل | document_type = 'return' |
| shift_denominations | - | تجاهل | غير مطلوب في النظام الجديد |
| shift_staff_balance | - | تجاهل | غير مطلوب في النظام الجديد |

---

## 🎯 الجدول الزمني المقترح

### الأسبوع 1: الإعداد والتخطيط
- [ ] مراجعة البيانات القديمة
- [ ] تحديد القيم الفريدة (branches, employees, categories)
- [ ] إنشاء mapping tables
- [ ] إعداد بيئة الترحيل

### الأسبوع 2: Master Data والمنتجات
- [ ] ترحيل branches
- [ ] ترحيل users
- [ ] ترحيل categories
- [ ] ترحيل products
- [ ] التحقق من المرحلة الأولى

### الأسبوع 3: المخزون
- [ ] إعادة بناء inventory_movements
- [ ] ترحيل inventory_daily_snapshots
- [ ] التحقق من الأرصدة
- [ ] مقارنة مع النظام القديم

### الأسبوع 4: الشيفتات والمبيعات
- [ ] ترحيل cash_shifts
- [ ] ترحيل sales + sale_items
- [ ] ترحيل shift_returns
- [ ] التحقق النهائي
- [ ] اختبار شامل

---

## 📝 Checklist قبل البدء

### البيانات
- [ ] نسخة احتياطية من قاعدة البيانات القديمة
- [ ] تحليل جودة البيانات القديمة
- [ ] تحديد البيانات المفقودة أو الخاطئة
- [ ] خطة لمعالجة البيانات الخاطئة

### البيئة
- [ ] قاعدة بيانات جديدة فارغة
- [ ] migrations مطبقة
- [ ] views منشأة
- [ ] أدوات الترحيل جاهزة

### الفريق
- [ ] تدريب الفريق على النظام الجديد
- [ ] تحديد المسؤوليات
- [ ] خطة الاتصال
- [ ] خطة الطوارئ

---

## 🚨 خطة الطوارئ

### إذا فشل الترحيل
1. **استعادة النسخة الاحتياطية**
2. **تحليل سبب الفشل**
3. **إصلاح المشكلة**
4. **إعادة المحاولة**

### إذا وجدت بيانات خاطئة
1. **توثيق المشكلة**
2. **تحديد المصدر (قديم أم جديد)**
3. **إصلاح يدوي إذا لزم الأمر**
4. **تحديث سكريبت الترحيل**

### إذا كانت الأرصدة غير متطابقة
1. **مقارنة تفصيلية لكل منتج**
2. **تتبع الحركات خطوة بخطوة**
3. **تحديد نقطة الاختلاف**
4. **إنشاء adjustment movement إذا لزم الأمر**

---

## 📞 الدعم والمساعدة

### الموارد
- `IMPLEMENTATION_GUIDE.md` - دليل التطبيق الكامل
- `LEGACY_SYSTEM_ANALYSIS_AR.md` - تحليل النظام القديم
- `IMPLEMENTATION_VS_ACTUAL_MAPPING_AR.md` - مقارنة الأنظمة
- `DATABASE_SETUP_QUICK_START.md` - إعداد قاعدة البيانات

### الاتصال
- فريق التطوير: للمشاكل التقنية
- فريق العمليات: للتحقق من البيانات
- الإدارة: للقرارات الحرجة

