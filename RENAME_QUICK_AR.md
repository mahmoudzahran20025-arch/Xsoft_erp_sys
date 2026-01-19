# 🔄 إعادة تسمية المشروع - دليل سريع

## المشكلة
المجلد الحالي: `SOFT-CREAM-ERB-SYS`
- يحتوي على أحرف كبيرة وشرطات
- قد يسبب مشاكل مستقبلاً

## الحل
الاسم الجديد: `soft_erp_sys`

---

## ⚡ الطريقة السريعة (موصى بها)

### الخطوة 1: أغلق VS Code تماماً
اضغط `Alt + F4` أو `File > Exit`

### الخطوة 2: شغل السكريبت
افتح PowerShell في المجلد الحالي وشغل:

```powershell
pnpm rename:project
```

أو:

```powershell
powershell -ExecutionPolicy Bypass -File scripts/rename-project.ps1
```

### الخطوة 3: افتح VS Code في المجلد الجديد
السكريبت سيسألك إذا تريد فتح VS Code تلقائياً.

أو افتح يدوياً:
```powershell
code C:\Users\mahmo\Contacts\soft_erp_sys
```

✅ **انتهى!**

---

## 📝 الطريقة اليدوية (بديلة)

### 1. أغلق VS Code

### 2. افتح File Explorer
اضغط `Win + E`

### 3. اذهب إلى:
```
C:\Users\mahmo\Contacts\
```

### 4. انقر بزر الماوس الأيمن على `SOFT-CREAM-ERB-SYS`

### 5. اختر "Rename"

### 6. اكتب: `soft_erp_sys`

### 7. اضغط Enter

### 8. افتح VS Code في المجلد الجديد

---

## ✅ التحقق من النجاح

بعد إعادة التسمية:

```powershell
# تحقق من المسار
pwd
# يجب أن يظهر: C:\Users\mahmo\Contacts\soft_erp_sys

# تحقق من أن المشروع يعمل
pnpm dev
```

---

## ⚠️ ملاحظات مهمة

### لن يتأثر:
- ✅ جميع الملفات
- ✅ Git history
- ✅ node_modules
- ✅ قاعدة البيانات
- ✅ إعدادات VS Code

### قد تحتاج:
- 🔄 إعادة فتح Terminal جديد
- 🔄 إعادة فتح VS Code

### لا تحتاج:
- ❌ إعادة تثبيت dependencies
- ❌ إعادة إنشاء قاعدة البيانات
- ❌ إعادة تسجيل الدخول

---

## 🆘 مشاكل محتملة

### "المجلد مستخدم"
**الحل:**
1. أغلق VS Code تماماً
2. أغلق أي Terminal
3. حاول مرة أخرى

### "Access Denied"
**الحل:**
1. شغل PowerShell كـ Administrator
2. حاول مرة أخرى

---

## 📚 مراجع

- **دليل مفصل**: `RENAME_PROJECT.md`
- **السكريبت**: `scripts/rename-project.ps1`

---

**بعد إعادة التسمية، استمر في العمل بشكل طبيعي! 🚀**
