# تحليل الملفات غير المستخدمة

**تاريخ التحليل**: 2026-01-22
**الهدف**: تحديد الملفات التي يمكن حذفها أو ترحيلها

---

## 1. ملفات الـ Services القديمة (Drizzle-based)

**المسار**: `worker/src/services/`

**الملفات التي ستُستبدل بالـ Repositories الجديدة:**

| الملف | الحجم | الحالة | البديل |
|-------|-------|--------|--------|
| `tasks.ts` | 6.5 KB | 🔄 ستُستبدل | `repositories/tasks.repository.ts` |
| `attendance.ts` | 8.4 KB | 🔄 ستُستبدل | `repositories/attendance.repository.ts` (قيد الإنشاء) |

**الملفات التي تحتاج ترحيل:**
| الملف | الحجم | الأولوية |
|-------|-------|----------|
| `branches.ts` | 3.4 KB | متوسطة |
| `categories.ts` | 8.4 KB | متوسطة |
| `products.ts` | 5.1 KB | متوسطة |
| `products-service.ts` | 4.9 KB | مكررة! |
| `inventory.ts` | 20 KB | عالية (ملف كبير) |
| `reports.ts` | 21 KB | عالية (ملف كبير) |
| `sales.ts` | 10 KB | عالية |
| `shifts.ts` | 9.4 KB | متوسطة |

**ملفات اختبار قديمة:**
| الملف | الحالة |
|-------|--------|
| `attendance.test.ts` | ⚠️ تحتاج تحديث |
| `expenses.test.ts` | ⚠️ تحتاج تحديث |
| `payroll.test.ts` | ⚠️ تحتاج تحديث |
| `shifts.test.ts` | ⚠️ تحتاج تحديث |
| `workflow.test.ts` | ⚠️ تحتاج تحديث |

---

## 2. ملفات DB مكررة

**المسار**: `worker/src/`

| الملف | الحالة | السبب |
|-------|--------|-------|
| `db.ts` | 🔴 مكررة | يوجد `db/index.ts` |
| `db/index.ts` | 🟡 قديمة | استُبدلت بـ `db/sql/executor.ts` |

**التوصية**: 
- الإبقاء على `db/schema.ts` كمرجع للـ Schema
- حذف `db.ts` و `db/index.ts` بعد ترحيل كل الـ Services

---

## 3. ملفات يمكن حذفها فوراً

| الملف | السبب |
|-------|--------|
| `services/.gitkeep` | ملف marker فارغ |

---

## 4. ملفات مكررة في الوظيفة

| الملف 1 | الملف 2 | الحل |
|---------|---------|------|
| `products.ts` | `products-service.ts` | دمج في repository واحد |

---

## 5. خطة التنظيف المقترحة

### المرحلة 1 (بعد ترحيل Tasks كاملاً)
```bash
# حذف service القديم
rm worker/src/services/tasks.ts
```

### المرحلة 2 (بعد ترحيل Attendance)
```bash
rm worker/src/services/attendance.ts
rm worker/src/services/attendance.test.ts
```

### المرحلة 3 (بعد ترحيل كل الـ Services)
```bash
# حذف ملفات DB القديمة
rm worker/src/db.ts
rm worker/src/db/index.ts

# الإبقاء على:
# - worker/src/db/schema.ts (مرجع)
# - worker/src/db/sql/* (الجديد)
```

---

## 6. ملخص

**إجمالي الملفات القديمة**: 23 ملف في `/services/`
**الحجم الإجمالي**: ~130 KB

**ما يمكن حذفه الآن**: 
- `services/.gitkeep` (0 KB)

**ما يجب ترحيله أولاً**:
- كل الـ Services إلى Repositories
- ثم حذف الملفات القديمة تدريجياً

---

## 7. التوصية النهائية

> ⚠️ **لا تحذف أي ملف services الآن!**
> 
> النظام يعمل حالياً بالملفات القديمة.
> يجب ترحيل Routes أولاً لاستخدام Repositories الجديدة.
> ثم يمكن حذف الملفات القديمة تدريجياً.

**الترتيب الصحيح**:
1. ✅ إنشاء SQL Queries والـ Repositories (تم)
2. ⏳ ربط Routes الجديدة بالـ Repositories
3. ⏳ اختبار الـ Routes الجديدة
4. ⏳ إزالة الـ Routes القديمة
5. ⏳ حذف الـ Services القديمة
