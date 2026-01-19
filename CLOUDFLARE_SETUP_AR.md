# إعداد قاعدة البيانات - دليل شامل

## المشكلة الحالية

واجهنا مشكلة مع أداة `wrangler` عند محاولة تطبيق migrations على قاعدة البيانات المحلية. الخطأ هو:
```
X [ERROR] write EOF
```

هذا خطأ معروف في wrangler ولا يمكن حله مباشرة.

## الحلول المتاحة

### الحل 1: استخدام Python (موصى به)

إذا كان لديك Python مثبت على جهازك:

```powershell
python scripts/setup-database.py
```

أو:

```powershell
python3 scripts/setup-database.py
```

### الحل 2: استخدام SQLite3 مباشرة

إذا كان لديك SQLite3 مثبت:

```powershell
powershell -ExecutionPolicy Bypass -File scripts/setup-database-sqlite.ps1
```

لتثبيت SQLite3:
- عبر Chocolatey: `choco install sqlite`
- عبر Scoop: `scoop install sqlite`
- تحميل مباشر من: https://www.sqlite.org/download.html

### الحل 3: الإعداد اليدوي (الأسهل)

#### الخطوة 1: إنشاء مجلد قاعدة البيانات

```powershell
New-Item -ItemType Directory -Path ".wrangler\state\v3\d1\miniflare-D1DatabaseObject" -Force
```

#### الخطوة 2: تحميل أداة SQLite

1. اذهب إلى: https://www.sqlite.org/download.html
2. حمل "sqlite-tools-win-x64" (حوالي 2 MB)
3. فك الضغط في مجلد المشروع

#### الخطوة 3: تطبيق Migration

```powershell
# افتح PowerShell في مجلد المشروع
cd path\to\your\project

# قم بتشغيل SQLite
.\sqlite3.exe .wrangler\state\v3\d1\miniflare-D1DatabaseObject\8e7cce4e-9b6f-4ae1-95cf-ef2f2f8aa117.sqlite

# داخل SQLite، قم بتشغيل:
.read db/migrations/0000_bored_strong_guy.sql
.read db/views.sql
.tables
.exit
```

#### الخطوة 4: التحقق

```powershell
# تحقق من أن الجداول تم إنشاؤها
.\sqlite3.exe .wrangler\state\v3\d1\miniflare-D1DatabaseObject\8e7cce4e-9b6f-4ae1-95cf-ef2f2f8aa117.sqlite "SELECT name FROM sqlite_master WHERE type='table';"
```

يجب أن ترى قائمة بالجداول مثل:
- attendance
- audit_logs
- branches
- cash_shifts
- categories
- documents
- inventory_movements
- products
- sales
- users
- وغيرها...

### الحل 4: استخدام قاعدة البيانات السحابية

بدلاً من استخدام قاعدة البيانات المحلية، يمكنك استخدام قاعدة البيانات السحابية مباشرة:

#### تحديث صلاحيات API Token

1. اذهب إلى: https://dash.cloudflare.com/profile/api-tokens
2. اختر API Token الخاص بك
3. تأكد من أن لديه الصلاحيات التالية:
   - Account > D1 > Edit
   - Account > Workers Scripts > Edit

#### تطبيق Migrations على السحابة

```powershell
npx wrangler@latest d1 migrations apply soft_cream_erbz --remote
```

## التحقق من نجاح الإعداد

بعد تطبيق أي من الحلول أعلاه، قم بتشغيل التطبيق:

```powershell
pnpm dev
```

افتح المتصفح على: http://localhost:3000

إذا لم تظهر أخطاء في Console، فقد تم الإعداد بنجاح!

## الأخطاء الشائعة وحلولها

### خطأ: "Cannot read properties of undefined (reading 'prepare')"

هذا يعني أن قاعدة البيانات لم يتم إنشاؤها بعد. اتبع أحد الحلول أعلاه.

### خطأ: "write EOF"

هذا خطأ في wrangler. استخدم أحد الحلول البديلة (Python أو SQLite3 أو الإعداد اليدوي).

### خطأ: "The given account is not valid"

API Token لا يملك الصلاحيات الكافية. راجع قسم "تحديث صلاحيات API Token" أعلاه.

## المساعدة

إذا واجهت أي مشاكل:

1. تأكد من أن ملف `.env.local` يحتوي على:
   - CLOUDFLARE_ACCOUNT_ID
   - CLOUDFLARE_D1_DATABASE_ID
   - CLOUDFLARE_API_TOKEN

2. تأكد من أن wrangler.toml يحتوي على:
   ```toml
   [[d1_databases]]
   binding = "DB"
   database_name = "soft_cream_erbz"
   database_id = "8e7cce4e-9b6f-4ae1-95cf-ef2f2f8aa117"
   migrations_dir = "db/migrations"
   ```

3. جرب تشغيل: `pnpm db:migrate:local` أو `pnpm db:setup:local`

## الخطوات التالية

بعد إعداد قاعدة البيانات بنجاح:

1. قم بتشغيل التطبيق: `pnpm dev`
2. سجل دخول باستخدام Clerk
3. ابدأ باستخدام النظام!

---

**ملاحظة**: تم تحديث wrangler إلى الإصدار 4.59.2 لكن المشكلة لا تزال قائمة. هذا خطأ معروف في wrangler SDK.
