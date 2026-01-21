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
}

$rootPackageJsonPath = Join-Path $rootDir "package.json"
$rootPackageJson | ConvertTo-Json -Depth 10 | Set-Content -Path $rootPackageJsonPath
Write-Host "✓ Updated root package.json" -ForegroundColor Green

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
