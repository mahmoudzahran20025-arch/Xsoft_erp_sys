# سكريبت تسجيل الدخول إلى Cloudflare وإنشاء قاعدة البيانات
# Cloudflare Login and Database Creation Script

$ErrorActionPreference = "Stop"

Write-Host "🚀 مرحباً بك في إعداد Cloudflare D1" -ForegroundColor Cyan
Write-Host "Welcome to Cloudflare D1 Setup" -ForegroundColor Cyan
Write-Host "================================" -ForegroundColor Cyan
Write-Host ""

# التحقق من تثبيت wrangler
Write-Host "🔍 التحقق من تثبيت Wrangler..." -ForegroundColor Yellow
Write-Host "Checking Wrangler installation..." -ForegroundColor Yellow

try {
    $wranglerVersion = wrangler --version
    Write-Host "✅ Wrangler مثبت: $wranglerVersion" -ForegroundColor Green
    Write-Host ""
} catch {
    Write-Host "❌ خطأ: Wrangler غير مثبت" -ForegroundColor Red
    Write-Host "Error: Wrangler is not installed" -ForegroundColor Red
    Write-Host ""
    Write-Host "لتثبيت Wrangler، قم بتشغيل:" -ForegroundColor Yellow
    Write-Host "To install Wrangler, run:" -ForegroundColor Yellow
    Write-Host "npm install -g wrangler" -ForegroundColor Cyan
    exit 1
}

# الخطوة 1: تسجيل الدخول
Write-Host "📝 الخطوة 1: تسجيل الدخول إلى Cloudflare" -ForegroundColor Yellow
Write-Host "Step 1: Login to Cloudflare" -ForegroundColor Yellow
Write-Host ""
Write-Host "سيتم فتح المتصفح لتسجيل الدخول..." -ForegroundColor White
Write-Host "Browser will open for login..." -ForegroundColor White
Write-Host ""

$continue = Read-Host "هل تريد المتابعة؟ (y/n) / Continue? (y/n)"
if ($continue -ne "y") {
    Write-Host "تم الإلغاء / Cancelled" -ForegroundColor Yellow
    exit 0
}

try {
    wrangler login
    Write-Host ""
    Write-Host "✅ تم تسجيل الدخول بنجاح!" -ForegroundColor Green
    Write-Host "Successfully logged in!" -ForegroundColor Green
    Write-Host ""
} catch {
    Write-Host "❌ فشل تسجيل الدخول / Login failed" -ForegroundColor Red
    Write-Host $_.Exception.Message -ForegroundColor Red
    exit 1
}

# عرض معلومات الحساب
Write-Host "📊 معلومات حسابك / Your Account Info:" -ForegroundColor Cyan
wrangler whoami
Write-Host ""

# الخطوة 2: إنشاء قاعدة البيانات
Write-Host "📝 الخطوة 2: إنشاء قاعدة البيانات" -ForegroundColor Yellow
Write-Host "Step 2: Create Database" -ForegroundColor Yellow
Write-Host ""

$dbName = "inventory-erp-db"
Write-Host "اسم قاعدة البيانات / Database name: $dbName" -ForegroundColor White
Write-Host ""

$createDb = Read-Host "هل تريد إنشاء قاعدة البيانات؟ (y/n) / Create database? (y/n)"
if ($createDb -ne "y") {
    Write-Host "تم تخطي إنشاء قاعدة البيانات / Skipped database creation" -ForegroundColor Yellow
    Write-Host ""
    Write-Host "يمكنك إنشاؤها لاحقاً بتشغيل:" -ForegroundColor White
    Write-Host "You can create it later by running:" -ForegroundColor White
    Write-Host "wrangler d1 create $dbName" -ForegroundColor Cyan
    exit 0
}

Write-Host ""
Write-Host "⏳ جاري إنشاء قاعدة البيانات..." -ForegroundColor Yellow
Write-Host "Creating database..." -ForegroundColor Yellow
Write-Host ""

try {
    $output = wrangler d1 create $dbName 2>&1 | Out-String
    
    if ($output -match "database_id\s*=\s*`"([^`"]+)`"") {
        $databaseId = $matches[1]
        
        Write-Host "✅ تم إنشاء قاعدة البيانات بنجاح!" -ForegroundColor Green
        Write-Host "Database created successfully!" -ForegroundColor Green
        Write-Host ""
        Write-Host "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━" -ForegroundColor Cyan
        Write-Host "📋 معلومات مهمة / Important Information:" -ForegroundColor Yellow
        Write-Host "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━" -ForegroundColor Cyan
        Write-Host ""
        Write-Host "Database ID: $databaseId" -ForegroundColor Green
        Write-Host ""
        Write-Host "⚠️  احفظ هذا الـ ID - ستحتاجه في الخطوات القادمة!" -ForegroundColor Yellow
        Write-Host "Save this ID - you'll need it in the next steps!" -ForegroundColor Yellow
        Write-Host ""
        
        # تحديث wrangler.toml
        Write-Host "📝 تحديث ملف wrangler.toml..." -ForegroundColor Yellow
        Write-Host "Updating wrangler.toml..." -ForegroundColor Yellow
        
        $wranglerPath = "wrangler.toml"
        if (Test-Path $wranglerPath) {
            $content = Get-Content $wranglerPath -Raw
            $content = $content -replace 'database_id = "your-database-id-here"', "database_id = `"$databaseId`""
            Set-Content $wranglerPath $content
            Write-Host "✅ تم تحديث wrangler.toml" -ForegroundColor Green
        }
        
        Write-Host ""
        Write-Host "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━" -ForegroundColor Cyan
        Write-Host "📝 الخطوات التالية / Next Steps:" -ForegroundColor Yellow
        Write-Host "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━" -ForegroundColor Cyan
        Write-Host ""
        Write-Host "1. احصل على Account ID من:" -ForegroundColor White
        Write-Host "   Get your Account ID from:" -ForegroundColor White
        Write-Host "   https://dash.cloudflare.com/" -ForegroundColor Cyan
        Write-Host ""
        Write-Host "2. أنشئ API Token من:" -ForegroundColor White
        Write-Host "   Create API Token from:" -ForegroundColor White
        Write-Host "   https://dash.cloudflare.com/profile/api-tokens" -ForegroundColor Cyan
        Write-Host ""
        Write-Host "3. حدّث ملف .env.local بالقيم التالية:" -ForegroundColor White
        Write-Host "   Update .env.local with these values:" -ForegroundColor White
        Write-Host ""
        Write-Host "   CLOUDFLARE_ACCOUNT_ID=your_account_id" -ForegroundColor Gray
        Write-Host "   CLOUDFLARE_D1_DATABASE_ID=$databaseId" -ForegroundColor Gray
        Write-Host "   CLOUDFLARE_API_TOKEN=your_api_token" -ForegroundColor Gray
        Write-Host ""
        Write-Host "4. طبّق الـ migrations:" -ForegroundColor White
        Write-Host "   Apply migrations:" -ForegroundColor White
        Write-Host "   pnpm db:setup:local" -ForegroundColor Cyan
        Write-Host ""
        Write-Host "📖 للمزيد من التفاصيل، راجع:" -ForegroundColor White
        Write-Host "   For more details, see:" -ForegroundColor White
        Write-Host "   CLOUDFLARE_SETUP_AR.md" -ForegroundColor Cyan
        Write-Host ""
        
    } else {
        Write-Host $output
        Write-Host ""
        Write-Host "⚠️  تم إنشاء قاعدة البيانات لكن لم نتمكن من استخراج الـ ID تلقائياً" -ForegroundColor Yellow
        Write-Host "Database created but couldn't extract ID automatically" -ForegroundColor Yellow
        Write-Host ""
        Write-Host "يمكنك الحصول على الـ ID بتشغيل:" -ForegroundColor White
        Write-Host "You can get the ID by running:" -ForegroundColor White
        Write-Host "wrangler d1 list" -ForegroundColor Cyan
    }
    
} catch {
    Write-Host "❌ فشل إنشاء قاعدة البيانات / Failed to create database" -ForegroundColor Red
    Write-Host $_.Exception.Message -ForegroundColor Red
    Write-Host ""
    Write-Host "💡 ربما قاعدة البيانات موجودة بالفعل؟" -ForegroundColor Yellow
    Write-Host "Maybe the database already exists?" -ForegroundColor Yellow
    Write-Host ""
    Write-Host "للتحقق، قم بتشغيل:" -ForegroundColor White
    Write-Host "To check, run:" -ForegroundColor White
    Write-Host "wrangler d1 list" -ForegroundColor Cyan
    exit 1
}

Write-Host ""
Write-Host "🎉 انتهى الإعداد! / Setup Complete!" -ForegroundColor Green
Write-Host ""
