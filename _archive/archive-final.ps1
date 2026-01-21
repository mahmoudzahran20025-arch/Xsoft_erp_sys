# Final Archive Script - Simple and working
# Creates organized project archive without complex syntax

Write-Host "========================================" -ForegroundColor Cyan
Write-Host "Creating Project Archive" -ForegroundColor Cyan
Write-Host "========================================" -ForegroundColor Cyan
Write-Host ""

$rootDir = Get-Location
$timestamp = Get-Date -Format "yyyyMMdd-HHmmss"
$archiveName = "inventory-erp-system-$timestamp"
$archiveDir = Join-Path $rootDir $archiveName

# Create archive directory
if (Test-Path $archiveDir) {
    Remove-Item -Path $archiveDir -Recurse -Force
}
New-Item -ItemType Directory -Path $archiveDir -Force

Write-Host "Creating archive structure..." -ForegroundColor Yellow

# Create directories
New-Item -ItemType Directory -Path (Join-Path $archiveDir "frontend") -Force
New-Item -ItemType Directory -Path (Join-Path $archiveDir "worker") -Force
New-Item -ItemType Directory -Path (Join-Path $archiveDir "db") -Force
New-Item -ItemType Directory -Path (Join-Path $archiveDir "scripts") -Force

# Copy frontend files
$frontendFiles = @("app", "components", "lib", "public", "styles", "next.config.js", "tailwind.config.ts", "postcss.config.js", "tsconfig.json")
foreach ($file in $frontendFiles) {
    $source = Join-Path $rootDir $file
    $target = Join-Path $archiveDir "frontend" $file
    if (Test-Path $source) {
        Copy-Item -Path $source -Destination $target -Recurse -Force
        Write-Host "  Copied frontend/$file" -ForegroundColor Green
    }
}

# Copy worker files
$workerSource = Join-Path $rootDir "worker"
$workerTarget = Join-Path $archiveDir "worker"
if (Test-Path $workerSource) {
    Copy-Item -Path $workerSource -Destination $workerTarget -Recurse -Force
    Write-Host "  Copied worker directory" -ForegroundColor Green
}

# Copy shared files
$sharedFiles = @("db", "scripts")
foreach ($file in $sharedFiles) {
    $source = Join-Path $rootDir $file
    $target = Join-Path $archiveDir $file
    if (Test-Path $source) {
        Copy-Item -Path $source -Destination $target -Recurse -Force
        Write-Host "  Copied $file" -ForegroundColor Green
    }
}

# Create frontend wrangler.toml
$frontendWranglerContent = @"
name = "inventory-erp-frontend"
compatibility_date = "2024-01-01"

[[d1_databases]]
binding = "DB"
database_name = "soft_cream_erbz"
database_id = "8e7cce4e-9b6f-4ae1-95cf-ef2f2f8aa117"
migrations_dir = "db/migrations"

[vars]
NEXT_PUBLIC_APP_URL = "http://localhost:3000"
NEXT_PUBLIC_WORKER_API_URL = "http://localhost:8787"

[env.production]
name = "inventory-erp-frontend-production"
vars = { 
    NEXT_PUBLIC_APP_URL = "https://your-production-domain.com",
    NEXT_PUBLIC_WORKER_API_URL = "https://your-worker-domain.com"
}

[[env.production.d1_databases]]
binding = "DB"
database_name = "soft_cream_erbz_production"
database_id = "your-production-database-id"
"@

$frontendWranglerPath = Join-Path $archiveDir "frontend" "wrangler.toml"
$frontendWranglerContent | Set-Content -Path $frontendWranglerPath
Write-Host "  Created frontend/wrangler.toml" -ForegroundColor Green

# Create frontend package.json
$frontendPackageContent = @"
{
  "name": "inventory-erp-frontend",
  "version": "0.1.0",
  "private": true,
  "scripts": {
    "dev": "next dev",
    "build": "next build",
    "start": "next start",
    "lint": "next lint",
    "dev:d1": "powershell -ExecutionPolicy Bypass -File ../scripts/start-d1-dev.ps1"
  },
  "dependencies": {
    "@clerk/nextjs": "^5.7.4",
    "@hookform/resolvers": "^3.9.1",
    "@radix-ui/react-alert-dialog": "^1.1.15",
    "@radix-ui/react-avatar": "^1.1.1",
    "@radix-ui/react-checkbox": "^1.1.2",
    "@radix-ui/react-dialog": "^1.1.2",
    "@radix-ui/react-dropdown-menu": "^2.1.2",
    "@radix-ui/react-label": "^2.1.0",
    "@radix-ui/react-popover": "^1.1.2",
    "@radix-ui/react-scroll-area": "^1.2.10",
    "@radix-ui/react-select": "^2.1.2",
    "@radix-ui/react-separator": "^1.1.0",
    "@radix-ui/react-slot": "^1.1.0",
    "@radix-ui/react-switch": "^1.1.1",
    "@radix-ui/react-tabs": "^1.1.1",
    "@radix-ui/react-toast": "^1.2.2",
    "@radix-ui/react-tooltip": "^1.2.8",
    "@tanstack/react-query": "^5.59.20",
    "@tanstack/react-table": "^8.20.5",
    "@tanstack/react-virtual": "^3.13.18",
    "class-variance-authority": "^0.7.1",
    "clsx": "^2.1.1",
    "date-fns": "^4.1.0",
    "drizzle-orm": "^0.36.4",
    "html2canvas": "^1.4.1",
    "jspdf": "^4.0.0",
    "jspdf-autotable": "^5.0.7",
    "lucide-react": "^0.454.0",
    "next": "14.2.18",
    "next-themes": "^0.4.6",
    "react": "^18.3.1",
    "react-day-picker": "^9.13.0",
    "react-dom": "^18.3.1",
    "react-hook-form": "^7.53.2",
    "recharts": "^2.13.3",
    "sonner": "^2.0.7",
    "tailwind-merge": "^2.5.4",
    "xlsx": "^0.18.5",
    "zod": "^3.23.8",
    "zustand": "^5.0.1"
  },
  "devDependencies": {
    "@playwright/test": "^1.48.2",
    "@testing-library/jest-dom": "^6.6.3",
    "@testing-library/react": "^16.1.0",
    "@types/node": "^22.10.1",
    "@types/react": "^18.3.12",
    "@types/react-dom": "^18.3.1",
    "autoprefixer": "^10.4.20",
    "drizzle-kit": "^0.29.1",
    "eslint": "^8.57.1",
    "eslint-config-next": "14.2.18",
    "postcss": "^8.4.49",
    "prettier": "^3.3.3",
    "prettier-plugin-tailwindcss": "^0.6.9",
    "tailwindcss": "^3.4.15",
    "tailwindcss-animate": "^1.0.7",
    "typescript": "^5.6.3",
    "wrangler": "^4.59.2"
  }
}
"@

$frontendPackagePath = Join-Path $archiveDir "frontend" "package.json"
$frontendPackageContent | Set-Content -Path $frontendPackagePath
Write-Host "  Created frontend/package.json" -ForegroundColor Green

# Create root package.json
$rootPackageContent = @"
{
  "name": "inventory-erp-system",
  "version": "0.1.0",
  "private": true,
  "scripts": {
    "dev:frontend": "cd frontend && pnpm dev",
    "dev:worker": "cd worker && pnpm dev",
    "dev:full": "pnpm run-p dev:frontend dev:worker",
    "build:frontend": "cd frontend && pnpm build",
    "build:worker": "cd worker && pnpm build",
    "deploy:worker": "cd worker && wrangler deploy",
    "db:generate": "cd frontend && pnpm db:generate",
    "db:migrate:local": "wrangler d1 migrations apply soft_cream_erbz --local",
    "db:migrate:remote": "wrangler d1 migrations apply soft_cream_erbz --remote",
    "db:seed:local": "wrangler d1 execute soft_cream_erbz --local --file=db/seed.sql",
    "db:seed:remote": "wrangler d1 execute soft_cream_erbz --remote --file=db/seed.sql"
  },
  "devDependencies": {
    "npm-run-all": "^4.1.5"
  }
}
"@

$rootPackagePath = Join-Path $archiveDir "package.json"
$rootPackageContent | Set-Content -Path $rootPackagePath
Write-Host "  Created package.json" -ForegroundColor Green

# Create README
$readmeContent = @"
# Inventory ERP System - Monorepo Structure

## Project Structure
inventory-erp-system/
├── frontend/          # Next.js Frontend
├── worker/            # Cloudflare Worker API
├── db/                # Shared Database
└── scripts/           # Utility Scripts

## Quick Start

1. Install Dependencies:
   cd frontend && pnpm install
   cd ../worker && pnpm install
   cd .. && pnpm install

2. Database Setup:
   pnpm db:migrate:local
   pnpm db:seed:local

3. Start Development:
   pnpm dev:full

## Environment Configuration

Frontend (.env.local):
NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY=pk_test_xxx
CLERK_SECRET_KEY=sk_test_xxx
NEXT_PUBLIC_WORKER_API_URL=http://localhost:8787

Worker (secrets):
cd worker && wrangler secret put CLERK_SECRET_KEY

## Architecture
Frontend (Next.js) → Worker API (Cloudflare) → D1 Database
"@

$readmePath = Join-Path $archiveDir "README.md"
$readmeContent | Set-Content -Path $readmePath
Write-Host "  Created README.md" -ForegroundColor Green

# Create .gitignore
$gitignoreContent = @"
# Dependencies
node_modules/
*/node_modules/

# Build outputs
.next/
*/.next/
dist/
*/dist/

# Environment files
.env
.env.local
.env.*.local
*/.env
*/.env.local

# Database
local.db
*.db

# Logs
*.log
npm-debug.log*

# OS generated files
.DS_Store
Thumbs.db

# IDE
.vscode/
.idea/
*.swp

# Wrangler
.wrangler/

# Archives
*.zip
inventory-erp-system-*/
"@

$gitignorePath = Join-Path $archiveDir ".gitignore"
$gitignoreContent | Set-Content -Path $gitignorePath
Write-Host "  Created .gitignore" -ForegroundColor Green

# Create SETUP.txt
$setupContent = @"
Inventory ERP System - Quick Setup

1. Extract archive to your desired location
2. Open PowerShell in project directory
3. Run:

cd frontend && pnpm install
cd ../worker && pnpm install
cd .. && pnpm install

pnpm db:migrate:local
pnpm db:seed:local

pnpm dev:full

Access:
- Frontend: http://localhost:3000
- Worker API: http://localhost:8787

See README.md for detailed instructions.
"@

$setupPath = Join-Path $archiveDir "SETUP.txt"
$setupContent | Set-Content -Path $setupPath
Write-Host "  Created SETUP.txt" -ForegroundColor Green

# Create ZIP
Write-Host "Creating ZIP archive..." -ForegroundColor Yellow
$zipPath = Join-Path $rootDir "$archiveName.zip"

# Use simple compression method
Add-Type -AssemblyName "System.IO.Compression.FileSystem"
try {
    [System.IO.Compression.ZipFile]::CreateFromDirectory($archiveDir, $zipPath)
    
    $archiveInfo = Get-Item $zipPath
    $sizeMB = [math]::Round($archiveInfo.Length / 1MB, 2)
    Write-Host "✓ Archive created: $archiveName.zip" -ForegroundColor Green
    Write-Host "  Size: $sizeMB MB" -ForegroundColor Cyan
    
    # Clean up directory
    Remove-Item -Path $archiveDir -Recurse -Force
} catch {
    Write-Host "⚠ ZIP creation failed" -ForegroundColor Red
    Write-Host "  Archive folder is ready at: $archiveName" -ForegroundColor White
    Write-Host "  You can manually compress it" -ForegroundColor White
}

Write-Host ""
Write-Host "========================================" -ForegroundColor Green
Write-Host "Archive complete!" -ForegroundColor Green
Write-Host "========================================" -ForegroundColor Green
Write-Host ""
Write-Host "Files created:" -ForegroundColor Cyan
Write-Host "  ✓ README.md" -ForegroundColor White
Write-Host "  ✓ frontend/wrangler.toml" -ForegroundColor White
Write-Host "  ✓ worker/wrangler.toml" -ForegroundColor White
Write-Host "  ✓ .gitignore" -ForegroundColor White
Write-Host "  ✓ SETUP.txt" -ForegroundColor White
Write-Host ""
