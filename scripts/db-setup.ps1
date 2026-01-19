# Database Setup Script for Inventory ERP System (PowerShell)
# This script helps set up the database for local development

$ErrorActionPreference = "Stop"

Write-Host "🚀 Inventory ERP System - Database Setup" -ForegroundColor Cyan
Write-Host "========================================" -ForegroundColor Cyan
Write-Host ""

# Check if wrangler is installed
try {
    $null = Get-Command wrangler -ErrorAction Stop
} catch {
    Write-Host "❌ Error: wrangler CLI is not installed" -ForegroundColor Red
    Write-Host "Install it with: npm install -g wrangler" -ForegroundColor Yellow
    exit 1
}

# Database name
$DB_NAME = "inventory-erp-db"

Write-Host "📋 Step 1: Applying migrations to local database..." -ForegroundColor Yellow
wrangler d1 migrations apply $DB_NAME --local

Write-Host ""
Write-Host "📋 Step 2: Creating database views..." -ForegroundColor Yellow
wrangler d1 execute $DB_NAME --local --file=db/views.sql

Write-Host ""
Write-Host "✅ Database setup complete!" -ForegroundColor Green
Write-Host ""
Write-Host "Next steps:" -ForegroundColor Cyan
Write-Host "1. Run 'pnpm db:studio' to open Drizzle Studio"
Write-Host "2. Integrate the seed script in your application to add test data"
Write-Host "3. Start your development server with 'pnpm dev'"
Write-Host ""
