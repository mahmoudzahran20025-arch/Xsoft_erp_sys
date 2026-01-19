# ============================================================================
# Simple Database Setup Script (Works with API Token or OAuth)
# ============================================================================

Write-Host "========================================" -ForegroundColor Cyan
Write-Host "  Database Setup - Simple Version" -ForegroundColor Cyan
Write-Host "========================================" -ForegroundColor Cyan
Write-Host ""

$databaseName = "soft_cream_erbz"

Write-Host "Setting up LOCAL database: $databaseName" -ForegroundColor Yellow
Write-Host ""

# Step 1: Apply Migrations
Write-Host "Step 1: Applying migrations..." -ForegroundColor Yellow
Write-Host "Command: wrangler d1 migrations apply $databaseName --local" -ForegroundColor Gray
Write-Host ""

wrangler d1 migrations apply $databaseName --local

if ($LASTEXITCODE -eq 0) {
    Write-Host "✅ Migrations applied successfully!" -ForegroundColor Green
} else {
    Write-Host "⚠️  Check output above for details" -ForegroundColor Yellow
}

Write-Host ""
Write-Host "Press any key to continue to views creation..."
$null = $Host.UI.RawUI.ReadKey("NoEcho,IncludeKeyDown")
Write-Host ""

# Step 2: Create Views
Write-Host "Step 2: Creating views..." -ForegroundColor Yellow
Write-Host "Command: wrangler d1 execute $databaseName --local --file=db/views.sql" -ForegroundColor Gray
Write-Host ""

if (Test-Path "db/views.sql") {
    wrangler d1 execute $databaseName --local --file=db/views.sql
    
    if ($LASTEXITCODE -eq 0) {
        Write-Host "✅ Views created successfully!" -ForegroundColor Green
    } else {
        Write-Host "⚠️  Check output above for details" -ForegroundColor Yellow
    }
} else {
    Write-Host "❌ File db/views.sql not found!" -ForegroundColor Red
}

Write-Host ""
Write-Host "Press any key to verify tables..."
$null = $Host.UI.RawUI.ReadKey("NoEcho,IncludeKeyDown")
Write-Host ""

# Step 3: Verify Tables
Write-Host "Step 3: Verifying tables..." -ForegroundColor Yellow
Write-Host "Command: wrangler d1 execute $databaseName --local --command='SELECT name FROM sqlite_master WHERE type=\"table\" ORDER BY name'" -ForegroundColor Gray
Write-Host ""

wrangler d1 execute $databaseName --local --command="SELECT name FROM sqlite_master WHERE type='table' ORDER BY name"

Write-Host ""
Write-Host "========================================" -ForegroundColor Green
Write-Host "  Setup Complete!" -ForegroundColor Green
Write-Host "========================================" -ForegroundColor Green
Write-Host ""
Write-Host "Next steps:" -ForegroundColor Cyan
Write-Host "  1. Run: pnpm dev" -ForegroundColor White
Write-Host "  2. Visit: http://localhost:3000" -ForegroundColor White
Write-Host ""
Write-Host "Press any key to exit..."
$null = $Host.UI.RawUI.ReadKey("NoEcho,IncludeKeyDown")
