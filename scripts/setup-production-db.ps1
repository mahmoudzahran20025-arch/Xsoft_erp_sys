# PowerShell Script to Setup Production Cloudflare D1 Database
# This script creates and configures the production database

Write-Host "========================================" -ForegroundColor Cyan
Write-Host "Production D1 Database Setup" -ForegroundColor Cyan
Write-Host "========================================" -ForegroundColor Cyan
Write-Host ""

# Check if wrangler is installed
if (-not (Get-Command wrangler -ErrorAction SilentlyContinue)) {
    Write-Host "Error: wrangler CLI is not installed" -ForegroundColor Red
    Write-Host "Please install it with: npm install -g wrangler" -ForegroundColor Yellow
    exit 1
}

# Check if user is logged in
Write-Host "Checking Cloudflare authentication..." -ForegroundColor Yellow
$loginCheck = wrangler whoami 2>&1
if ($LASTEXITCODE -ne 0) {
    Write-Host "Error: Not logged in to Cloudflare" -ForegroundColor Red
    Write-Host "Please run: wrangler login" -ForegroundColor Yellow
    exit 1
}

Write-Host "✓ Authenticated with Cloudflare" -ForegroundColor Green
Write-Host ""

# Create production database
Write-Host "Creating production D1 database..." -ForegroundColor Yellow
$dbName = "inventory-erp-production"

$createOutput = wrangler d1 create $dbName 2>&1
if ($LASTEXITCODE -eq 0) {
    Write-Host "✓ Production database created successfully" -ForegroundColor Green
    Write-Host ""
    Write-Host "Database details:" -ForegroundColor Cyan
    Write-Host $createOutput
    Write-Host ""
    Write-Host "IMPORTANT: Copy the database_id from above and update it in:" -ForegroundColor Yellow
    Write-Host "  - wrangler.production.toml" -ForegroundColor Yellow
    Write-Host "  - .env.production" -ForegroundColor Yellow
} else {
    Write-Host "Note: Database may already exist or there was an error" -ForegroundColor Yellow
    Write-Host $createOutput
}

Write-Host ""
Write-Host "Next steps:" -ForegroundColor Cyan
Write-Host "1. Update wrangler.production.toml with the database_id" -ForegroundColor White
Write-Host "2. Run migrations: npm run db:migrate:remote" -ForegroundColor White
Write-Host "3. Apply views: npm run db:views:remote" -ForegroundColor White
Write-Host ""
Write-Host "========================================" -ForegroundColor Cyan
