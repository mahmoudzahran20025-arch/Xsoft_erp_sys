# PowerShell script to archive and clean up project
# Creates organized archive with proper structure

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

# Copy essential files to temp directory
$itemsToCopy = @(
    @{Source = "frontend"; Target = "frontend"},
    @{Source = "worker"; Target = "worker"},
    @{Source = "db"; Target = "db"},
    @{Source = "scripts"; Target = "scripts"},
    @{Source = "README-MONOREPO.md"; Target = "README.md"},
    @{Source = "package.json"; Target = "package.json"},
    @{Source = ".gitignore"; Target = ".gitignore"}
)

foreach ($item in $itemsToCopy) {
    $source = Join-Path $rootDir $item.Source
    $target = Join-Path $tempDir $item.Target
    
    if (Test-Path $source) {
        Copy-Item -Path $source -Destination $target -Recurse -Force
        Write-Host "  ✓ Copied $($item.Source)" -ForegroundColor Green
    }
}

# Create setup instructions
$setupInstructions = @"
# Inventory ERP System - Setup Instructions

## Quick Start

### 1. Install Dependencies
```bash
# Frontend
cd frontend
pnpm install

# Worker API
cd ../worker
pnpm install

# Root (for scripts)
cd ..
pnpm install
```

### 2. Database Setup
```bash
# Apply migrations (local development)
pnpm db:migrate:local

# Apply seed data
pnpm db:seed:local
```

### 3. Start Development
```bash
# Option A: Full stack (recommended)
pnpm dev:full

# Option B: Separate terminals
# Terminal 1: Frontend
pnpm dev:frontend
# Terminal 2: Worker API
pnpm dev:worker
```

## Project Structure
- `frontend/` - Next.js frontend application
- `worker/` - Cloudflare Worker API backend
- `db/` - Shared database schema and migrations
- `scripts/` - Utility scripts for development and deployment

## Environment Configuration
Create `.env.local` in `frontend/`:
```env
NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY=pk_test_xxx
CLERK_SECRET_KEY=sk_test_xxx
```

Set Worker secrets:
```bash
cd worker
wrangler secret put CLERK_SECRET_KEY
```

## Database
- Uses Cloudflare D1 for both development and production
- Same database schema shared between frontend and worker
- Migrations tracked in `db/migrations/`

## Deployment
- Frontend: Deploy to Vercel/Netlify
- Worker: `cd worker && wrangler deploy`

## Architecture
```
Frontend (Next.js) → Worker API (Cloudflare) → D1 Database
```

For more details, see README-MONOREPO.md
"@

$setupPath = Join-Path $tempDir "SETUP.md"
$setupInstructions | Set-Content -Path $setupPath
Write-Host "  ✓ Created SETUP.md" -ForegroundColor Green

# Create archive
Write-Host "Creating ZIP archive..." -ForegroundColor Yellow
try {
    Compress-Archive -Path $tempDir\* -DestinationPath $archivePath -Force
    Write-Host "✓ Archive created: $archiveName.zip" -ForegroundColor Green
    
    # Get archive size
    $archiveInfo = Get-Item $archivePath
    $sizeMB = [math]::Round($archiveInfo.Length / 1MB, 2)
    Write-Host "  Size: $sizeMB MB" -ForegroundColor Cyan
} catch {
    Write-Host "✗ Failed to create archive" -ForegroundColor Red
    Write-Host $_.Exception.Message -ForegroundColor Red
}

# Clean up temp directory
Remove-Item -Path $tempDir -Recurse -Force

Write-Host ""
Write-Host "========================================" -ForegroundColor Green
Write-Host "Archive complete!" -ForegroundColor Green
Write-Host "========================================" -ForegroundColor Green
Write-Host ""
Write-Host "Archive: $archiveName.zip" -ForegroundColor White
Write-Host "Contains: Frontend + Worker + Database + Scripts" -ForegroundColor Cyan
Write-Host ""
Write-Host "To extract and use:" -ForegroundColor Yellow
Write-Host "1. Extract $archiveName.zip" -ForegroundColor White
Write-Host "2. Follow SETUP.md instructions" -ForegroundColor White
Write-Host ""
