# الاتصال المباشر بقاعدة بيانات Cloudflare D1

## نظرة عامة

تم تعديل النظام للاتصال **مباشرة** بقاعدة بيانات Cloudflare D1 في الإنتاج، بدون الحاجة لقاعدة بيانات محلية.

## المميزات

✅ **اتصال مباشر** بقاعدة البيانات الحقيقية  
✅ **لا حاجة لـ wrangler dev** أو قاعدة بيانات محلية  
✅ **بيانات حقيقية** من أول يوم  
✅ **سهولة الاختبار** والتطوير  

## الخطوات المطلوبة

### 1. إنشاء API Token من Cloudflare

#### أ. افتح صفحة API Tokens:
```
https://dash.cloudflare.com/profile/api-tokens
```

#### ب. اضغط على "Create Token"

#### ج. اختر "Create Custom Token"

#### د. أعط التوكن اسماً مثل: `D1 Database Access`

#### هـ. أضف الصلاحيات التالية:

**Account Permissions:**
- `D1` → `Edit`

**Account Resources:**
- Include → `Specific account` → اختر حسابك

#### و. اضغط "Continue to summary" ثم "Create Token"

#### ز. **انسخ التوكن** (سيظهر مرة واحدة فقط!)

### 2. إضافة API Token إلى .env.local

افتح ملف `.env.local` وضع التوكن:

```env
CLOUDFLARE_API_TOKEN=your_actual_token_here
```

**مثال:**
```env
CLOUDFLARE_API_TOKEN=6xF9ECue9Ifh7m4Ua1goEAF3xk61Egpr2svIogBq
```

### 3. التأكد من وجود معلومات الحساب

تأكد من وجود هذه المتغيرات في `.env.local`:

```env
CLOUDFLARE_ACCOUNT_ID=c64594e676ab775414cf587f60fc73cb
CLOUDFLARE_D1_DATABASE_ID=8e7cce4e-9b6f-4ae1-95cf-ef2f2f8aa117
CLOUDFLARE_API_TOKEN=your_token_here
```

### 4. إنشاء الجداول في قاعدة البيانات

قم بتشغيل Migration على قاعدة البيانات الحقيقية:

```powershell
pnpm wrangler d1 migrations apply DB --remote
```

أو قم بتنفيذ ملف SQL مباشرة:

```powershell
pnpm wrangler d1 execute DB --remote --file=./db/migrations/0000_bored_strong_guy.sql
```

### 5. تشغيل التطبيق

```powershell
pnpm next dev
```

الآن التطبيق متصل مباشرة بقاعدة بيانات Cloudflare D1! 🎉

## التحقق من الاتصال

### 1. افتح المتصفح:
```
http://localhost:3000/dashboard
```

### 2. جرب إنشاء فرع جديد:
```
http://localhost:3000/dashboard/branches
```

### 3. تحقق من البيانات في Cloudflare Dashboard:
```
https://dash.cloudflare.com/[account_id]/workers/d1
```

## استكشاف الأخطاء

### خطأ: "Missing Cloudflare credentials"

**الحل:** تأكد من وجود جميع المتغيرات في `.env.local`:
- `CLOUDFLARE_ACCOUNT_ID`
- `CLOUDFLARE_D1_DATABASE_ID`
- `CLOUDFLARE_API_TOKEN`

### خطأ: "D1 Query failed: 401"

**الحل:** API Token غير صحيح أو منتهي الصلاحية. أنشئ توكن جديد.

### خطأ: "D1 Query failed: 403"

**الحل:** API Token لا يملك صلاحيات D1. تأكد من إضافة صلاحية `D1 Edit`.

### خطأ: "table does not exist"

**الحل:** لم يتم تشغيل Migrations. قم بتشغيل:
```powershell
pnpm wrangler d1 migrations apply DB --remote
```

## إضافة بيانات تجريبية

بعد إنشاء الجداول، يمكنك إضافة بيانات تجريبية:

```powershell
pnpm wrangler d1 execute DB --remote --file=./db/seed.sql
```

أو استخدم TypeScript seed script:
```powershell
pnpm tsx db/seed.ts
```

## الأمان

⚠️ **مهم جداً:**

1. **لا ترفع `.env.local` إلى Git** (موجود في `.gitignore`)
2. **لا تشارك API Token** مع أحد
3. **استخدم API Token منفصل** لكل بيئة (Development, Production)
4. **قم بتدوير التوكن** بشكل دوري

## الفرق بين البيئات

### Development (التطوير):
- يستخدم API Token للاتصال بـ D1
- يعمل مع `next dev`
- بيانات حقيقية من Cloudflare

### Production (الإنتاج):
- يستخدم Workers Binding (تلقائي)
- لا يحتاج API Token
- أسرع وأكثر أماناً

## الخطوات التالية

بعد الاتصال بنجاح:

1. ✅ اختبر جميع الصفحات
2. ✅ أضف بيانات تجريبية
3. ✅ اختبر صفحة الإعدادات: `/dashboard/settings`
4. ✅ اختبر إنشاء فروع ومنتجات
5. ✅ اختبر نظام المخزون

## الدعم

إذا واجهت أي مشاكل:
- راجع `DATABASE_FIX_AR.md`
- راجع `CLOUDFLARE_SETUP_AR.md`
- تحقق من Cloudflare Dashboard للأخطاء

---

**ملاحظة:** هذا الحل مثالي لبداية المشروع والتطوير السريع. في الإنتاج، سيستخدم النظام Workers Binding تلقائياً.
