# Deploy to Cloudflare Pages Script

Write-Host "🚀 Deploying to Cloudflare Pages..." -ForegroundColor Cyan
Write-Host ""

# Step 1: Build
Write-Host "📦 Building project..." -ForegroundColor Yellow
pnpm build

if ($LASTEXITCODE -ne 0) {
    Write-Host "❌ Build failed!" -ForegroundColor Red
    exit 1
}

Write-Host "✅ Build successful!" -ForegroundColor Green
Write-Host ""

# Step 2: Check if wrangler is logged in
Write-Host "🔐 Checking Wrangler authentication..." -ForegroundColor Yellow
$whoami = pnpm wrangler whoami 2>&1

if ($whoami -match "not authenticated") {
    Write-Host "⚠️  Not logged in to Wrangler" -ForegroundColor Yellow
    Write-Host "Running: pnpm wrangler login" -ForegroundColor Cyan
    pnpm wrangler login
}

Write-Host "✅ Authenticated!" -ForegroundColor Green
Write-Host ""

# Step 3: Deploy
Write-Host "🚀 Deploying to Cloudflare Pages..." -ForegroundColor Yellow
Write-Host ""

# Check if project exists
$projectName = "soft-cream-erp"

Write-Host "Deploying project: $projectName" -ForegroundColor Cyan
pnpm wrangler pages deploy .next --project-name=$projectName

if ($LASTEXITCODE -ne 0) {
    Write-Host ""
    Write-Host "❌ Deployment failed!" -ForegroundColor Red
    Write-Host ""
    Write-Host "💡 Tips:" -ForegroundColor Yellow
    Write-Host "1. Make sure you're logged in: pnpm wrangler login" -ForegroundColor White
    Write-Host "2. Check project name in Cloudflare Dashboard" -ForegroundColor White
    Write-Host "3. Make sure D1 binding is configured" -ForegroundColor White
    exit 1
}

Write-Host ""
Write-Host "✅ Deployment successful!" -ForegroundColor Green
Write-Host ""
Write-Host "🎉 Your app is now live!" -ForegroundColor Cyan
Write-Host ""
Write-Host "📝 Next steps:" -ForegroundColor Yellow
Write-Host "1. Go to Cloudflare Dashboard: https://dash.cloudflare.com" -ForegroundColor White
Write-Host "2. Navigate to Workers & Pages → $projectName" -ForegroundColor White
Write-Host "3. Add D1 binding in Settings → Functions:" -ForegroundColor White
Write-Host "   - Variable name: DB" -ForegroundColor White
Write-Host "   - D1 database: soft_cream_erb" -ForegroundColor White
Write-Host "4. Re-deploy or wait for next deployment" -ForegroundColor White
Write-Host ""
