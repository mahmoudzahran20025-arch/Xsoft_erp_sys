# PowerShell script to run the full development stack
# Frontend (Next.js) + Worker API (Cloudflare Worker) + D1 Remote

Write-Host "========================================" -ForegroundColor Cyan
Write-Host "Starting Full Stack Development" -ForegroundColor Cyan
Write-Host "========================================" -ForegroundColor Cyan
Write-Host ""

# Check if required tools are installed
function Test-Command {
    param($Command)
    $null -ne (Get-Command $Command -ErrorAction SilentlyContinue)
}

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

Write-Host ""
Write-Host "Starting Worker API (port 8787)..." -ForegroundColor Yellow
$workerJob = Start-Job -ScriptBlock {
    Set-Location $args[0]
    pnpm --prefix worker dev
} -ArgumentList (Get-Location)

# Wait a moment for worker to start
Start-Sleep -Seconds 3

Write-Host "Starting Frontend (port 3000)..." -ForegroundColor Yellow
$frontendJob = Start-Job -ScriptBlock {
    Set-Location $args[0]
    pnpm dev
} -ArgumentList (Get-Location)

Write-Host ""
Write-Host "========================================" -ForegroundColor Green
Write-Host "✓ Development stack is running!" -ForegroundColor Green
Write-Host "========================================" -ForegroundColor Green
Write-Host ""
Write-Host "Frontend: http://localhost:3000" -ForegroundColor White
Write-Host "Worker API: http://localhost:8787" -ForegroundColor White
Write-Host "Worker Health: http://localhost:8787/health" -ForegroundColor White
Write-Host ""
Write-Host "Press Ctrl+C to stop all services" -ForegroundColor Yellow
Write-Host ""

# Wait for Ctrl+C
try {
    while ($true) {
        Start-Sleep -Seconds 1
    }
}
finally {
    Write-Host ""
    Write-Host "Stopping services..." -ForegroundColor Yellow
    Remove-Job $workerJob -Force
    Remove-Job $frontendJob -Force
    Write-Host "✓ All services stopped" -ForegroundColor Green
}
