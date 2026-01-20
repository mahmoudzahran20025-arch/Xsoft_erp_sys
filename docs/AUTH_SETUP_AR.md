# 🔐 إعداد نظام الحماية - دليل سريع

## 📋 الوضع الحالي

نظام الحماية **جاهز ومُعد بالكامل**، لكن في وضع التطوير حالياً.

## 🚀 البدء السريع

### الخطوة 1: تشغيل التطبيق

```bash
pnpm dev
```

### الخطوة 2: الوصول للتطبيق

افتح المتصفح على: `http://localhost:3000`

**✅ ستتمكن من الوصول لجميع الصفحات مباشرة بدون تسجيل دخول!**

## ⚙️ التحكم في وضع الحماية

### لتعطيل الحماية (وضع التطوير - الافتراضي):

في ملف `lib/config.ts`:

```typescript
export const SKIP_AUTH_IN_DEV = true  // ✅ الحماية معطلة
```

### لتفعيل الحماية (للاختبار):

```typescript
export const SKIP_AUTH_IN_DEV = false  // 🔒 الحماية مفعلة
```

## 👤 تغيير دور المستخدم للاختبار

في ملف `lib/config.ts`، غير قيمة `role`:

```typescript
export const DEV_MOCK_USER = {
  // ...
  role: 'Admin',  // غير هذا إلى: 'Admin' | 'Manager' | 'Cashier' | 'Staff'
}
```

### الأدوار المتاحة:

| الدور | الصلاحيات |
|------|-----------|
| **Admin** | 👑 صلاحيات كاملة - كل شيء |
| **Manager** | 📊 الموافقات والتقارير |
| **Cashier** | 💰 نقاط البيع والشيفتات فقط |
| **Staff** | 📝 المهام والحضور فقط |

## 🧪 اختبار الصلاحيات

### مثال 1: اختبار صلاحيات Admin

```typescript
// lib/config.ts
role: 'Admin'
```

✅ يمكنه الوصول لكل شيء

### مثال 2: اختبار صلاحيات Cashier

```typescript
// lib/config.ts
role: 'Cashier'
```

❌ لا يمكنه الوصول لإدارة المستخدمين
✅ يمكنه الوصول لنقاط البيع

## 📱 كيفية استخدام نظام الحماية في الكود

### في Server Components:

```typescript
import { requireAuth, requireRole } from '@/lib/auth'

export default async function AdminPage() {
  // يتطلب تسجيل دخول
  await requireAuth()
  
  // أو يتطلب دور معين
  const user = await requireRole(db, ['Admin', 'Manager'])
  
  return <div>مرحباً {user.full_name}</div>
}
```

### في Client Components:

```typescript
'use client'
import { useCurrentUser, usePermission } from '@/lib/hooks/use-auth'

export function MyComponent() {
  const { user } = useCurrentUser()
  const canDelete = usePermission('products:delete')
  
  return (
    <div>
      <p>المستخدم: {user?.full_name}</p>
      {canDelete && <button>حذف</button>}
    </div>
  )
}
```

### إخفاء عناصر حسب الصلاحية:

```typescript
import { RequirePermission } from '@/components/auth/require-permission'

<RequirePermission permission="products:write">
  <button>إضافة منتج</button>
</RequirePermission>
```

## 🔄 متى تحتاج لتفعيل الحماية الكاملة؟

### الآن (التطوير):
- ✅ الحماية معطلة
- ✅ تطوير سريع
- ✅ اختبار الواجهات

### لاحقاً (الإنتاج):
- 🚀 النشر على Cloudflare Pages
- 🔒 تفعيل Clerk Webhooks
- 👥 إضافة مستخدمين حقيقيين

## 📚 ملفات مهمة

| الملف | الوصف |
|------|-------|
| `lib/config.ts` | ⚙️ إعدادات الحماية |
| `middleware.ts` | 🛡️ حماية المسارات |
| `lib/auth.ts` | 🔐 وظائف الحماية |
| `lib/hooks/use-auth.ts` | 🪝 React Hooks |
| `docs/AUTH.md` | 📖 التوثيق الكامل (إنجليزي) |
| `docs/DEVELOPMENT_AUTH_AR.md` | 📖 دليل التطوير (عربي) |

## ❓ أسئلة شائعة

### س: لماذا لا أحتاج لتسجيل دخول؟
**ج:** لأن `SKIP_AUTH_IN_DEV = true` في ملف `lib/config.ts`

### س: كيف أختبر صلاحيات مختلفة؟
**ج:** غير قيمة `role` في `DEV_MOCK_USER` في ملف `lib/config.ts`

### س: هل يعمل نظام الحماية في الإنتاج؟
**ج:** نعم! عند النشر على Cloudflare Pages، سيعمل تلقائياً لأن `NODE_ENV` سيكون `production`

### س: كيف أفعّل الحماية للاختبار؟
**ج:** غير `SKIP_AUTH_IN_DEV` إلى `false` في `lib/config.ts`

## 🎯 الخلاصة

```
┌─────────────────────────────────────┐
│  وضع التطوير الحالي (الافتراضي)   │
├─────────────────────────────────────┤
│  ✅ الحماية معطلة                  │
│  ✅ وصول مباشر لكل الصفحات         │
│  ✅ مستخدم وهمي بدور Admin          │
│  ✅ يمكن تغيير الدور للاختبار      │
└─────────────────────────────────────┘
```

**🚀 ابدأ التطوير الآن بدون قلق من الحماية!**

عند الانتهاء من التطوير، ستحتاج فقط لتغيير `SKIP_AUTH_IN_DEV` إلى `false` والنشر على Cloudflare Pages.
