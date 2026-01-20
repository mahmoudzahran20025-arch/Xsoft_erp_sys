# البدء السريع - قاعدة البيانات

## ✅ ما تم إنجازه

تم تعديل النظام للاتصال **مباشرة** بقاعدة بيانات Cloudflare D1 في الإنتاج.

## 🚀 خطوات البدء (3 خطوات فقط!)

### الخطوة 1: احصل على API Token

1. اذهب إلى: https://dash.cloudflare.com/profile/api-tokens
2. اضغط "Create Token" → "Create Custom Token"
3. أضف صلاحية: `Account - D1 - Edit`
4. انسخ التوكن

📖 **دليل مفصل:** راجع `GET_API_TOKEN_AR.md`

### الخطوة 2: ضع التوكن في .env.local

افتح ملف `.env.local` وضع التوكن:

```env
CLOUDFLARE_API_TOKEN=your_token_here
```

### الخطوة 3: أنشئ الجداول وشغل التطبيق

```powershell
# أنشئ الجداول في قاعدة البيانات
pnpm wrangler d1 migrations apply DB --remote

# شغل التطبيق
pnpm next dev
```

## ✨ جاهز!

افتح المتصفح: http://localhost:3000/dashboard

## 📚 ملفات مساعدة

- `GET_API_TOKEN_AR.md` - كيفية الحصول على API Token (خطوة بخطوة)
- `CLOUDFLARE_D1_DIRECT_CONNECTION_AR.md` - شرح تفصيلي للاتصال
- `DATABASE_FIX_AR.md` - حل المشاكل الشائعة

## 🔍 اختبار الاتصال

```powershell
# اختبر الاتصال بقاعدة البيانات
pnpm wrangler d1 execute DB --remote --command="SELECT 1;"
```

إذا نجح، ستحصل على:
```
┌───┐
│ 1 │
├───┤
│ 1 │
└───┘
```

## 🎯 الخطوات التالية

بعد تشغيل التطبيق:

1. ✅ اختبر صفحة الإعدادات: `/dashboard/settings`
2. ✅ أنشئ فرع جديد: `/dashboard/branches`
3. ✅ أضف منتجات: `/dashboard/products`
4. ✅ اختبر المخزون: `/dashboard/inventory`

## ❓ مشاكل شائعة

### "Missing Cloudflare credentials"
**الحل:** تأكد من وجود التوكن في `.env.local`

### "Authentication error [code: 10000]"
**الحل:** التوكن غير صحيح أو منتهي. أنشئ توكن جديد.

### "table does not exist"
**الحل:** شغل Migrations:
```powershell
pnpm wrangler d1 migrations apply DB --remote
```

---

**💡 نصيحة:** احفظ API Token في مكان آمن، ستحتاجه مرة أخرى!
