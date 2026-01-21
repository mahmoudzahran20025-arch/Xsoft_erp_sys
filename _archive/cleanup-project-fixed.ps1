# PowerShell script to clean up project after organization
# Removes old files and keeps only the organized structure

Write-Host "========================================" -ForegroundColor Cyan
Write-Host "Cleaning Up Project" -ForegroundColor Cyan
Write-Host "========================================" -ForegroundColor Cyan
Write-Host ""

$rootDir = Get-Location

# Files and directories to remove from root
$itemsToRemove = @(
    "app",
    "components", 
    "lib",
    "public",
    "styles",
    "node_modules",
    ".next",
    "local.db",
    ".env.local",
    ".env.local.example",
    "next.config.js",
    "tailwind.config.ts",
    "postcss.config.js",
    "tsconfig.json",
    "package-lock.json",
    "README-DEV.md",
    "README-D1.md",
    "wrangler.toml"
)

Write-Host "Removing old files from root..." -ForegroundColor Yellow
foreach ($item in $itemsToRemove) {
    $path = Join-Path $rootDir $item
    
    if (Test-Path $path) {
        Remove-Item -Path $path -Recurse -Force
        Write-Host "  ✓ Removed $item" -ForegroundColor Green
    }
}

# Keep essential files in root
$essentialFiles = @(
    "frontend",
    "worker", 
    "db",
    "scripts",
    "README-MONOREPO.md",
    "package.json",
    ".gitignore",
    ".git"
)

Write-Host "Verifying essential files exist..." -ForegroundColor Yellow
foreach ($file in $essentialFiles) {
    $path = Join-Path $rootDir $file
    
    if (Test-Path $path) {
        Write-Host "  ✓ $file exists" -ForegroundColor Green
    } else {
        Write-Host "  ⚠ $file missing" -ForegroundColor Yellow
    }
}

# Create .gitignore for monorepo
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
yarn-debug.log*
yarn-error.log*

# Runtime data
pids
*.pid
*.seed
*.pid.lock

# Coverage directory used by tools like istanbul
coverage/
*/coverage/

# Temporary folders
tmp/
temp/
.tmp/

# OS generated files
.DS_Store
.DS_Store?
._*
.Spotlight-V100
.Trashes
ehthumbs.db
Thumbs.db

# IDE
.vscode/
.idea/
*.swp
*.swo

# Wrangler
.wrangler/
"@

$gitignorePath = Join-Path $rootDir ".gitignore"
$gitignoreContent | Set-Content -Path $gitignorePath
Write-Host "✓ Updated .gitignore for monorepo" -ForegroundColor Green

Write-Host ""
Write-Host "========================================" -ForegroundColor Green
Write-Host "Cleanup complete!" -ForegroundColor Green
Write-Host "========================================" -ForegroundColor Green
Write-Host ""
Write-Host "Project structure:" -ForegroundColor Cyan
Write-Host "├── frontend/     # Next.js Frontend" -ForegroundColor White
Write-Host "├── worker/       # Cloudflare Worker API" -ForegroundColor White
Write-Host "├── db/           # Shared Database" -ForegroundColor White
Write-Host "├── scripts/      # Utility Scripts" -ForegroundColor White
Write-Host "└── README-MONOREPO.md" -ForegroundColor White
Write-Host ""
Write-Host "Next steps:" -ForegroundColor Yellow
Write-Host "1. cd frontend && pnpm install" -ForegroundColor White
Write-Host "2. cd worker && pnpm install" -ForegroundColor White
Write-Host "3. pnpm install (root)" -ForegroundColor White
Write-Host "4. pnpm dev:full" -ForegroundColor White
Write-Host ""
