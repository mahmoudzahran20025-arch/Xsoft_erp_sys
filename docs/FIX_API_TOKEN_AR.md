# حل مشكلة API Token 🔑

## المشكلة

عند تشغيل `wrangler login` تظهر هذه الرسالة:
```
You are logged in with an API Token. 
Unset the CLOUDFLARE_API_TOKEN in the environment to log in via OAuth.
```

---

## الحل السريع ⚡

### الطريقة 1: إزالة API Token (موصى به)

```powershell
# 1. إزالة متغير البيئة
$env:CLOUDFLARE_API_TOKEN = $null

# 2. تسجيل الدخول عبر OAuth
wrangler login

# 3. تطبيق Migrations
wrangler d1 migrations apply soft_cream_erbz --local

# 4. إنشاء Views
wrangler d1 execute soft_cream_erbz --local --file=db/views.sql
```

### الطريقة 2: استخدام السكريبت البسيط

```powershell
# تشغيل السكريبت البسيط (يعمل مع API Token)
.\scripts\setup-database-simple.ps1
```

### الطريقة 3: الأوامر المباشرة

```powershell
# تطبيق Migrations مباشرة
wrangler d1 migrations apply soft_cream_erbz --local

# إنشاء Views
wrangler d1 execute soft_cream_erbz --local --file=db/views.sql

# التحقق من الجداول
wrangler d1 execute soft_cream_erbz --local --command="SELECT name FROM sqlite_master WHERE type='table'"
```

---

## التحقق من النجاح ✅

بعد تطبيق الأوامر، يجب أن ترى:

```
✅ Migrations applied successfully
✅ Views created successfully
```

ثم عند التحقق من الجداول:
```
attendance
audit_logs
branches
cash_shifts
categories
documents
document_items
inventory_daily_snapshots
inventory_movements
notifications
products
sales
sale_items
shift_expenses
system_settings
tasks
users
```

---

## إذا استمرت المشكلة 🔧

### تحقق من حالة تسجيل الدخول
```powershell
wrangler whoami
```

### تحقق من قواعد البيانات
```powershell
wrangler d1 list
```

### إعادة تعيين كاملة
```powershell
# 1. إزالة جميع متغيرات البيئة
$env:CLOUDFLARE_API_TOKEN = $null
$env:CLOUDFLARE_ACCOUNT_ID = $null

# 2. تسجيل خروج
wrangler logout

# 3. تسجيل دخول جديد
wrangler login

# 4. تطبيق Migrations
wrangler d1 migrations apply soft_cream_erbz --local
```

---

## الفرق بين OAuth و API Token

### OAuth (موصى به)
- ✅ أسهل في الاستخدام
- ✅ أكثر أماناً
- ✅ يعمل مع جميع أوامر wrangler
- ✅ لا يحتاج إعداد متغيرات بيئة

### API Token
- ⚠️ يحتاج إعداد يدوي
- ⚠️ قد يسبب مشاكل مع بعض الأوامر
- ✅ مفيد للـ CI/CD
- ✅ يعمل في البيئات الآلية

---

## الخطوات التالية 🎯

بعد حل المشكلة:

1. ✅ تطبيق Migrations
2. ✅ إنشاء Views
3. ✅ التحقق من الجداول
4. ✅ تشغيل التطبيق: `pnpm dev`
5. ✅ زيارة: http://localhost:3000

---

## أوامر مفيدة 💡

```powershell
# عرض حالة تسجيل الدخول
wrangler whoami

# عرض قواعد البيانات
wrangler d1 list

# عرض الجداول
wrangler d1 execute soft_cream_erbz --local --command="SELECT name FROM sqlite_master WHERE type='table'"

# عد الجداول
wrangler d1 execute soft_cream_erbz --local --command="SELECT COUNT(*) as count FROM sqlite_master WHERE type='table'"

# عرض بنية جدول
wrangler d1 execute soft_cream_erbz --local --command="PRAGMA table_info(branches)"
```

---

## ملاحظة مهمة ⚠️

إذا كنت تستخدم API Token في ملف `.env` أو `.env.local`:
```env
CLOUDFLARE_API_TOKEN=your_token_here
```

قم بإزالته أو تعليقه:
```env
# CLOUDFLARE_API_TOKEN=your_token_here
```

ثم أعد تشغيل Terminal وجرب مرة أخرى.

---

## الدعم 💬

إذا استمرت المشكلة:
1. تأكد من تحديث wrangler: `npm install -g wrangler@latest`
2. راجع `DATABASE_SETUP_AR.md` للتفاصيل الكاملة
3. جرب السكريبت البسيط: `.\scripts\setup-database-simple.ps1`
