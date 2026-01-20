# 🔧 Setup بيئة التطوير المحلية

## المشكلة الحالية:

`better-sqlite3` محتاج **build tools** على Windows وده معقد شوية.

---

## ✅ الحل الأفضل: استخدام Wrangler مع D1 Local

### المميزات:
- ✅ **لا يحتاج build tools**
- ✅ **D1 محلي** - نفس البيئة زي Production
- ✅ **سريع** - لا مشاكل
- ✅ **سهل** - أمر واحد

---

## 🚀 الخطوات:

### 1️⃣ Setup D1 Local Database

```powershell
# إنشاء قاعدة بيانات محلية
pnpm wrangler d1 execute soft_cream_erbz --local --file=db/migrations/0000_bored_strong_guy.sql
```

### 2️⃣ تشغيل Dev Server مع Wrangler

```powershell
# بدل pnpm dev، استخدم:
pnpm wrangler pages dev .next --compatibility-date=2024-01-01 --d1=DB=soft_cream_erbz
```

**أو أسهل:**

```powershell
# أضف script جديد في package.json
pnpm dev:local
```

---

## 📝 تحديث package.json

أضف هذا الـ script:

```json
{
  "scripts": {
    "dev": "next dev",
    "dev:local": "wrangler pages dev .next --compatibility-date=2024-01-01 --d1=DB=soft_cream_erbz",
    "dev:build": "next build && pnpm dev:local"
  }
}
```

---

## 🎯 الاستخدام:

### للتطوير العادي (HTTP API):
```powershell
pnpm dev
```

### للتطوير مع D1 محلي (موصى به):
```powershell
# Build أولاً
pnpm build

# ثم شغل مع wrangler
pnpm dev:local
```

---

## ⚡ الحل الأسرع: Deploy على Cloudflare Pages

**بصراحة، أسرع حل:**

1. Deploy على Cloudflare Pages (15 دقيقة)
2. كل حاجة تشتغل 100%
3. تطور على Production مباشرة
4. لا مشاكل، لا تعقيدات

**الأوامر:**
```powershell
# الكود موجود على GitHub بالفعل ✅
# فقط اذهب إلى:
https://dash.cloudflare.com
# Workers & Pages → Create → Pages → Connect to Git
```

---

## 💡 التوصية:

### للتطوير السريع:
**Deploy على Cloudflare Pages الآن** ✅

### للتطوير المحلي:
**استخدم wrangler pages dev** (محتاج build أولاً)

### للتطوير البسيط:
**استخدم pnpm dev** (بعض الصفحات فيها مشاكل)

---

## 🤔 أيهما تختار؟

**أ) Deploy على Cloudflare Pages** (15 دقيقة - موصى به) ⭐⭐⭐⭐⭐

**ب) استخدام wrangler pages dev** (محتاج build كل مرة) ⭐⭐⭐

**ج) الوضع الحالي** (pnpm dev - بعض المشاكل) ⭐⭐

---

**قرارك؟** 🎯
