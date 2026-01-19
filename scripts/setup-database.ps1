# ============================================================================
# Database Setup Script for Inventory ERP System
# ============================================================================
# This script sets up the Cloudflare D1 database with migrations and views
# Run this script from the project root directory
# ============================================================================

Write-Host "========================================" -ForegroundColor Cyan
Write-Host "  Inventory ERP - Database Setup" -ForegroundColor Cyan
Write-Host "========================================" -ForegroundColor Cyan
Write-Host ""

# Check if wrangler is installed
Write-Host "Checking for Wrangler CLI..." -ForegroundColor Yellow
$wranglerVersion = wrangler --version 2>$null
if ($LASTEXITCODE -ne 0) {
    Write-Host "❌ Wrangler CLI not found!" -ForegroundColor Red
    Write-Host "Please install it with: npm install -g wrangler" -ForegroundColor Yellow
    exit 1
}
Write-Host "✅ Wrangler CLI found: $wranglerVersion" -ForegroundColor Green
Write-Host ""

# Get database info from wrangler.toml
$databaseName = "soft_cream_erbz"
$databaseId = "8e7cce4e-9b6f-4ae1-95cf-ef2f2f8aa117"

Write-Host "Database Configuration:" -ForegroundColor Cyan
Write-Host "  Name: $databaseName" -ForegroundColor White
Write-Host "  ID: $databaseId" -ForegroundColor White
Write-Host ""

# Ask user which environment to setup
Write-Host "Which environment do you want to setup?" -ForegroundColor Yellow
Write-Host "  1. Local (Development)" -ForegroundColor White
Write-Host "  2. Remote (Production)" -ForegroundColor White
Write-Host "  3. Both" -ForegroundColor White
Write-Host ""
$choice = Read-Host "Enter your choice (1-3)"

$setupLocal = $false
$setupRemote = $false

switch ($choice) {
    "1" { $setupLocal = $true }
    "2" { $setupRemote = $true }
    "3" { 
        $setupLocal = $true
        $setupRemote = $true
    }
    default {
        Write-Host "❌ Invalid choice. Exiting." -ForegroundColor Red
        exit 1
    }
}

Write-Host ""

# Function to setup database
function Setup-Database {
    param (
        [string]$Environment,
        [string]$Flag
    )
    
    Write-Host "========================================" -ForegroundColor Cyan
    Write-Host "  Setting up $Environment Database" -ForegroundColor Cyan
    Write-Host "========================================" -ForegroundColor Cyan
    Write-Host ""
    
    # Step 1: Check if database exists
    Write-Host "Step 1: Checking database..." -ForegroundColor Yellow
    $dbList = wrangler d1 list 2>&1
    if ($dbList -match $databaseName) {
        Write-Host "✅ Database '$databaseName' exists" -ForegroundColor Green
    } else {
        Write-Host "⚠️  Database '$databaseName' not found in list" -ForegroundColor Yellow
        Write-Host "   This might be normal if you haven't listed databases before" -ForegroundColor Gray
    }
    Write-Host ""
    
    # Step 2: Apply migrations
    Write-Host "Step 2: Applying migrations..." -ForegroundColor Yellow
    Write-Host "Running: wrangler d1 migrations apply $databaseName $Flag" -ForegroundColor Gray
    
    $migrateOutput = wrangler d1 migrations apply $databaseName $Flag 2>&1
    
    if ($LASTEXITCODE -eq 0) {
        Write-Host "✅ Migrations applied successfully" -ForegroundColor Green
        Write-Host $migrateOutput -ForegroundColor Gray
    } else {
        Write-Host "❌ Failed to apply migrations" -ForegroundColor Red
        Write-Host $migrateOutput -ForegroundColor Red
        
        # Check if it's because migrations are already applied
        if ($migrateOutput -match "already applied" -or $migrateOutput -match "No migrations to apply") {
            Write-Host "ℹ️  Migrations already applied or up to date" -ForegroundColor Cyan
        } else {
            Write-Host ""
            Write-Host "Troubleshooting tips:" -ForegroundColor Yellow
            Write-Host "  1. Make sure you're logged in: wrangler login" -ForegroundColor White
            Write-Host "  2. Check your wrangler.toml configuration" -ForegroundColor White
            Write-Host "  3. Verify database ID is correct" -ForegroundColor White
            return $false
        }
    }
    Write-Host ""
    
    # Step 3: Create views
    Write-Host "Step 3: Creating database views..." -ForegroundColor Yellow
    Write-Host "Running: wrangler d1 execute $databaseName $Flag --file=db/views.sql" -ForegroundColor Gray
    
    if (Test-Path "db/views.sql") {
        $viewOutput = wrangler d1 execute $databaseName $Flag --file=db/views.sql 2>&1
        
        if ($LASTEXITCODE -eq 0) {
            Write-Host "✅ Views created successfully" -ForegroundColor Green
            Write-Host $viewOutput -ForegroundColor Gray
        } else {
            Write-Host "⚠️  Warning: Failed to create views" -ForegroundColor Yellow
            Write-Host $viewOutput -ForegroundColor Yellow
            Write-Host "   Views might already exist or there might be a syntax issue" -ForegroundColor Gray
        }
    } else {
        Write-Host "⚠️  Warning: db/views.sql not found" -ForegroundColor Yellow
    }
    Write-Host ""
    
    # Step 4: Verify tables
    Write-Host "Step 4: Verifying database tables..." -ForegroundColor Yellow
    $tablesQuery = "SELECT name FROM sqlite_master WHERE type='table' ORDER BY name;"
    $tablesOutput = wrangler d1 execute $databaseName $Flag --command="$tablesQuery" 2>&1
    
    if ($LASTEXITCODE -eq 0) {
        Write-Host "✅ Database tables:" -ForegroundColor Green
        Write-Host $tablesOutput -ForegroundColor Gray
    } else {
        Write-Host "⚠️  Could not verify tables" -ForegroundColor Yellow
        Write-Host $tablesOutput -ForegroundColor Yellow
    }
    Write-Host ""
    
    return $true
}

# Setup Local Database
if ($setupLocal) {
    $localSuccess = Setup-Database -Environment "Local" -Flag "--local"
    
    if ($localSuccess) {
        Write-Host "========================================" -ForegroundColor Green
        Write-Host "  ✅ Local Database Setup Complete!" -ForegroundColor Green
        Write-Host "========================================" -ForegroundColor Green
        Write-Host ""
        Write-Host "Next steps for local development:" -ForegroundColor Cyan
        Write-Host "  1. Run: pnpm dev" -ForegroundColor White
        Write-Host "  2. Visit: http://localhost:3000" -ForegroundColor White
        Write-Host ""
    }
}

# Setup Remote Database
if ($setupRemote) {
    Write-Host ""
    Write-Host "⚠️  WARNING: You are about to setup the PRODUCTION database!" -ForegroundColor Yellow
    Write-Host "This will apply migrations to your live database." -ForegroundColor Yellow
    Write-Host ""
    $confirm = Read-Host "Are you sure you want to continue? (yes/no)"
    
    if ($confirm -eq "yes") {
        $remoteSuccess = Setup-Database -Environment "Remote" -Flag "--remote"
        
        if ($remoteSuccess) {
            Write-Host "========================================" -ForegroundColor Green
            Write-Host "  ✅ Remote Database Setup Complete!" -ForegroundColor Green
            Write-Host "========================================" -ForegroundColor Green
            Write-Host ""
        }
    } else {
        Write-Host "❌ Remote setup cancelled" -ForegroundColor Yellow
    }
}

Write-Host ""
Write-Host "========================================" -ForegroundColor Cyan
Write-Host "  Database Setup Script Complete" -ForegroundColor Cyan
Write-Host "========================================" -ForegroundColor Cyan
Write-Host ""
Write-Host "Useful commands:" -ForegroundColor Cyan
Write-Host "  • View tables: wrangler d1 execute $databaseName --local --command='SELECT name FROM sqlite_master WHERE type=\"table\"'" -ForegroundColor White
Write-Host "  • Query data: wrangler d1 execute $databaseName --local --command='SELECT * FROM branches'" -ForegroundColor White
Write-Host "  • Open Studio: pnpm db:studio" -ForegroundColor White
Write-Host ""
