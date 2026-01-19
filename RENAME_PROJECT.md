# دليل إعادة تسمية المشروع
# Project Rename Guide

## المشكلة / Problem

المجلد الحالي: `SOFT-CREAM-ERB-SYS`
- يحتوي على أحرف كبيرة
- يحتوي على شرطات
- قد يسبب مشاكل في بعض الأدوات

## الحل / Solution

إعادة التسمية إلى: `soft_erp_sys`

---

## الطريقة 1: إعادة تسمية المجلد الحالي (موصى بها)

### الخطوات:

1. **أغلق VS Code تماماً**

2. **افتح File Explorer (مستكشف الملفات)**

3. **اذهب إلى المجلد الأب** (المجلد الذي يحتوي على `SOFT-CREAM-ERB-SYS`)
   ```
   C:\Users\mahmo\Contacts\
   ```

4. **انقر بزر الماوس الأيمن على المجلد** `SOFT-CREAM-ERB-SYS`

5. **اختر "Rename" (إعادة تسمية)**

6. **اكتب الاسم الجديد**: `soft_erp_sys`

7. **اضغط Enter**

8. **افتح VS Code مرة أخرى**

9. **افتح المجلد الجديد**:
   ```
   File > Open Folder > C:\Users\mahmo\Contacts\soft_erp_sys
   ```

✅ **انتهى!** كل الملفات والإعدادات ستبقى كما هي.

---

## الطريقة 2: باستخدام PowerShell

إذا كنت تفضل استخدام Terminal:

```powershell
# 1. اذهب إلى المجلد الأب
cd C:\Users\mahmo\Contacts\

# 2. أعد تسمية المجلد
Rename-Item -Path "SOFT-CREAM-ERB-SYS" -NewName "soft_erp_sys"

# 3. ادخل إلى المجلد الجديد
cd soft_erp_sys
```

---

## الطريقة 3: نسخ إلى مجلد جديد (إذا كنت تريد الاحتفاظ بالقديم)

```powershell
# 1. اذهب إلى المجلد الأب
cd C:\Users\mahmo\Contacts\

# 2. انسخ المجلد بالكامل
Copy-Item -Path "SOFT-CREAM-ERB-SYS" -Destination "soft_erp_sys" -Recurse

# 3. ادخل إلى المجلد الجديد
cd soft_erp_sys
```

---

## بعد إعادة التسمية

### 1. تحديث Git Remote (إذا كنت تستخدم Git)

```powershell
# تحقق من الـ remote الحالي
git remote -v

# لا حاجة لتغيير شيء - Git يعمل بناءً على محتوى المجلد وليس اسمه
```

### 2. تحديث Terminal في VS Code

إذا كان Terminal مفتوح، أغلقه وافتحه مرة أخرى:
- اضغط `Ctrl + Shift + ` (backtick)
- أو من القائمة: Terminal > New Terminal

### 3. التحقق من أن كل شيء يعمل

```powershell
# تحقق من المسار الحالي
pwd

# يجب أن يظهر:
# C:\Users\mahmo\Contacts\soft_erp_sys

# تحقق من أن npm يعمل
pnpm install

# تحقق من أن المشروع يعمل
pnpm dev
```

---

## ملاحظات مهمة

### ✅ لن يتأثر:
- جميع الملفات والمجلدات
- إعدادات VS Code
- node_modules (ستبقى كما هي)
- Git history
- قاعدة البيانات المحلية

### ⚠️ قد تحتاج إلى:
- إعادة فتح VS Code في المجلد الجديد
- إعادة فتح Terminal جديد

### ❌ لا تحتاج إلى:
- إعادة تثبيت dependencies
- إعادة إنشاء قاعدة البيانات
- إعادة تسجيل الدخول إلى Cloudflare

---

## التحقق من النجاح

بعد إعادة التسمية، تحقق من:

```powershell
# 1. المسار الحالي
pwd
# يجب أن يظهر: C:\Users\mahmo\Contacts\soft_erp_sys

# 2. الملفات موجودة
ls

# 3. package.json موجود
cat package.json

# 4. المشروع يعمل
pnpm dev
```

---

## استكشاف الأخطاء

### مشكلة: "المجلد مستخدم من برنامج آخر"

**الحل:**
1. أغلق VS Code تماماً
2. أغلق أي Terminal مفتوح
3. أغلق أي برنامج قد يستخدم المجلد
4. حاول مرة أخرى

### مشكلة: "Access Denied"

**الحل:**
1. تأكد من أنك تملك صلاحيات على المجلد
2. شغل PowerShell كـ Administrator
3. حاول مرة أخرى

---

## الخلاصة

**الطريقة الموصى بها:**
1. أغلق VS Code
2. أعد تسمية المجلد من File Explorer
3. افتح VS Code في المجلد الجديد
4. استمر في العمل بشكل طبيعي

**الاسم الجديد:** `soft_erp_sys`
**المسار الجديد:** `C:\Users\mahmo\Contacts\soft_erp_sys`

✅ **بسيط وآمن وسريع!**
