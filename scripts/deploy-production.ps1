# PowerShell Script for Production Deployment
# This script handles the complete deployment process to Cloudflare Pages

param(
    [switch]$SkipBuild,
    [switch]$SkipTests,
    [switch]$DryRun
)

Write-Host "========================================" -ForegroundColor Cyan
Write-Host "Production Deployment Script" -ForegroundColor Cyan
Write-Host "========================================" -ForegroundColor Cyan
Write-Host ""

# Function to check command exists
function Test-Command {
    param($Command)
    $null -ne (Get-Command $Command -ErrorAction SilentlyContinue)
}

# Pre-deployment checks
Write-Host "Running pre-deployment checks..." -ForegroundColor Yellow
Write-Host ""

# Check Node.js
if (-not (Test-Command node)) {
    Write-Host "✗ Node.js is not installed" -ForegroundColor Red
    exit 1
}
Write-Host "✓ Node.js installed: $(node --version)" -ForegroundColor Green

# Check pnpm
if (-not (Test-Command pnpm)) {
    Write-Host "✗ pnpm is not installed" -ForegroundColor Red
    exit 1
}
Write-Host "✓ pnpm installed: $(pnpm --version)" -ForegroundColor Green

# Check wrangler
if (-not (Test-Command wrangler)) {
    Write-Host "✗ wrangler is not installed" -ForegroundColor Red
    exit 1
}
Write-Host "✓ wrangler installed" -ForegroundColor Green

# Check authentication
Write-Host ""
Write-Host "Checking Cloudflare authentication..." -ForegroundColor Yellow
$loginCheck = wrangler whoami 2>&1
if ($LASTEXITCODE -ne 0) {
    Write-Host "✗ Not authenticated with Cloudflare" -ForegroundColor Red
    Write-Host "Please run: wrangler login" -ForegroundColor Yellow
    exit 1
}
Write-Host "✓ Authenticated with Cloudflare" -ForegroundColor Green

# Check environment file
Write-Host ""
Write-Host "Checking environment configuration..." -ForegroundColor Yellow
if (-not (Test-Path ".env.production")) {
    Write-Host "✗ .env.production file not found" -ForegroundColor Red
    Write-Host "Please create .env.production from .env.production.example" -ForegroundColor Yellow
    exit 1
}
Write-Host "✓ Production environment file exists" -ForegroundColor Green

# Run tests
if (-not $SkipTests) {
    Write-Host ""
    Write-Host "Running tests..." -ForegroundColor Yellow
    pnpm test
    if ($LASTEXITCODE -ne 0) {
        Write-Host "✗ Tests failed" -ForegroundColor Red
        Write-Host "Fix tests before deploying or use -SkipTests flag" -ForegroundColor Yellow
        exit 1
    }
    Write-Host "✓ All tests passed" -ForegroundColor Green
}

# Build application
if (-not $SkipBuild) {
    Write-Host ""
    Write-Host "Building application..." -ForegroundColor Yellow
    $env:NODE_ENV = "production"
    pnpm build
    if ($LASTEXITCODE -ne 0) {
        Write-Host "✗ Build failed" -ForegroundColor Red
        exit 1
    }
    Write-Host "✓ Build completed successfully" -ForegroundColor Green
}

# Dry run check
if ($DryRun) {
    Write-Host ""
    Write-Host "DRY RUN MODE - Skipping actual deployment" -ForegroundColor Yellow
    Write-Host "All checks passed. Ready for deployment." -ForegroundColor Green
    exit 0
}

# Deploy to Cloudflare Pages
Write-Host ""
Write-Host "Deploying to Cloudflare Pages..." -ForegroundColor Yellow
Write-Host ""

# Deploy using wrangler
wrangler pages deploy .next --project-name=inventory-erp-system-production

if ($LASTEXITCODE -eq 0) {
    Write-Host ""
    Write-Host "========================================" -ForegroundColor Green
    Write-Host "✓ Deployment Successful!" -ForegroundColor Green
    Write-Host "========================================" -ForegroundColor Green
    Write-Host ""
    Write-Host "Post-deployment tasks:" -ForegroundColor Cyan
    Write-Host "1. Verify the application is running" -ForegroundColor White
    Write-Host "2. Check health endpoints" -ForegroundColor White
    Write-Host "3. Monitor error logs" -ForegroundColor White
    Write-Host "4. Test critical user flows" -ForegroundColor White
} else {
    Write-Host ""
    Write-Host "✗ Deployment failed" -ForegroundColor Red
    Write-Host "Check the error messages above" -ForegroundColor Yellow
    exit 1
}

Write-Host ""
Write-Host "========================================" -ForegroundColor Cyan
