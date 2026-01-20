# كيفية الحصول على Cloudflare API Token

## الخطوات بالتفصيل

### 1. افتح Cloudflare Dashboard

اذهب إلى: https://dash.cloudflare.com/profile/api-tokens

### 2. اضغط "Create Token"

ستجد زر أزرق في أعلى الصفحة.

### 3. اختر "Create Custom Token"

لا تستخدم القوالب الجاهزة، اختر "Custom Token" من الأسفل.

### 4. املأ البيانات

#### Token Name (اسم التوكن):
```
D1 Database Access - Development
```

#### Permissions (الصلاحيات):

**Account Permissions:**
- اضغط "+ Add more"
- اختر: `D1` من القائمة المنسدلة
- اختر: `Edit` من القائمة الثانية

#### Account Resources (موارد الحساب):

- Include → `Specific account`
- اختر حسابك من القائمة

#### Client IP Address Filtering (اختياري):
- اتركه فارغاً للسماح من أي IP

#### TTL (مدة الصلاحية):
- اختر مدة طويلة مثل: `1 year` أو `Never expires`

### 5. اضغط "Continue to summary"

راجع الصلاحيات:
```
Account - D1 - Edit
```

### 6. اضغط "Create Token"

### 7. انسخ التوكن

⚠️ **مهم جداً:** التوكن سيظهر **مرة واحدة فقط**!

انسخه الآن وضعه في مكان آمن.

### 8. ضع التوكن في .env.local

افتح ملف `.env.local` وضع التوكن:

```env
CLOUDFLARE_API_TOKEN=your_copied_token_here
```

**مثال:**
```env
CLOUDFLARE_API_TOKEN=AbCdEf123456_your_actual_token_GhIjKl789
```

### 9. احفظ الملف وأعد تشغيل التطبيق

```powershell
# أوقف التطبيق (Ctrl+C)
# ثم شغله مرة أخرى
pnpm next dev
```

## التحقق من التوكن

لاختبار أن التوكن يعمل:

```powershell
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

## إذا لم يعمل التوكن

### تحقق من الصلاحيات:

1. ارجع إلى: https://dash.cloudflare.com/profile/api-tokens
2. اضغط على "View" بجانب التوكن
3. تأكد من وجود: `Account - D1 - Edit`

### أنشئ توكن جديد:

إذا استمرت المشكلة، احذف التوكن القديم وأنشئ واحد جديد.

## الأمان

⚠️ **تحذيرات مهمة:**

1. **لا تشارك التوكن** مع أحد
2. **لا ترفعه إلى Git** (`.env.local` في `.gitignore`)
3. **استخدم توكن منفصل** لكل مشروع
4. **احذف التوكن** إذا تسرب

## الخطوة التالية

بعد إضافة التوكن، قم بتشغيل Migrations:

```powershell
pnpm wrangler d1 migrations apply DB --remote
```

ثم شغل التطبيق:

```powershell
pnpm next dev
```

---

**ملاحظة:** إذا واجهت أي مشاكل، راجع `CLOUDFLARE_D1_DIRECT_CONNECTION_AR.md` للمزيد من التفاصيل.
