# PowerShell script to start Worker API in development mode
# This script handles the wrangler dev command with proper error handling

Write-Host "Starting Worker API on port 8787..." -ForegroundColor Yellow

# Change to worker directory
Set-Location "worker"

# Start wrangler dev with automatic "no" response for error reporting
$process = Start-Process -FilePath "wrangler" -ArgumentList "dev", "--local", "--port", "8787" -PassThru -NoNewWindow

# Wait a moment for startup
Start-Sleep -Seconds 3

# Check if process is still running
if ($process.HasExited) {
    Write-Host "Worker API failed to start" -ForegroundColor Red
    exit 1
} else {
    Write-Host "Worker API is running on http://localhost:8787" -ForegroundColor Green
    Write-Host "Health check: http://localhost:8787/health" -ForegroundColor Cyan
    Write-Host "Press Ctrl+C to stop the worker" -ForegroundColor Yellow
    
    # Wait for the process to exit (Ctrl+C)
    $process.WaitForExit()
}
