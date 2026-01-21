# PowerShell script to organize project structure
# Separates Worker API from Frontend with proper configuration

Write-Host "========================================" -ForegroundColor Cyan
Write-Host "Organizing Project Structure" -ForegroundColor Cyan
Write-Host "========================================" -ForegroundColor Cyan
Write-Host ""

$rootDir = Get-Location
$workerDir = Join-Path $rootDir "worker"
$frontendDir = Join-Path $rootDir "frontend"

# Create directories if they don't exist
if (-not (Test-Path $frontendDir)) {
    New-Item -ItemType Directory -Path $frontendDir -Force
    Write-Host "✓ Created frontend directory" -ForegroundColor Green
}

# Move frontend files to frontend directory
$frontendFiles = @(
    "app",
    "components", 
    "lib",
    "public",
    "styles",
    ".env.local.example",
    "next.config.js",
    "tailwind.config.ts",
    "postcss.config.js",
    "tsconfig.json"
)

Write-Host "Moving frontend files..." -ForegroundColor Yellow
foreach ($file in $frontendFiles) {
    $source = Join-Path $rootDir $file
    $target = Join-Path $frontendDir $file
    
    if (Test-Path $source) {
        Move-Item -Path $source -Destination $target -Force
        Write-Host "  ✓ Moved $file" -ForegroundColor Green
    }
}

# Copy shared files to both directories
$sharedFiles = @(
    "db",
    "README.md",
    ".gitignore"
)

Write-Host "Copying shared files..." -ForegroundColor Yellow
foreach ($file in $sharedFiles) {
    $source = Join-Path $rootDir $file
    $frontendTarget = Join-Path $frontendDir $file
    
    if (Test-Path $source) {
        # Copy to frontend
        if (-not (Test-Path $frontendTarget)) {
            Copy-Item -Path $source -Destination $frontendTarget -Recurse -Force
            Write-Host "  ✓ Copied $file to frontend" -ForegroundColor Green
        }
    }
}

# Create frontend-specific package.json
$frontendPackageJson = @{
    name = "inventory-erp-frontend"
    version = "0.1.0"
    private = $true
    scripts = @{
        dev = "next dev"
        build = "next build"
        start = "next start"
        lint = "next lint"
        "dev:d1" = "powershell -ExecutionPolicy Bypass -File ../scripts/start-d1-dev.ps1"
    }
    dependencies = @{
        "@clerk/nextjs" = "^5.7.4"
        "@hookform/resolvers" = "^3.9.1"
        "@radix-ui/react-alert-dialog" = "^1.1.15"
        "@radix-ui/react-avatar" = "^1.1.1"
        "@radix-ui/react-checkbox" = "^1.1.2"
        "@radix-ui/react-dialog" = "^1.1.2"
        "@radix-ui/react-dropdown-menu" = "^2.1.2"
        "@radix-ui/react-label" = "^2.1.0"
        "@radix-ui/react-popover" = "^1.1.2"
        "@radix-ui/react-scroll-area" = "^1.2.10"
        "@radix-ui/react-select" = "^2.1.2"
        "@radix-ui/react-separator" = "^1.1.0"
        "@radix-ui/react-slot" = "^1.1.0"
        "@radix-ui/react-switch" = "^1.1.1"
        "@radix-ui/react-tabs" = "^1.1.1"
        "@radix-ui/react-toast" = "^1.2.2"
        "@radix-ui/react-tooltip" = "^1.2.8"
        "@tanstack/react-query" = "^5.59.20"
        "@tanstack/react-table" = "^8.20.5"
        "@tanstack/react-virtual" = "^3.13.18"
        "class-variance-authority" = "^0.7.1"
        "clsx" = "^2.1.1"
        "date-fns" = "^4.1.0"
        "drizzle-orm" = "^0.36.4"
        "html2canvas" = "^1.4.1"
        "jspdf" = "^4.0.0"
        "jspdf-autotable" = "^5.0.7"
        "lucide-react" = "^0.454.0"
        "next" = "14.2.18"
        "next-themes" = "^0.4.6"
        "react" = "^18.3.1"
        "react-day-picker" = "^9.13.0"
        "react-dom" = "^18.3.1"
        "react-hook-form" = "^7.53.2"
        "recharts" = "^2.13.3"
        "sonner" = "^2.0.7"
        "tailwind-merge" = "^2.5.4"
        "xlsx" = "^0.18.5"
        "zod" = "^3.23.8"
        "zustand" = "^5.0.1"
    }
    devDependencies = @{
        "@playwright/test" = "^1.48.2"
        "@testing-library/jest-dom" = "^6.6.3"
        "@testing-library/react" = "^16.1.0"
        "@types/node" = "^22.10.1"
        "@types/react" = "^18.3.12"
        "@types/react-dom" = "^18.3.1"
        "autoprefixer" = "^10.4.20"
        "drizzle-kit" = "^0.29.1"
        "eslint" = "^8.57.1"
        "eslint-config-next" = "14.2.18"
        "postcss" = "^8.4.49"
        "prettier" = "^3.3.3"
        "prettier-plugin-tailwindcss" = "^0.6.9"
        "tailwindcss" = "^3.4.15"
        "tailwindcss-animate" = "^1.0.7"
        "typescript" = "^5.6.3"
        "wrangler" = "^4.59.2"
    }
}

$frontendPackageJsonPath = Join-Path $frontendDir "package.json"
$frontendPackageJson | ConvertTo-Json -Depth 10 | Set-Content -Path $frontendPackageJsonPath
Write-Host "✓ Created frontend package.json" -ForegroundColor Green

# Update root package.json to be a monorepo
$rootPackageJson = @{
    name = "inventory-erp-system"
    version = "0.1.0"
    private = $true
    scripts = @{
        "dev:frontend" = "cd frontend && pnpm dev"
        "dev:worker" = "cd worker && pnpm dev"
        "dev:full" = "pnpm run-p dev:frontend dev:worker"
        "build:frontend" = "cd frontend && pnpm build"
        "build:worker" = "cd worker && pnpm build"
        "deploy:worker" = "cd worker && wrangler deploy"
        "db:generate" = "cd frontend && pnpm db:generate"
        "db:migrate:local" = "wrangler d1 migrations apply soft_cream_erbz --local"
        "db:migrate:remote" = "wrangler d1 migrations apply soft_cream_erbz --remote"
        "db:seed:local" = "wrangler d1 execute soft_cream_erbz --local --file=db/seed.sql"
        "db:seed:remote" = "wrangler d1 execute soft_cream_erbz --remote --file=db/seed.sql"
    }
    devDependencies = @{
        "npm-run-all" = "^4.1.5"
    }
}

$rootPackageJsonPath = Join-Path $rootDir "package.json"
$rootPackageJson | ConvertTo-Json -Depth 10 | Set-Content -Path $rootPackageJsonPath
Write-Host "✓ Updated root package.json" -ForegroundColor Green

# Create README for the organized structure
$readmeContent = @"
# Inventory ERP System - Monorepo Structure

## Project Structure
```
inventory-erp-system/
├── frontend/          # Next.js Frontend
│   ├── app/           # Next.js App Router
│   ├── components/    # React Components
│   ├── lib/           # Utilities & API Client
│   └── db/            # Database Schema (shared)
├── worker/            # Cloudflare Worker API
│   ├── src/           # Worker Source Code
│   └── wrangler.toml  # Worker Configuration
├── db/                # Database Files (shared)
│   ├── schema.ts      # Drizzle Schema
│   ├── migrations/    # SQL Migrations
│   └── seed.sql       # Seed Data
└── scripts/           # Utility Scripts
```

## Development

### Frontend (Next.js)
```bash
cd frontend
pnpm dev
# or from root
pnpm dev:frontend
```

### Worker API (Cloudflare)
```bash
cd worker
pnpm dev
# or from root
pnpm dev:worker
```

### Full Stack
```bash
pnpm dev:full
```

## Database
Database configuration is shared between frontend and worker:
- Migrations: `pnpm db:migrate:local` (dev) / `pnpm db:migrate:remote` (prod)
- Seed: `pnpm db:seed:local` (dev) / `pnpm db:seed:remote` (prod)

## Deployment
- Frontend: Deploy to Vercel/Netlify
- Worker: `pnpm deploy:worker`

## Key Files
- `frontend/wrangler.toml` - Frontend D1 configuration
- `worker/wrangler.toml` - Worker API configuration
- `db/schema.ts` - Shared database schema
"@

$readmePath = Join-Path $rootDir "README-MONOREPO.md"
$readmeContent | Set-Content -Path $readmePath
Write-Host "✓ Created monorepo README" -ForegroundColor Green

Write-Host ""
Write-Host "========================================" -ForegroundColor Green
Write-Host "✓ Project organization complete!" -ForegroundColor Green
Write-Host "========================================" -ForegroundColor Green
Write-Host ""
Write-Host "Next steps:" -ForegroundColor Cyan
Write-Host "1. Install dependencies: cd frontend && pnpm install" -ForegroundColor White
Write-Host "2. Install dependencies: cd worker && pnpm install" -ForegroundColor White
Write-Host "3. Install root dependencies: pnpm install" -ForegroundColor White
Write-Host "4. Run full stack: pnpm dev:full" -ForegroundColor White
Write-Host ""
