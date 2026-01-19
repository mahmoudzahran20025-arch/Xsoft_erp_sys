# تحليل النظام القديم مقابل النظام الجديد

## 1️⃣ تحليل الهيكل الحالي للجداول

### جدول الأصناف / المخزون `items`

**الأعمدة الموجودة:**
```sql
- id: INTEGER PRIMARY KEY AUTOINCREMENT
- name: TEXT NOT NULL
- unit: TEXT
- order_quantity: NUMERIC
- category: TEXT
- branch: TEXT
- notes: TEXT
- stock_current: NUMERIC DEFAULT 0
- minimum_stock: NUMERIC DEFAULT 0
```

**العلاقات:**
- لا توجد Foreign Keys صريحة
- `category` و `branch` نصوص حرة (ليست FK)

**المشاكل:**
- ❌ تكرار البيانات: `branch` مكرر في كل صنف
- ❌ لا يوجد `category_id` - التصنيف نص حر
- ❌ لا يوجد `branch_id` - الفرع نص حر
- ❌ `stock_current` مخزن مباشرة (ينتهك Single Source of Truth)
- ❌ لا يوجد `code` فريد للصنف
- ❌ لا يوجد `cost_price` و `selling_price`
- ❌ لا يوجد `active` status
- ❌ لا يوجد `created_at` و `updated_at`

---

### جدول الجرد اليومي `daily_inventory`

**الأعمدة الموجودة:**
```sql
- id: INTEGER PRIMARY KEY AUTOINCREMENT
- item_id: INTEGER NOT NULL (FK → items)
- branch: TEXT
- date: DATE
- initial_stock: NUMERIC
- morning_stock: NUMERIC
- received_from_factory: NUMERIC
- received_from_branches: NUMERIC
- transferred_to_branches: NUMERIC
- returned_to_factory: NUMERIC
- returned_checks: NUMERIC
- stock_after_movements: NUMERIC
- final_stock: NUMERIC
- sold_reported: NUMERIC
- sold_finance: NUMERIC
- difference: NUMERIC
- adjustments: NUMERIC
- notes: TEXT
```

**العلاقات:**
- ✅ `item_id` → `items(id)`
- ❌ `branch` نص حر (ليس FK)

**المشاكل:**
- ❌ `branch` نص حر بدلاً من FK
- ❌ حقول كثيرة جداً (17 حقل) - معقد
- ❌ بعض الحقول محسوبة (`stock_after_movements`, `difference`)
- ❌ لا يوجد `created_by` و `approved_by`
- ❌ لا يوجد `status` (draft/approved)
- ⚠️ التسميات مختلفة عن النظام الجديد

---

### جدول الورديات `shifts`

**الأعمدة الموجودة:**
```sql
- id: INTEGER PRIMARY KEY AUTOINCREMENT
- branch: TEXT
- date: DATE
- shift_type: TEXT (morning/evening)
- total_shift_amount: NUMERIC
- cash_amount: NUMERIC
- visa_amount: NUMERIC
- credit_amount: NUMERIC
- expenses_amount: NUMERIC
- cancelled_orders_amount: NUMERIC
- difference_amount: NUMERIC
```

**العلاقات:**
- ❌ لا توجد FK

**المشاكل:**
- ❌ `branch` نص حر
- ❌ لا يوجد `cashier_id` (من فتح الشيفت؟)
- ❌ لا يوجد `opening_balance` و `closing_balance`
- ❌ لا يوجد `opened_at` و `closed_at` (timestamps)
- ❌ لا يوجد `status` (open/closed)
- ❌ `shift_type` نص حر بدلاً من enum

---

### جدول استهلاك الأصناف `shift_items`

**الأعمدة الموجودة:**
```sql
- id: INTEGER PRIMARY KEY AUTOINCREMENT
- shift_id: INTEGER (FK → shifts)
- item_id: INTEGER (FK → items)
- quantity_used: NUMERIC
```

**العلاقات:**
- ✅ `shift_id` → `shifts(id)`
- ✅ `item_id` → `items(id)`

**التقييم:**
- ✅ بنية جيدة نسبياً
- ⚠️ لكن في النظام الجديد، هذا يتم عبر `sales` و `sale_items`

---

### جدول فئات الكاش `shift_denominations`

**الأعمدة الموجودة:**
```sql
- id: INTEGER PRIMARY KEY AUTOINCREMENT
- shift_id: INTEGER (FK → shifts)
- denomination: NUMERIC (200, 100, 50...)
- count: NUMERIC
- total_value: NUMERIC
```

**العلاقات:**
- ✅ `shift_id` → `shifts(id)`

**التقييم:**
- ✅ بنية جيدة
- ✅ مفيد لتفصيل الكاش
- ⚠️ غير موجود في النظام الجديد (يمكن إضافته)

---

### جدول الموظفين والفروق `shift_staff_balance`

**الأعمدة الموجودة:**
```sql
- id: INTEGER PRIMARY KEY AUTOINCREMENT
- shift_id: INTEGER (FK → shifts)
- employee_code: TEXT
- employee_name: TEXT
- over_amount: NUMERIC
- short_amount: NUMERIC
```

**العلاقات:**
- ✅ `shift_id` → `shifts(id)`
- ❌ لا يوجد FK للموظف

**المشاكل:**
- ❌ `employee_code` و `employee_name` نصوص حرة
- ❌ يجب أن يكون `employee_id` FK → `users(id)`
- ❌ تكرار بيانات الموظف

---

### جدول المرتجعات `shift_returns`

**الأعمدة الموجودة:**
```sql
- id: INTEGER PRIMARY KEY AUTOINCREMENT
- shift_id: INTEGER (FK → shifts)
- receipt_number: TEXT
- order_amount: NUMERIC
- reason: TEXT
- customer_phone: TEXT
```

**العلاقات:**
- ✅ `shift_id` → `shifts(id)`

**المشاكل:**
- ❌ `receipt_number` نص حر (يجب أن يكون FK → `sales(id)`)
- ❌ لا يوجد `returned_at` timestamp
- ❌ لا يوجد `processed_by` user

---

## 2️⃣ تحليل المنطق الحالي

### الترابط بين الجداول:

```
items (الأصناف)
  ↓
daily_inventory (الجرد اليومي)
  ↓
shifts (الورديات)
  ↓
shift_items (استهلاك الأصناف)
shift_denominations (فئات الكاش)
shift_staff_balance (فروق الموظفين)
shift_returns (المرتجعات)
```

### المشاكل الرئيسية:

#### 1. **عدم وجود جداول مرجعية**
- `branch` مكرر كنص في كل جدول
- `category` مكرر كنص
- `employee` مكرر كنص

#### 2. **انتهاك Single Source of Truth**
- `stock_current` في `items` مخزن مباشرة
- `stock_after_movements` في `daily_inventory` محسوب ومخزن
- `total_value` في `shift_denominations` محسوب ومخزن

#### 3. **عدم وجود Audit Trail**
- لا يوجد `created_by`, `updated_by`
- لا يوجد `created_at`, `updated_at`
- لا يمكن تتبع من أدخل البيانات

#### 4. **عدم وجود Status Management**
- لا يوجد `status` في معظم الجداول
- لا يمكن التمييز بين draft/approved/posted

#### 5. **بيانات متكررة**
- `employee_name` مكرر
- `branch` مكرر
- `category` مكرر

---

## 3️⃣ مقارنة مع النظام الجديد

### النظام الجديد (الموجود):

```
branches (الفروع) ✅
  ↓
users (المستخدمين) ✅
  ↓
categories (التصنيفات) ✅
  ↓
products (المنتجات) ✅
  ↓
inventory_movements (حركات المخزون) ✅ [Single Source of Truth]
  ↓
current_inventory_balances (VIEW) ✅ [محسوب من movements]
  ↓
inventory_daily_snapshots (الجرد اليومي) ✅
  ↓
cash_shifts (الشيفتات) ✅
  ↓
sales (المبيعات) ✅
sale_items (بنود المبيعات) ✅
shift_expenses (مصروفات الشيفت) ✅
```

### الفروقات الرئيسية:

| الميزة | النظام القديم | النظام الجديد |
|--------|---------------|---------------|
| **جداول مرجعية** | ❌ نصوص حرة | ✅ FK صحيحة |
| **Single Source of Truth** | ❌ أرصدة مخزنة | ✅ محسوبة من movements |
| **Audit Trail** | ❌ غير موجود | ✅ created_by, updated_at |
| **Status Management** | ❌ غير موجود | ✅ draft/approved/posted |
| **User Management** | ❌ نصوص حرة | ✅ جدول users مع roles |
| **Branch Management** | ❌ نصوص حرة | ✅ جدول branches |
| **Category Hierarchy** | ❌ نص واحد | ✅ parent_id للتصنيفات الفرعية |
| **Product Codes** | ❌ غير موجود | ✅ unique codes |
| **Timestamps** | ❌ date فقط | ✅ created_at, updated_at |

---

## 4️⃣ اقتراحات التحسين

### أ. الجداول المرجعية المطلوبة:

#### 1. جدول الفروع `branches` ✅ (موجود)
```sql
CREATE TABLE branches (
  id TEXT PRIMARY KEY,
  code TEXT UNIQUE NOT NULL,
  name TEXT NOT NULL,
  status TEXT DEFAULT 'active',
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);
```

#### 2. جدول التصنيفات `categories` ✅ (موجود)
```sql
CREATE TABLE categories (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  parent_id TEXT REFERENCES categories(id),
  active INTEGER DEFAULT 1,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);
```

#### 3. جدول المستخدمين `users` ✅ (موجود)
```sql
CREATE TABLE users (
  id TEXT PRIMARY KEY,
  clerk_id TEXT UNIQUE NOT NULL,
  email TEXT UNIQUE NOT NULL,
  full_name TEXT NOT NULL,
  role TEXT NOT NULL,
  branch_id TEXT REFERENCES branches(id),
  active INTEGER DEFAULT 1,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);
```

### ب. تحسين جدول المنتجات:

**بدلاً من `items`، استخدم `products`:**

```sql
CREATE TABLE products (
  id TEXT PRIMARY KEY,
  code TEXT UNIQUE NOT NULL,  -- PRD001, PRD002
  name TEXT NOT NULL,
  category_id TEXT REFERENCES categories(id),
  product_type TEXT DEFAULT 'physical',
  unit TEXT NOT NULL,
  cost_price REAL DEFAULT 0,
  selling_price REAL DEFAULT 0,
  reorder_point REAL DEFAULT 0,
  tracking_method TEXT DEFAULT 'perpetual',
  active INTEGER DEFAULT 1,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);
```

**المزايا:**
- ✅ `code` فريد لكل منتج
- ✅ `category_id` FK صحيح
- ✅ `cost_price` و `selling_price` منفصلين
- ✅ `active` status
- ✅ `created_at` و `updated_at`
- ✅ لا يوجد `stock_current` (يُحسب من movements)

### ج. تحسين الجرد اليومي:

**بدلاً من `daily_inventory`، استخدم `inventory_daily_snapshots`:**

```sql
CREATE TABLE inventory_daily_snapshots (
  id TEXT PRIMARY KEY,
  snapshot_date INTEGER NOT NULL,
  product_id TEXT NOT NULL REFERENCES products(id),
  branch_id TEXT NOT NULL REFERENCES branches(id),
  morning_count REAL NOT NULL,
  shift_handover REAL NOT NULL,
  evening_count REAL NOT NULL,
  sales_reported REAL NOT NULL,
  expected_closing REAL NOT NULL,  -- محسوب
  variance REAL NOT NULL,  -- محسوب
  variance_percentage REAL NOT NULL,  -- محسوب
  notes TEXT,
  status TEXT DEFAULT 'draft',
  created_by TEXT NOT NULL REFERENCES users(id),
  approved_by TEXT REFERENCES users(id),
  approved_at INTEGER,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);
```

**المزايا:**
- ✅ `branch_id` FK صحيح
- ✅ `product_id` FK صحيح
- ✅ `status` management
- ✅ `created_by` و `approved_by`
- ✅ حقول أقل وأوضح
- ✅ الحقول المحسوبة واضحة

### د. تحسين الشيفتات:

**بدلاً من `shifts`، استخدم `cash_shifts`:**

```sql
CREATE TABLE cash_shifts (
  id TEXT PRIMARY KEY,
  shift_date INTEGER NOT NULL,
  branch_id TEXT NOT NULL REFERENCES branches(id),
  cashier_id TEXT NOT NULL REFERENCES users(id),
  opening_balance REAL NOT NULL,
  closing_balance REAL,
  expected_closing REAL,
  variance REAL,
  total_sales REAL,
  total_expenses REAL,
  status TEXT DEFAULT 'open',
  notes TEXT,
  opened_at INTEGER NOT NULL,
  closed_at INTEGER
);
```

**المزايا:**
- ✅ `branch_id` FK صحيح
- ✅ `cashier_id` FK صحيح
- ✅ `opening_balance` و `closing_balance`
- ✅ `status` (open/closed)
- ✅ `opened_at` و `closed_at` timestamps

### هـ. إضافة جدول المبيعات:

**بدلاً من `shift_items`، استخدم `sales` + `sale_items`:**

```sql
CREATE TABLE sales (
  id TEXT PRIMARY KEY,
  sale_number TEXT UNIQUE NOT NULL,
  sale_date INTEGER NOT NULL,
  branch_id TEXT NOT NULL REFERENCES branches(id),
  cashier_id TEXT NOT NULL REFERENCES users(id),
  shift_id TEXT NOT NULL REFERENCES cash_shifts(id),
  customer_name TEXT,
  payment_method TEXT NOT NULL,
  cash_amount REAL DEFAULT 0,
  card_amount REAL DEFAULT 0,
  total_amount REAL NOT NULL,
  notes TEXT,
  created_at INTEGER NOT NULL
);

CREATE TABLE sale_items (
  id TEXT PRIMARY KEY,
  sale_id TEXT NOT NULL REFERENCES sales(id),
  product_id TEXT NOT NULL REFERENCES products(id),
  quantity REAL NOT NULL,
  unit_price REAL NOT NULL,
  total_price REAL NOT NULL,
  created_at INTEGER NOT NULL
);
```

**المزايا:**
- ✅ فصل المبيعات عن الشيفتات
- ✅ تفصيل طرق الدفع
- ✅ ربط بالشيفت والكاشير
- ✅ رقم فاتورة فريد

### و. الاحتفاظ بالجداول المفيدة:

#### 1. `shift_denominations` ✅ (مفيد)
```sql
-- يمكن الاحتفاظ به كما هو مع تحسين بسيط
CREATE TABLE shift_denominations (
  id TEXT PRIMARY KEY,
  shift_id TEXT NOT NULL REFERENCES cash_shifts(id),
  denomination REAL NOT NULL,
  count INTEGER NOT NULL,
  total_value REAL NOT NULL,  -- محسوب لكن مفيد للتحقق
  created_at INTEGER NOT NULL
);
```

#### 2. `shift_staff_balance` → تحسين
```sql
CREATE TABLE shift_staff_balance (
  id TEXT PRIMARY KEY,
  shift_id TEXT NOT NULL REFERENCES cash_shifts(id),
  user_id TEXT NOT NULL REFERENCES users(id),  -- بدلاً من employee_code
  over_amount REAL DEFAULT 0,
  short_amount REAL DEFAULT 0,
  notes TEXT,
  created_at INTEGER NOT NULL
);
```

#### 3. `shift_returns` → تحسين
```sql
CREATE TABLE shift_returns (
  id TEXT PRIMARY KEY,
  shift_id TEXT NOT NULL REFERENCES cash_shifts(id),
  sale_id TEXT REFERENCES sales(id),  -- بدلاً من receipt_number
  return_amount REAL NOT NULL,
  reason TEXT,
  customer_phone TEXT,
  processed_by TEXT NOT NULL REFERENCES users(id),
  returned_at INTEGER NOT NULL,
  created_at INTEGER NOT NULL
);
```

---

## 5️⃣ خطة الترحيل (Migration Plan)

### المرحلة 1: إنشاء الجداول المرجعية
1. ✅ `branches` (موجود)
2. ✅ `categories` (موجود)
3. ✅ `users` (موجود)

### المرحلة 2: ترحيل البيانات الأساسية
```sql
-- ترحيل الفروع
INSERT INTO branches (id, code, name, status, created_at, updated_at)
SELECT 
  'BR' || ROW_NUMBER() OVER (ORDER BY branch),
  'BR' || PRINTF('%03d', ROW_NUMBER() OVER (ORDER BY branch)),
  branch,
  'active',
  UNIXEPOCH(),
  UNIXEPOCH()
FROM (SELECT DISTINCT branch FROM items WHERE branch IS NOT NULL);

-- ترحيل التصنيفات
INSERT INTO categories (id, name, active, created_at, updated_at)
SELECT 
  'CAT' || ROW_NUMBER() OVER (ORDER BY category),
  category,
  1,
  UNIXEPOCH(),
  UNIXEPOCH()
FROM (SELECT DISTINCT category FROM items WHERE category IS NOT NULL);

-- ترحيل المنتجات
INSERT INTO products (id, code, name, category_id, unit, reorder_point, active, created_at, updated_at)
SELECT 
  'PRD' || PRINTF('%05d', i.id),
  'PRD' || PRINTF('%03d', i.id),
  i.name,
  (SELECT id FROM categories WHERE name = i.category LIMIT 1),
  i.unit,
  i.minimum_stock,
  1,
  UNIXEPOCH(),
  UNIXEPOCH()
FROM items i;
```

### المرحلة 3: ترحيل البيانات التشغيلية
```sql
-- ترحيل الجرد اليومي
INSERT INTO inventory_daily_snapshots (...)
SELECT ... FROM daily_inventory;

-- ترحيل الشيفتات
INSERT INTO cash_shifts (...)
SELECT ... FROM shifts;
```

---

## 6️⃣ التوصيات النهائية

### ✅ احتفظ بـ:
1. `shift_denominations` - مفيد لتفصيل الكاش
2. `shift_staff_balance` - مفيد لتتبع فروق الموظفين
3. `shift_returns` - مفيد لتتبع المرتجعات

### ⚠️ حسّن:
1. `items` → `products` (أضف codes, prices, FK)
2. `daily_inventory` → `inventory_daily_snapshots` (أضف status, audit)
3. `shifts` → `cash_shifts` (أضف cashier, timestamps, status)
4. `shift_items` → `sales` + `sale_items` (فصل المبيعات)

### ➕ أضف:
1. `inventory_movements` - Single Source of Truth
2. `current_inventory_balances` - VIEW محسوب
3. `documents` + `document_items` - للمشتريات والتحويلات
4. `audit_logs` - لتتبع التغييرات

### 🎯 الفوائد المتوقعة:
- ✅ سلامة البيانات (FK constraints)
- ✅ عدم التكرار (normalization)
- ✅ Single Source of Truth
- ✅ Audit Trail كامل
- ✅ Status Management
- ✅ قابلية التوسع
- ✅ سهولة التقارير

---

**الخطوة التالية:** هل تريد أن أنشئ سكريبت ترحيل كامل من النظام القديم إلى الجديد؟
