# Setup Database Using SQLite3 Directly
# This script bypasses wrangler and creates the database directly

Write-Host "=== Database Setup Using SQLite3 ===" -ForegroundColor Cyan
Write-Host ""

# Check if sqlite3 is available
$sqliteExists = Get-Command sqlite3 -ErrorAction SilentlyContinue
if (-not $sqliteExists) {
    Write-Host "sqlite3 is not installed or not in PATH" -ForegroundColor Red
    Write-Host ""
    Write-Host "Please install SQLite3:" -ForegroundColor Yellow
    Write-Host "1. Download from: https://www.sqlite.org/download.html" -ForegroundColor Yellow
    Write-Host "2. Or install via Chocolatey: choco install sqlite" -ForegroundColor Yellow
    Write-Host "3. Or install via Scoop: scoop install sqlite" -ForegroundColor Yellow
    exit 1
}

# Get the database path from wrangler
$dbPath = ".wrangler\state\v3\d1\miniflare-D1DatabaseObject\8e7cce4e-9b6f-4ae1-95cf-ef2f2f8aa117.sqlite"

# Create directory if it doesn't exist
$dbDir = Split-Path -Parent $dbPath
if (-not (Test-Path $dbDir)) {
    Write-Host "Creating database directory..." -ForegroundColor Yellow
    New-Item -ItemType Directory -Path $dbDir -Force | Out-Null
}

Write-Host "Database path: $dbPath" -ForegroundColor Cyan
Write-Host ""

# Check if database already exists
if (Test-Path $dbPath) {
    Write-Host "Database file already exists" -ForegroundColor Yellow
    $response = Read-Host "Do you want to recreate it? This will delete all data. (y/N)"
    if ($response -ne 'y' -and $response -ne 'Y') {
        Write-Host "Setup cancelled" -ForegroundColor Red
        exit 0
    }
    Remove-Item $dbPath -Force
    Write-Host "Old database deleted" -ForegroundColor Green
}

# Apply migration SQL
Write-Host "Creating tables from migration..." -ForegroundColor Yellow
$migrationFile = "db\migrations\0000_bored_strong_guy.sql"

if (-not (Test-Path $migrationFile)) {
    Write-Host "Migration file not found: $migrationFile" -ForegroundColor Red
    exit 1
}

# Execute the migration using Get-Content
$migrationSql = Get-Content $migrationFile -Raw
$migrationSql | sqlite3 $dbPath

if ($LASTEXITCODE -eq 0) {
    Write-Host "Tables created successfully" -ForegroundColor Green
} else {
    Write-Host "Failed to create tables" -ForegroundColor Red
    exit 1
}

# Create views
Write-Host "Creating views..." -ForegroundColor Yellow
$viewsFile = "db\views.sql"

if (Test-Path $viewsFile) {
    $viewsSql = Get-Content $viewsFile -Raw
    $viewsSql | sqlite3 $dbPath
    
    if ($LASTEXITCODE -eq 0) {
        Write-Host "Views created successfully" -ForegroundColor Green
    } else {
        Write-Host "Failed to create views" -ForegroundColor Red
        exit 1
    }
} else {
    Write-Host "Views file not found, skipping..." -ForegroundColor Yellow
}

# Verify tables were created
Write-Host ""
Write-Host "Verifying database setup..." -ForegroundColor Yellow
$tables = sqlite3 $dbPath "SELECT name FROM sqlite_master WHERE type='table' ORDER BY name;"

if ($tables) {
    Write-Host "Database setup complete!" -ForegroundColor Green
    Write-Host ""
    Write-Host "Tables created:" -ForegroundColor Cyan
    $tables -split "`n" | ForEach-Object {
        Write-Host "   - $_" -ForegroundColor White
    }
} else {
    Write-Host "No tables found in database" -ForegroundColor Red
    exit 1
}

Write-Host ""
Write-Host "Database is ready!" -ForegroundColor Green
Write-Host "You can now run: pnpm dev" -ForegroundColor Cyan
