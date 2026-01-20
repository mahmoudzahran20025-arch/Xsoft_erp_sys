# دليل إعداد قاعدة البيانات

## المشكلة الحالية

قاعدة البيانات D1 موجودة في الإعدادات لكن لم يتم إنشاء الجداول بعد. هذا يسبب الأخطاء التالية:
- `TypeError: Cannot read properties of undefined (reading 'prepare')`
- `TypeError: value.getTime is not a function`

## الحل السريع

### الخطوة 1: تسجيل الدخول إلى Cloudflare

```powershell
wrangler login
```

### الخطوة 2: تشغيل سكريبت الإعداد

```powershell
# من مجلد المشروع الرئيسي
.\scripts\setup-database.ps1
```

اختر الخيار المناسب:
- **1. Local (Development)** - للتطوير المحلي (موصى به للبداية)
- **2. Remote (Production)** - للإنتاج
- **3. Both** - كلاهما

### الخطوة 3: التحقق من نجاح الإعداد

```powershell
# عرض الجداول المنشأة
wrangler d1 execute soft_cream_erbz --local --command="SELECT name FROM sqlite_master WHERE type='table'"
```

يجب أن ترى قائمة بالجداول مثل:
- branches
- users
- products
- inventory_movements
- sales
- وغيرها...

## الطريقة اليدوية (إذا لم يعمل السكريبت)

### 1. تطبيق الـ Migrations

```powershell
# للتطوير المحلي
wrangler d1 migrations apply soft_cream_erbz --local

# للإنتاج (احذر!)
wrangler d1 migrations apply soft_cream_erbz --remote
```

### 2. إنشاء الـ Views

```powershell
# للتطوير المحلي
wrangler d1 execute soft_cream_erbz --local --file=db/views.sql

# للإنتاج
wrangler d1 execute soft_cream_erbz --remote --file=db/views.sql
```

### 3. التحقق من الجداول

```powershell
wrangler d1 execute soft_cream_erbz --local --command="SELECT name FROM sqlite_master WHERE type='table' ORDER BY name"
```

## هيكل قاعدة البيانات

### الجداول الأساسية
- **branches** - فروع المطعم
- **users** - المستخدمين (متزامن مع Clerk)
- **categories** - تصنيفات المنتجات
- **products** - كتالوج المنتجات
- **inventory_movements** - حركات المخزون (المصدر الوحيد للحقيقة)

### الجداول التشغيلية
- **inventory_daily_snapshots** - الجرد اليومي
- **documents** - مستندات التحويل/الإرجاع/الإتلاف
- **document_items** - بنود المستندات
- **sales** - المبيعات
- **sale_items** - بنود المبيعات
- **cash_shifts** - شيفتات الكاشير
- **shift_expenses** - مصروفات الشيفت

### جداول الإدارة
- **attendance** - الحضور والانصراف
- **tasks** - المهام
- **notifications** - الإشعارات
- **audit_logs** - سجل التدقيق
- **system_settings** - إعدادات النظام

### الـ Views
- **current_inventory_balances** - أرصدة المخزون الحالية (محسوبة من الحركات)

## إضافة بيانات تجريبية (اختياري)

بعد إنشاء الجداول، يمكنك إضافة بيانات تجريبية:

```powershell
# إضافة فرع تجريبي
wrangler d1 execute soft_cream_erbz --local --command="INSERT INTO branches (id, code, name, status, created_at, updated_at) VALUES ('branch-1', 'BR001', 'الفرع الرئيسي', 'active', datetime('now'), datetime('now'))"

# إضافة منتج تجريبي
wrangler d1 execute soft_cream_erbz --local --command="INSERT INTO products (id, code, name, unit, cost_price, selling_price, product_type, tracking_method, active, created_at, updated_at) VALUES ('prod-1', 'P001', 'آيس كريم فانيليا', 'كوب', 5.0, 10.0, 'physical', 'perpetual', 1, datetime('now'), datetime('now'))"
```

## استكشاف الأخطاء

### خطأ: "Database not found"
```powershell
# تحقق من قائمة قواعد البيانات
wrangler d1 list

# تأكد من أن الـ ID في wrangler.toml صحيح
```

### خطأ: "Migrations already applied"
هذا طبيعي - يعني أن الـ migrations مطبقة بالفعل.

### خطأ: "Authentication required"
```powershell
# سجل دخول مرة أخرى
wrangler login
```

### خطأ: "Foreign key constraint failed"
تأكد من تطبيق الـ migrations بالترتيب الصحيح. احذف قاعدة البيانات وأعد إنشاءها:

```powershell
# احذف قاعدة البيانات المحلية
wrangler d1 delete soft_cream_erbz --local

# أعد تطبيق الـ migrations
wrangler d1 migrations apply soft_cream_erbz --local
```

## أوامر مفيدة

```powershell
# عرض جميع الجداول
wrangler d1 execute soft_cream_erbz --local --command="SELECT name FROM sqlite_master WHERE type='table'"

# عرض بنية جدول معين
wrangler d1 execute soft_cream_erbz --local --command="PRAGMA table_info(branches)"

# عرض البيانات من جدول
wrangler d1 execute soft_cream_erbz --local --command="SELECT * FROM branches"

# حذف جميع البيانات من جدول (احذر!)
wrangler d1 execute soft_cream_erbz --local --command="DELETE FROM branches"

# فتح Drizzle Studio (واجهة رسومية)
pnpm db:studio
```

## الخطوات التالية

بعد إعداد قاعدة البيانات:

1. ✅ تشغيل التطبيق: `pnpm dev`
2. ✅ إعداد Clerk للمصادقة
3. ✅ إضافة مستخدم تجريبي
4. ✅ إضافة فرع وبعض المنتجات
5. ✅ اختبار الوظائف الأساسية

## ملاحظات مهمة

### مبدأ المصدر الوحيد للحقيقة (Single Source of Truth)
- جميع أرصدة المخزون محسوبة من جدول `inventory_movements`
- لا يتم تخزين الأرصدة المحسوبة كحقول قابلة للتعديل
- هذا يضمن دقة البيانات ويمنع التناقضات

### سجل التدقيق الثابت (Immutable Audit Trail)
- جميع التغييرات مسجلة في `audit_logs`
- لا يمكن حذف أو تعديل سجلات التدقيق
- اللقطات التاريخية ثابتة بعد الموافقة

### سير عمل الموافقات
المستندات تتبع: Draft → Review → Approve → Post → Lock

## الدعم

إذا واجهت مشاكل:
1. تحقق من ملف `db/README.md` للتفاصيل الكاملة
2. راجع سجلات الأخطاء في Terminal
3. تأكد من تسجيل الدخول إلى Cloudflare: `wrangler whoami`
