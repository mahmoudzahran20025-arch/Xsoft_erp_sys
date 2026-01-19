# سكريبت إعادة تسمية المشروع
# Project Rename Script

$ErrorActionPreference = "Stop"

Write-Host "📝 إعادة تسمية المشروع / Project Rename" -ForegroundColor Cyan
Write-Host "========================================" -ForegroundColor Cyan
Write-Host ""

# الحصول على المسار الحالي
$currentPath = Get-Location
$currentName = Split-Path $currentPath -Leaf
$parentPath = Split-Path $currentPath -Parent

Write-Host "📂 المجلد الحالي / Current folder:" -ForegroundColor Yellow
Write-Host "   $currentName" -ForegroundColor White
Write-Host ""
Write-Host "📂 المسار الكامل / Full path:" -ForegroundColor Yellow
Write-Host "   $currentPath" -ForegroundColor White
Write-Host ""

# الاسم الجديد المقترح
$newName = "soft_erp_sys"

Write-Host "✨ الاسم الجديد المقترح / Suggested new name:" -ForegroundColor Yellow
Write-Host "   $newName" -ForegroundColor Green
Write-Host ""

# التحقق من أن الاسم الحالي يحتاج تغيير
if ($currentName -eq $newName) {
    Write-Host "✅ الاسم صحيح بالفعل! / Name is already correct!" -ForegroundColor Green
    Write-Host "لا حاجة لإعادة التسمية / No need to rename" -ForegroundColor White
    exit 0
}

# تحذير
Write-Host "⚠️  تحذير / Warning:" -ForegroundColor Yellow
Write-Host "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━" -ForegroundColor Yellow
Write-Host "• سيتم إعادة تسمية المجلد" -ForegroundColor White
Write-Host "  The folder will be renamed" -ForegroundColor White
Write-Host ""
Write-Host "• يجب إغلاق VS Code أولاً" -ForegroundColor White
Write-Host "  You must close VS Code first" -ForegroundColor White
Write-Host ""
Write-Host "• جميع الملفات ستبقى كما هي" -ForegroundColor White
Write-Host "  All files will remain unchanged" -ForegroundColor White
Write-Host "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━" -ForegroundColor Yellow
Write-Host ""

# طلب التأكيد
$confirm = Read-Host "هل تريد المتابعة؟ (y/n) / Continue? (y/n)"
if ($confirm -ne "y") {
    Write-Host "تم الإلغاء / Cancelled" -ForegroundColor Yellow
    exit 0
}

Write-Host ""
Write-Host "⏳ جاري إعادة التسمية..." -ForegroundColor Yellow
Write-Host "Renaming..." -ForegroundColor Yellow
Write-Host ""

try {
    # الانتقال إلى المجلد الأب
    Set-Location $parentPath
    
    # إعادة التسمية
    Rename-Item -Path $currentName -NewName $newName -Force
    
    $newPath = Join-Path $parentPath $newName
    
    Write-Host "✅ تم إعادة التسمية بنجاح!" -ForegroundColor Green
    Write-Host "Successfully renamed!" -ForegroundColor Green
    Write-Host ""
    Write-Host "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━" -ForegroundColor Cyan
    Write-Host "📋 المعلومات الجديدة / New Information:" -ForegroundColor Yellow
    Write-Host "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━" -ForegroundColor Cyan
    Write-Host ""
    Write-Host "الاسم القديم / Old name: $currentName" -ForegroundColor Gray
    Write-Host "الاسم الجديد / New name: $newName" -ForegroundColor Green
    Write-Host ""
    Write-Host "المسار الجديد / New path:" -ForegroundColor White
    Write-Host "$newPath" -ForegroundColor Green
    Write-Host ""
    Write-Host "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━" -ForegroundColor Cyan
    Write-Host "📝 الخطوات التالية / Next Steps:" -ForegroundColor Yellow
    Write-Host "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━" -ForegroundColor Cyan
    Write-Host ""
    Write-Host "1. افتح VS Code في المجلد الجديد:" -ForegroundColor White
    Write-Host "   Open VS Code in the new folder:" -ForegroundColor White
    Write-Host "   code $newPath" -ForegroundColor Cyan
    Write-Host ""
    Write-Host "2. أو افتح يدوياً:" -ForegroundColor White
    Write-Host "   Or open manually:" -ForegroundColor White
    Write-Host "   File > Open Folder > $newPath" -ForegroundColor Cyan
    Write-Host ""
    Write-Host "3. تحقق من أن كل شيء يعمل:" -ForegroundColor White
    Write-Host "   Verify everything works:" -ForegroundColor White
    Write-Host "   pnpm dev" -ForegroundColor Cyan
    Write-Host ""
    
    # محاولة فتح VS Code تلقائياً
    Write-Host "💡 هل تريد فتح VS Code في المجلد الجديد الآن؟" -ForegroundColor Yellow
    Write-Host "   Do you want to open VS Code in the new folder now?" -ForegroundColor Yellow
    $openVscode = Read-Host "(y/n)"
    
    if ($openVscode -eq "y") {
        Write-Host ""
        Write-Host "⏳ جاري فتح VS Code..." -ForegroundColor Yellow
        Write-Host "Opening VS Code..." -ForegroundColor Yellow
        code $newPath
        Write-Host "✅ تم!" -ForegroundColor Green
    }
    
} catch {
    Write-Host "❌ فشلت إعادة التسمية / Rename failed" -ForegroundColor Red
    Write-Host $_.Exception.Message -ForegroundColor Red
    Write-Host ""
    Write-Host "💡 الحلول الممكنة / Possible solutions:" -ForegroundColor Yellow
    Write-Host ""
    Write-Host "1. تأكد من إغلاق VS Code تماماً" -ForegroundColor White
    Write-Host "   Make sure VS Code is completely closed" -ForegroundColor White
    Write-Host ""
    Write-Host "2. أغلق أي Terminal مفتوح" -ForegroundColor White
    Write-Host "   Close any open Terminal" -ForegroundColor White
    Write-Host ""
    Write-Host "3. حاول إعادة التسمية يدوياً من File Explorer" -ForegroundColor White
    Write-Host "   Try renaming manually from File Explorer" -ForegroundColor White
    Write-Host ""
    Write-Host "4. راجع ملف RENAME_PROJECT.md للتفاصيل" -ForegroundColor White
    Write-Host "   Check RENAME_PROJECT.md for details" -ForegroundColor White
    Write-Host ""
    
    # العودة إلى المجلد الأصلي
    Set-Location $currentPath
    exit 1
}

Write-Host ""
Write-Host "🎉 انتهى! / Done!" -ForegroundColor Green
Write-Host ""
