# إصلاح خطأ قاعدة البيانات

## المشكلة
```
Cannot read properties of null (reading 'prepare')
```

هذا الخطأ يحدث لأن قاعدة البيانات D1 غير متصلة بشكل صحيح في بيئة التطوير المحلية.

## الحل

تم تحديث ملف `lib/db.ts` ليستخدم **better-sqlite3** تلقائياً في بيئة التطوير المحلية.

### الخطوات المطلوبة:

#### 1. إنشاء قاعدة البيانات المحلية

قم بتشغيل أحد الأوامر التالية:

**الخيار الأول (الموصى به):**
```powershell
pnpm wrangler d1 execute DB --local --file=./db/migrations/0000_bored_strong_guy.sql
```

**الخيار الثاني:**
```powershell
pnpm wrangler d1 migrations apply DB --local
```

#### 2. تشغيل التطبيق

**للتطوير المحلي:**
```powershell
pnpm dev
```

هذا الأمر يستخدم `wrangler pages dev` الذي يوفر بيئة Cloudflare كاملة محلياً.

**أو استخدم Next.js مباشرة (يستخدم better-sqlite3):**
```powershell
pnpm next dev
```

## كيف يعمل الحل؟

### في بيئة التطوير (Development):
- يستخدم النظام **better-sqlite3** للاتصال بقاعدة بيانات SQLite محلية
- الملف الموجود في: `.wrangler/state/v3/d1/miniflare-D1DatabaseObject/db.sqlite`
- لا حاجة لاتصال بالإنترنت أو Cloudflare

### في بيئة الإنتاج (Production):
- يستخدم النظام **Cloudflare D1** الحقيقي
- يتم الاتصال عبر Workers/Pages binding

## التحقق من نجاح الإعداد

بعد تشغيل الأوامر أعلاه، يجب أن:

1. ✅ يتم إنشاء مجلد `.wrangler/state/`
2. ✅ يحتوي على ملف `db.sqlite`
3. ✅ يعمل التطبيق بدون أخطاء قاعدة البيانات

## استكشاف الأخطاء

### إذا استمر الخطأ:

1. **تأكد من وجود ملف قاعدة البيانات:**
```powershell
Test-Path .wrangler/state/v3/d1/miniflare-D1DatabaseObject/db.sqlite
```

2. **أعد إنشاء قاعدة البيانات:**
```powershell
Remove-Item -Recurse -Force .wrangler
pnpm wrangler d1 execute DB --local --file=./db/migrations/0000_bored_strong_guy.sql
```

3. **تحقق من تثبيت better-sqlite3:**
```powershell
pnpm list better-sqlite3
```

إذا لم يكن مثبتاً:
```powershell
pnpm add -D better-sqlite3
```

## ملاحظات مهمة

- 🔒 **الأمان**: ملف `.wrangler/` مضاف إلى `.gitignore` ولن يتم رفعه إلى Git
- 📦 **البيانات التجريبية**: يمكنك إضافة بيانات تجريبية باستخدام `db/seed.ts`
- 🔄 **المزامنة**: قاعدة البيانات المحلية منفصلة عن قاعدة الإنتاج

## الخطوات التالية

بعد إصلاح قاعدة البيانات، يمكنك:

1. ✅ اختبار صفحة الإعدادات: `http://localhost:3000/dashboard/settings`
2. ✅ إضافة بيانات تجريبية
3. ✅ اختبار جميع الصفحات

## الدعم

إذا واجهت أي مشاكل، راجع:
- `db/README.md` - دليل قاعدة البيانات
- `DATABASE_SETUP_AR.md` - دليل الإعداد الكامل
- `QUICK_START_AR.md` - دليل البدء السريع
