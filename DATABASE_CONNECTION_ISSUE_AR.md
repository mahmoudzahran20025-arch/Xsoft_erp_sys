# مشكلة الاتصال بقاعدة البيانات

## المشكلة الحالية

عند محاولة الاتصال المباشر بـ Cloudflare D1 من Next.js development server، نواجه مشكلة:

```
Cannot read properties of undefined (reading 'prepare')
```

## السبب

Next.js في وضع التطوير (`next dev`) لا يدعم الاتصال المباشر بـ Cloudflare D1 REST API بشكل كامل. المشكلة تحدث لأن:

1. Drizzle ORM يتوقع D1 binding من Cloudflare Workers
2. REST API client الذي أنشأناه لا يتطابق تماماً مع D1 interface
3. بعض الاستعلامات المعقدة (مثل التقارير) تفشل

## الحلول المتاحة

### الحل 1: استخدام Wrangler Dev (موصى به) ✅

بدلاً من `next dev`، استخدم `wrangler pages dev`:

```powershell
# أوقف next dev الحالي (Ctrl+C)

# شغل التطبيق باستخدام Wrangler
pnpm wrangler pages dev --compatibility-date=2024-01-01 --d1=DB -- pnpm next dev
```

**المميزات:**
- ✅ اتصال حقيقي بـ D1
- ✅ جميع الاستعلامات تعمل
- ✅ بيئة مشابهة للإنتاج

**العيوب:**
- ⚠️ أبطأ قليلاً في التحميل
- ⚠️ يحتاج wrangler login

### الحل 2: استخدام Local SQLite (للتطوير السريع)

استخدم قاعدة بيانات SQLite محلية للتطوير:

```powershell
# أنشئ قاعدة بيانات محلية
pnpm wrangler d1 execute DB --local --file=./db/migrations/0000_bored_strong_guy.sql

# شغل التطبيق مع قاعدة البيانات المحلية
pnpm next dev
```

ثم عدّل `lib/db.ts` لاستخدام SQLite محلياً.

### الحل 3: تعطيل التقارير مؤقتاً

إذا كنت تريد فقط اختبار الصفحات الأساسية:

1. افتح `app/dashboard/dashboard-view.tsx`
2. عطّل تحميل التقارير مؤقتاً

## الحل الموصى به للاختبار الآن

استخدم **Wrangler Dev** لأنك تريد الاتصال المباشر بقاعدة البيانات:

```powershell
# 1. أوقف التطبيق الحالي
Ctrl+C

# 2. تأكد من تسجيل الدخول
pnpm wrangler login

# 3. شغل التطبيق مع Wrangler
pnpm wrangler pages dev --compatibility-date=2024-01-01 --d1=DB -- pnpm next dev
```

## ملاحظات مهمة

### لماذا لا يعمل REST API بشكل كامل؟

Cloudflare D1 REST API مصمم للاستخدام من خارج Workers، لكن:
- Drizzle ORM يتوقع D1 binding الأصلي
- بعض الميزات (مثل transactions، batch queries) لا تعمل بنفس الطريقة
- Performance أقل من D1 binding المباشر

### متى تستخدم كل حل؟

| الحالة | الحل المناسب |
|--------|--------------|
| تطوير وتجربة سريعة | Local SQLite |
| اختبار مع بيانات حقيقية | Wrangler Dev |
| الإنتاج | Cloudflare Workers/Pages |

## الخطوات التالية

1. **للاختبار الآن:** استخدم Wrangler Dev
2. **للتطوير السريع:** أنشئ قاعدة بيانات SQLite محلية
3. **للإنتاج:** Deploy إلى Cloudflare Pages

---

**💡 نصيحة:** Wrangler Dev هو الأقرب لبيئة الإنتاج، لذا استخدمه للاختبار النهائي قبل Deploy.
