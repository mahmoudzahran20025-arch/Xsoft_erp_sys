# PowerShell script to start Next.js with D1 database (no more better-sqlite3)
# This script ensures the app runs with D1 binding in development

Write-Host "========================================" -ForegroundColor Cyan
Write-Host "Starting Next.js with D1 Database" -ForegroundColor Cyan
Write-Host "========================================" -ForegroundColor Cyan
Write-Host ""

# Check if wrangler is installed
try {
    $wranglerVersion = wrangler --version 2>$null
    Write-Host "✓ Wrangler found: $wranglerVersion" -ForegroundColor Green
} catch {
    Write-Host "✗ Wrangler not found. Installing..." -ForegroundColor Red
    npm install -g wrangler
}

# Check if D1 database exists
Write-Host "Checking D1 database..." -ForegroundColor Yellow
try {
    $d1Info = wrangler d1 info --database-name soft_cream_erbz 2>$null
    if ($LASTEXITCODE -eq 0) {
        Write-Host "✓ D1 database found" -ForegroundColor Green
    } else {
        Write-Host "✗ D1 database not found. Please run:" -ForegroundColor Red
        Write-Host "  wrangler d1 create soft_cream_erbz" -ForegroundColor White
        exit 1
    }
} catch {
    Write-Host "✗ Error checking D1 database" -ForegroundColor Red
    exit 1
}

# Apply migrations if needed
Write-Host "Checking migrations..." -ForegroundColor Yellow
$migrationStatus = wrangler d1 migrations apply soft_cream_erbz --local 2>&1
if ($migrationStatus -match "No migrations to apply") {
    Write-Host "✓ Migrations up to date" -ForegroundColor Green
} else {
    Write-Host "✓ Migrations applied" -ForegroundColor Green
}

# Apply seed data
Write-Host "Checking seed data..." -ForegroundColor Yellow
$seedCheck = wrangler d1 execute soft_cream_erbz --local --command="SELECT COUNT(*) as count FROM branches" 2>&1
if ($seedCheck -match '"count":\s*[1-9]') {
    Write-Host "✓ Seed data exists" -ForegroundColor Green
} else {
    Write-Host "⚠ No seed data found. Applying..." -ForegroundColor Yellow
    wrangler d1 execute soft_cream_erbz --local --file=db/seed.sql
    Write-Host "✓ Seed data applied" -ForegroundColor Green
}

Write-Host ""
Write-Host "Starting Next.js with D1..." -ForegroundColor Yellow
Write-Host "Frontend: http://localhost:3000" -ForegroundColor White
Write-Host "Press Ctrl+C to stop" -ForegroundColor Yellow
Write-Host ""

# Start Next.js with wrangler (this provides D1 binding)
wrangler pages dev .next --compatibility-date 2024-01-01 --d1 DB:soft_cream_erbz
