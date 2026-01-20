# الخطوات التالية - اتصال قاعدة البيانات

## الوضع الحالي ✅

- ✅ النظام معدّل للاتصال المباشر بـ Cloudflare D1
- ✅ ملف `.env.local` جاهز
- ⏳ تحتاج فقط إلى إضافة API Token

## الخطوة 1: احصل على API Token

### الصلاحيات المطلوبة (فقط واحدة!):

```
Account → D1 → Edit
```

**لا تضف أي صلاحيات أخرى!**

### الخطوات:

1. اذهب إلى: https://dash.cloudflare.com/profile/api-tokens
2. اضغط **"Create Token"**
3. اختر **"Create Custom Token"**
4. في Permissions:
   - اضغط **"+ Add more"**
   - اختر: **D1**
   - اختر: **Edit**
5. في Account Resources:
   - اختر: **Specific account**
   - اختر حسابك
6. اضغط **"Continue to summary"**
7. اضغط **"Create Token"**
8. **انسخ التوكن** (سيظهر مرة واحدة فقط!)

## الخطوة 2: ضع التوكن في .env.local

افتح ملف `.env.local` وغيّر هذا السطر:

```env
CLOUDFLARE_API_TOKEN=YOUR_API_TOKEN_HERE
```

إلى:

```env
CLOUDFLARE_API_TOKEN=التوكن_الذي_نسخته
```

## الخطوة 3: أنشئ الجداول

```powershell
pnpm wrangler d1 migrations apply DB --remote
```

## الخطوة 4: شغل التطبيق

```powershell
pnpm next dev
```

## الخطوة 5: اختبر النظام

افتح المتصفح: http://localhost:3000/dashboard

جرب:
- ✅ صفحة الإعدادات: `/dashboard/settings`
- ✅ إنشاء فرع: `/dashboard/branches`
- ✅ إضافة منتج: `/dashboard/products`

---

## خيار بديل: إصلاح wrangler login

إذا كنت تفضل استخدام `wrangler login` بدلاً من API Token:

```powershell
# امسح الجلسة القديمة
pnpm wrangler logout

# سجل دخول من جديد
pnpm wrangler login
```

لكن **API Token أسرع وأسهل** للتطوير!

---

## مشاكل شائعة

### "Authentication error [code: 10000]"
**الحل:** التوكن غير صحيح. أنشئ توكن جديد.

### "table does not exist"
**الحل:** شغل Migrations:
```powershell
pnpm wrangler d1 migrations apply DB --remote
```

### "Cannot read properties of null"
**الحل:** تأكد من وجود التوكن في `.env.local` وأعد تشغيل التطبيق.

---

**💡 نصيحة:** احفظ API Token في مكان آمن، ستحتاجه مرة أخرى!
