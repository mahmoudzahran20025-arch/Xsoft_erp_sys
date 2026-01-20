# 🚀 دليل GitHub و Deploy الكامل

## الخطوة 1: إعداد GitHub Repository

### أ) إنشاء Repository جديد

1. اذهب إلى: https://github.com/new
2. Repository name: `soft-cream-erp` (أو أي اسم تريده)
3. Description: `نظام ERP لإدارة المخزون والمبيعات`
4. **Private** (موصى به للمشاريع التجارية)
5. **لا تضف** README أو .gitignore أو License
6. اضغط **Create repository**

### ب) ربط المشروع بـ GitHub

```powershell
# 1. Initialize git (إذا لم يكن موجود)
git init

# 2. Add all files
git add .

# 3. Commit
git commit -m "Initial commit - Soft Cream ERP System"

# 4. Add remote (استبدل YOUR_USERNAME باسم المستخدم)
git remote add origin https://github.com/YOUR_USERNAME/soft-cream-erp.git

# 5. Push
git branch -M main
git push -u origin main
```

---

## الخطوة 2: التحقق من .gitignore

تأكد أن `.gitignore` يحتوي على:

```
# dependencies
/node_modules
/.pnp
.pnp.js

# testing
/coverage

# next.js
/.next/
/out/

# production
/build

# misc
.DS_Store
*.pem

# debug
npm-debug.log*
yarn-debug.log*
yarn-error.log*

# local env files
.env*.local
.env.local
.env.development.local
.env.test.local
.env.production.local

# vercel
.vercel

# typescript
*.tsbuildinfo
next-env.d.ts

# wrangler
.wrangler/
wrangler.toml

# database
*.sqlite
*.db
```

**مهم جداً:** `.env.local` يجب أن يكون في `.gitignore` لحماية API Keys!

---

## الخطوة 3: Deploy على Cloudflare Pages

### أ) الذهاب إلى Cloudflare Dashboard

1. افتح: https://dash.cloudflare.com
2. من القائمة الجانبية: **Workers & Pages**
3. اضغط **Create application**
4. اختر **Pages**
5. اضغط **Connect to Git**

### ب) ربط GitHub

1. اختر **GitHub**
2. إذا لم تكن مسجل دخول، سجل دخول GitHub
3. اختر **Repository** الخاص بك: `soft-cream-erp`
4. اضغط **Begin setup**

### ج) إعدادات Build

```
Project name: soft-cream-erp
Production branch: main

Build settings:
- Framework preset: Next.js
- Build command: pnpm build
- Build output directory: .next
- Root directory: (leave empty)

Environment variables: (سنضيفها في الخطوة التالية)
```

اضغط **Save and Deploy**

---

## الخطوة 4: إضافة Environment Variables

بعد Deploy الأول (سيفشل - عادي):

### أ) اذهب إلى Settings

1. في صفحة المشروع، اضغط **Settings**
2. اضغط **Environment variables**
3. أضف المتغيرات التالية:

```
NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY=pk_test_YWJsZS1rcmlsbC0zNS5jbGVyay5hY2NvdW50cy5kZXYk
CLERK_SECRET_KEY=sk_test_iRzHQWMWuayoTY4LiG8n030TyGiLQ8JYHdCDWJtJ99
NEXT_PUBLIC_CLERK_SIGN_IN_URL=/sign-in
NEXT_PUBLIC_CLERK_SIGN_UP_URL=/sign-up
NEXT_PUBLIC_CLERK_AFTER_SIGN_IN_URL=/dashboard
NEXT_PUBLIC_CLERK_AFTER_SIGN_UP_URL=/dashboard
CLERK_DOMAIN=https://able-krill-35.clerk.accounts.dev
```

**ملاحظة:** لا تضيف `CLOUDFLARE_API_TOKEN` في Production!

### ب) احفظ المتغيرات

اضغط **Save**

---

## الخطوة 5: إضافة D1 Database Binding

### أ) اذهب إلى Settings → Functions

1. في صفحة المشروع، **Settings**
2. اضغط **Functions**
3. scroll down لـ **D1 database bindings**

### ب) أضف Binding

1. اضغط **Add binding**
2. Variable name: `DB` (بالضبط هكذا!)
3. D1 database: اختر `soft_cream_erb`
4. اضغط **Save**

---

## الخطوة 6: Re-deploy

### الطريقة 1: من Dashboard

1. اذهب إلى **Deployments**
2. اضغط **Retry deployment** على آخر deployment

### الطريقة 2: Push جديد

```powershell
# عدل أي ملف بسيط
git add .
git commit -m "Add D1 binding"
git push
```

Cloudflare سيعمل Deploy تلقائياً!

---

## الخطوة 7: تحديث Clerk Settings

### أ) اذهب إلى Clerk Dashboard

https://dashboard.clerk.com

### ب) حدّث URLs

1. اختر مشروعك
2. **Settings** → **Domains**
3. أضف Domain الجديد:
   ```
   https://soft-cream-erp.pages.dev
   ```

4. **Settings** → **Paths**
5. تأكد من:
   ```
   Sign-in URL: /sign-in
   Sign-up URL: /sign-up
   After sign-in URL: /dashboard
   After sign-up URL: /dashboard
   ```

---

## الخطوة 8: اختبار التطبيق

### أ) افتح الرابط

```
https://soft-cream-erp.pages.dev
```

(أو الرابط الذي ظهر لك في Cloudflare)

### ب) اختبر الصفحات

- ✅ `/` - الصفحة الرئيسية
- ✅ `/sign-in` - تسجيل الدخول
- ✅ `/dashboard` - Dashboard (يجب أن يعمل 100%!)
- ✅ `/dashboard/branches` - الفروع
- ✅ `/dashboard/products` - المنتجات
- ✅ `/dashboard/reports` - التقارير (يجب أن تعمل!)

---

## الخطوة 9: Custom Domain (اختياري)

### إذا كان عندك Domain خاص:

1. في Cloudflare Pages: **Custom domains**
2. اضغط **Set up a custom domain**
3. أدخل Domain: `yourdomain.com`
4. Cloudflare سيضيف DNS records تلقائياً
5. انتظر 5-10 دقائق للـ SSL

---

## 🎯 ملخص الخطوات:

1. ✅ إنشاء GitHub Repository
2. ✅ Push الكود
3. ✅ ربط Cloudflare بـ GitHub
4. ✅ إضافة Environment Variables
5. ✅ إضافة D1 Binding
6. ✅ Re-deploy
7. ✅ تحديث Clerk Settings
8. ✅ اختبار التطبيق

---

## 🔄 التحديثات المستقبلية

### كل مرة تعدل الكود:

```powershell
git add .
git commit -m "وصف التعديل"
git push
```

**Cloudflare سيعمل Deploy تلقائياً!** 🚀

---

## 🐛 Troubleshooting

### مشكلة: Build فشل

**الحل:**
1. شوف logs في Cloudflare Dashboard
2. تأكد من Environment Variables
3. جرب Build محلياً: `pnpm build`

### مشكلة: Database لا يعمل

**الحل:**
1. تأكد من D1 Binding في Settings → Functions
2. Variable name يجب أن يكون `DB` بالضبط
3. Re-deploy

### مشكلة: Clerk Authentication لا يعمل

**الحل:**
1. تأكد من Environment Variables في Cloudflare
2. حدّث Clerk Dashboard → Domains
3. أضف `https://your-project.pages.dev`

---

## 📊 بعد Deploy الناجح:

### ستحصل على:

- ✅ رابط مباشر: `https://soft-cream-erp.pages.dev`
- ✅ SSL مجاني
- ✅ CDN عالمي
- ✅ Auto-deploy من GitHub
- ✅ Preview deployments لكل branch
- ✅ Analytics مجاني

### كل الصفحات ستعمل 100%:

- ✅ Dashboard
- ✅ Reports
- ✅ POS
- ✅ Inventory
- ✅ كل حاجة!

---

## 🎉 مبروك!

التطبيق الآن **Live** و **Production-ready**!

**الرابط:** `https://soft-cream-erp.pages.dev`
