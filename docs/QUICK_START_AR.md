# 🚀 دليل البدء السريع - Cloudflare Setup

## الخطوات السريعة (5 دقائق)

### 1️⃣ تسجيل الدخول وإنشاء قاعدة البيانات

قم بتشغيل السكريبت التلقائي:

```powershell
pnpm cloudflare:login
```

أو يدوياً:

```powershell
# تسجيل الدخول
wrangler login

# إنشاء قاعدة البيانات
wrangler d1 create inventory-erp-db
```

**احفظ الـ `database_id` الذي سيظهر لك!**

---

### 2️⃣ الحصول على Account ID

**الطريقة الأولى - من Terminal:**
```powershell
wrangler whoami
```

**الطريقة الثانية - من Dashboard:**
1. اذهب إلى: https://dash.cloudflare.com/
2. اختر حسابك
3. انسخ **Account ID** من الشريط الجانبي

---

### 3️⃣ إنشاء API Token

1. اذهب إلى: https://dash.cloudflare.com/profile/api-tokens
2. اضغط **Create Token**
3. اختر **Edit Cloudflare Workers** template
4. اضغط **Continue to summary** ثم **Create Token**
5. **انسخ التوكن فوراً!** (لن تراه مرة أخرى)

---

### 4️⃣ تحديث ملف `.env.local`

أنشئ أو حدّث الملف `.env.local`:

```env
# Cloudflare Configuration
CLOUDFLARE_ACCOUNT_ID=your_account_id_here
CLOUDFLARE_D1_DATABASE_ID=your_database_id_here
CLOUDFLARE_API_TOKEN=your_api_token_here

# Clerk Configuration (من Task 1)
NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY=your_clerk_key
CLERK_SECRET_KEY=your_clerk_secret
NEXT_PUBLIC_CLERK_SIGN_IN_URL=/sign-in
NEXT_PUBLIC_CLERK_SIGN_UP_URL=/sign-up
NEXT_PUBLIC_CLERK_AFTER_SIGN_IN_URL=/dashboard
NEXT_PUBLIC_CLERK_AFTER_SIGN_UP_URL=/dashboard
```

---

### 5️⃣ تطبيق Migrations

```powershell
pnpm db:setup:local
```

هذا الأمر سيقوم بـ:
- ✅ تطبيق جميع الجداول (18 جدول)
- ✅ إنشاء الـ Views
- ✅ إعداد قاعدة البيانات بالكامل

---

### 6️⃣ التحقق من النجاح

```powershell
pnpm db:studio
```

سيفتح Drizzle Studio حيث يمكنك رؤية جميع الجداول! 🎉

---

## الأوامر المفيدة

```powershell
# تسجيل الدخول إلى Cloudflare
pnpm cloudflare:login

# عرض قواعد البيانات
wrangler d1 list

# تطبيق migrations محلياً
pnpm db:setup:local

# فتح database GUI
pnpm db:studio

# تنفيذ استعلام SQL
wrangler d1 execute inventory-erp-db --local --command="SELECT * FROM branches"
```

---

## استكشاف الأخطاء السريع

### ❌ "wrangler: command not found"
```powershell
npm install -g wrangler
```

### ❌ "Not logged in"
```powershell
wrangler login
```

### ❌ "Database not found"
- تحقق من `database_id` في `wrangler.toml`
- تحقق من `database_id` في `.env.local`

---

## ✅ قائمة التحقق

- [ ] تسجيل الدخول إلى Cloudflare
- [ ] إنشاء قاعدة البيانات
- [ ] الحصول على Account ID
- [ ] إنشاء API Token
- [ ] تحديث `.env.local`
- [ ] تحديث `wrangler.toml`
- [ ] تطبيق migrations
- [ ] التحقق من Drizzle Studio

---

## 📚 مراجع إضافية

- **دليل مفصل**: `CLOUDFLARE_SETUP_AR.md`
- **دليل قاعدة البيانات**: `db/README.md`
- **ملخص Task 2**: `TASK_2_SUMMARY.md`

---

## 🆘 تحتاج مساعدة؟

إذا واجهت أي مشكلة:
1. راجع `CLOUDFLARE_SETUP_AR.md` للتفاصيل الكاملة
2. تحقق من قسم "استكشاف الأخطاء"
3. تأكد من أن جميع القيم في `.env.local` صحيحة

---

**بعد إتمام هذه الخطوات، ستكون قاعدة البيانات جاهزة تماماً! 🎉**
