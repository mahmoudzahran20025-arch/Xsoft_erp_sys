# Script لـ Push الكود إلى GitHub
# الاستخدام: .\scripts\push-to-github.ps1 -Username "your-github-username"

param(
    [Parameter(Mandatory=$true)]
    [string]$Username,
    
    [Parameter(Mandatory=$false)]
    [string]$RepoName = "soft-cream-erp"
)

Write-Host "🚀 Push إلى GitHub..." -ForegroundColor Cyan
Write-Host ""

# التحقق من وجود git
if (-not (Get-Command git -ErrorAction SilentlyContinue)) {
    Write-Host "❌ Git غير مثبت!" -ForegroundColor Red
    Write-Host "حمّل Git من: https://git-scm.com/download/win" -ForegroundColor Yellow
    exit 1
}

# التحقق من وجود remote
$remoteExists = git remote | Select-String "origin"

if ($remoteExists) {
    Write-Host "⚠️  Remote 'origin' موجود بالفعل" -ForegroundColor Yellow
    Write-Host "هل تريد حذفه وإضافة واحد جديد؟ (y/n)" -ForegroundColor Yellow
    $response = Read-Host
    
    if ($response -eq "y" -or $response -eq "Y") {
        git remote remove origin
        Write-Host "✅ تم حذف Remote القديم" -ForegroundColor Green
    } else {
        Write-Host "❌ تم الإلغاء" -ForegroundColor Red
        exit 0
    }
}

# إضافة remote
$repoUrl = "https://github.com/$Username/$RepoName.git"
Write-Host "📝 إضافة Remote: $repoUrl" -ForegroundColor Cyan

git remote add origin $repoUrl

if ($LASTEXITCODE -ne 0) {
    Write-Host "❌ فشل إضافة Remote!" -ForegroundColor Red
    exit 1
}

Write-Host "✅ تم إضافة Remote بنجاح" -ForegroundColor Green
Write-Host ""

# Push
Write-Host "📤 Push الكود..." -ForegroundColor Cyan
git push -u origin main

if ($LASTEXITCODE -ne 0) {
    Write-Host ""
    Write-Host "❌ فشل Push!" -ForegroundColor Red
    Write-Host ""
    Write-Host "الأسباب المحتملة:" -ForegroundColor Yellow
    Write-Host "1. Repository غير موجود على GitHub" -ForegroundColor Yellow
    Write-Host "2. اسم المستخدم خطأ" -ForegroundColor Yellow
    Write-Host "3. تحتاج تسجيل دخول GitHub" -ForegroundColor Yellow
    Write-Host ""
    Write-Host "الحل:" -ForegroundColor Cyan
    Write-Host "1. تأكد من إنشاء Repository على: https://github.com/new" -ForegroundColor Cyan
    Write-Host "2. تأكد من اسم المستخدم صحيح" -ForegroundColor Cyan
    Write-Host "3. سجل دخول GitHub في Git:" -ForegroundColor Cyan
    Write-Host "   git config --global user.name 'Your Name'" -ForegroundColor White
    Write-Host "   git config --global user.email 'your@email.com'" -ForegroundColor White
    exit 1
}

Write-Host ""
Write-Host "✅ تم Push بنجاح!" -ForegroundColor Green
Write-Host ""
Write-Host "🎉 الكود الآن على GitHub!" -ForegroundColor Cyan
Write-Host "الرابط: https://github.com/$Username/$RepoName" -ForegroundColor Cyan
Write-Host ""
Write-Host "الخطوة التالية:" -ForegroundColor Yellow
Write-Host "1. اذهب إلى: https://dash.cloudflare.com" -ForegroundColor White
Write-Host "2. Workers & Pages → Create → Pages → Connect to Git" -ForegroundColor White
Write-Host "3. اختر Repository: $RepoName" -ForegroundColor White
Write-Host ""
