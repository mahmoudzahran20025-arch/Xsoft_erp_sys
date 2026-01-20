# 🚀 ابدأ من هنا!

## الخطوات البسيطة:

### 1️⃣ إنشاء Repository على GitHub (دقيقتين)
افتح: https://github.com/new
- اسم: `soft-cream-erp`
- Private ✅
- Create repository

---

### 2️⃣ Push الكود (دقيقة)
**انسخ والصق هذه الأوامر:**

```powershell
git remote add origin https://github.com/mahmoud-zahran021/soft-cream-erp.git
git push -u origin main
```

**ملاحظة:** إذا كان اسم المستخدم مختلف، غيّر `mahmoud-zahran021` باسمك

---

### 3️⃣ Deploy على Cloudflare (5 دقائق)
افتح: https://dash.cloudflare.com
- Workers & Pages → Create → Pages → Connect to Git
- اختر: `soft-cream-erp`
- Framework: Next.js
- Build command: `pnpm build`
- Output: `.next`
- Save and Deploy

---

### 4️⃣ Environment Variables (3 دقائق)
في Cloudflare → Settings → Environment variables

أضف:
```
NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY = pk_test_YWJsZS1rcmlsbC0zNS5jbGVyay5hY2NvdW50cy5kZXYk
CLERK_SECRET_KEY = sk_test_iRzHQWMWuayoTY4LiG8n030TyGiLQ8JYHdCDWJtJ99
NEXT_PUBLIC_CLERK_SIGN_IN_URL = /sign-in
NEXT_PUBLIC_CLERK_SIGN_UP_URL = /sign-up
NEXT_PUBLIC_CLERK_AFTER_SIGN_IN_URL = /dashboard
NEXT_PUBLIC_CLERK_AFTER_SIGN_UP_URL = /dashboard
CLERK_DOMAIN = https://able-krill-35.clerk.accounts.dev
```

---

### 5️⃣ D1 Binding (دقيقة)
Settings → Functions → D1 database bindings
```
Variable name: DB
D1 database: soft_cream_erb
```

---

### 6️⃣ Re-deploy (دقيقة)
Deployments → Retry deployment

---

### 7️⃣ تحديث Clerk (دقيقة)
https://dashboard.clerk.com
- Settings → Domains
- أضف: `https://soft-cream-erp.pages.dev`

---

## ✅ خلاص!

افتح: `https://soft-cream-erp.pages.dev`

**كل حاجة هتشتغل!** 🎉

---

## 📚 ملفات مساعدة:

- `COMMANDS_TO_RUN_AR.md` - الأوامر بالتفصيل
- `DEPLOY_STEPS_NOW_AR.md` - شرح كل خطوة
- `GITHUB_DEPLOY_GUIDE_AR.md` - دليل كامل

---

**المجموع: ~15 دقيقة** ⏱️

**يلا! 🚀**
