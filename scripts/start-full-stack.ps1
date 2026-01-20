# PowerShell script to start the full development stack
# Frontend (Next.js) + Worker API (Cloudflare Worker)

Write-Host "========================================" -ForegroundColor Cyan
Write-Host "Starting Full Stack Development" -ForegroundColor Cyan
Write-Host "========================================" -ForegroundColor Cyan
Write-Host ""

# Start Worker API in background
Write-Host "Starting Worker API (port 8787)..." -ForegroundColor Yellow
$workerScript = Join-Path $PSScriptRoot "start-worker-dev.ps1"
$workerJob = Start-Job -FilePath $workerScript

# Wait for worker to start
Start-Sleep -Seconds 5

# Check if worker is running
if ($workerJob.State -ne "Running") {
    Write-Host "Worker API failed to start" -ForegroundColor Red
    Remove-Job $workerJob -Force
    exit 1
}

Write-Host "Starting Frontend (port 3000)..." -ForegroundColor Yellow
$frontendJob = Start-Job -ScriptBlock {
    Set-Location $args[0]
    pnpm dev
} -ArgumentList (Get-Location)

Write-Host ""
Write-Host "========================================" -ForegroundColor Green
Write-Host "✓ Full stack is running!" -ForegroundColor Green
Write-Host "========================================" -ForegroundColor Green
Write-Host ""
Write-Host "Frontend: http://localhost:3000" -ForegroundColor White
Write-Host "Worker API: http://localhost:8787" -ForegroundColor White
Write-Host "Worker Health: http://localhost:8787/health" -ForegroundColor White
Write-Host ""
Write-Host "Press Ctrl+C to stop all services" -ForegroundColor Yellow
Write-Host ""

# Monitor jobs and display output
try {
    while ($true) {
        # Check worker output
        $workerOutput = Receive-Job $workerJob -ErrorAction SilentlyContinue
        if ($workerOutput) {
            foreach ($line in $workerOutput) {
                Write-Host "[Worker] $line" -ForegroundColor Cyan
            }
        }
        
        # Check frontend output
        $frontendOutput = Receive-Job $frontendJob -ErrorAction SilentlyContinue
        if ($frontendOutput) {
            foreach ($line in $frontendOutput) {
                Write-Host "[Frontend] $line" -ForegroundColor Green
            }
        }
        
        Start-Sleep -Seconds 1
        
        # Exit if jobs are not running
        if ($workerJob.State -ne "Running" -or $frontendJob.State -ne "Running") {
            Write-Host "One or more services stopped" -ForegroundColor Yellow
            break
        }
    }
}
finally {
    Write-Host ""
    Write-Host "Stopping services..." -ForegroundColor Yellow
    Remove-Job $workerJob -Force
    Remove-Job $frontendJob -Force
    Write-Host "✓ All services stopped" -ForegroundColor Green
}
