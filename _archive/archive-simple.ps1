# Simple PowerShell script to archive project
# Fixed version without markdown formatting issues

Write-Host "========================================" -ForegroundColor Cyan
Write-Host "Archiving Project" -ForegroundColor Cyan
Write-Host "========================================" -ForegroundColor Cyan
Write-Host ""

$rootDir = Get-Location
$timestamp = Get-Date -Format "yyyyMMdd-HHmmss"
$archiveName = "inventory-erp-system-$timestamp"
$archivePath = Join-Path $rootDir "$archiveName.zip"

# Create temporary directory for archive
$tempDir = Join-Path $rootDir "temp-archive"
if (Test-Path $tempDir) {
    Remove-Item -Path $tempDir -Recurse -Force
}
New-Item -ItemType Directory -Path $tempDir -Force

Write-Host "Creating archive structure..." -ForegroundColor Yellow

# Copy essential files
$itemsToCopy = @(
    "frontend",
    "worker", 
    "db",
    "scripts",
    "README-MONOREPO.md",
    "package.json",
    ".gitignore"
)

foreach ($item in $itemsToCopy) {
    $source = Join-Path $rootDir $item
    $target = Join-Path $tempDir $item
    
    if (Test-Path $source) {
        Copy-Item -Path $source -Destination $target -Recurse -Force
        Write-Host "  Copied $item" -ForegroundColor Green
    }
}

# Create simple setup instructions
$setupContent = @"
Inventory ERP System - Setup Instructions

Quick Start:
1. cd frontend && pnpm install
2. cd worker && pnpm install  
3. pnpm install
4. pnpm db:migrate:local
5. pnpm db:seed:local
6. pnpm dev:full

Project Structure:
- frontend/ - Next.js frontend
- worker/ - Cloudflare Worker API
- db/ - Shared database
- scripts/ - Utility scripts

Environment:
Create .env.local in frontend/ with Clerk keys
Set CLERK_SECRET_KEY in worker with: wrangler secret put CLERK_SECRET_KEY

Database:
Uses Cloudflare D1 for development and production
Same schema shared between frontend and worker
"@

$setupPath = Join-Path $tempDir "SETUP.txt"
$setupContent | Set-Content -Path $setupPath
Write-Host "Created SETUP.txt" -ForegroundColor Green

# Create archive
Write-Host "Creating ZIP archive..." -ForegroundColor Yellow
try {
    Compress-Archive -Path $tempDir\* -DestinationPath $archivePath -Force
    Write-Host "Archive created: $archiveName.zip" -ForegroundColor Green
    
    $archiveInfo = Get-Item $archivePath
    $sizeMB = [math]::Round($archiveInfo.Length / 1MB, 2)
    Write-Host "Size: $sizeMB MB" -ForegroundColor Cyan
} catch {
    Write-Host "Failed to create archive" -ForegroundColor Red
    Write-Host $_.Exception.Message -ForegroundColor Red
}

# Clean up
Remove-Item -Path $tempDir -Recurse -Force

Write-Host ""
Write-Host "Archive complete!" -ForegroundColor Green
Write-Host "Archive: $archiveName.zip" -ForegroundColor White
Write-Host "Contains: Frontend + Worker + Database + Scripts" -ForegroundColor Cyan
Write-Host ""
Write-Host "To use: Extract ZIP and follow SETUP.txt instructions" -ForegroundColor Yellow
Write-Host ""
