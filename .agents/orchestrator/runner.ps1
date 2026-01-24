<#
.SYNOPSIS
    Antigravity Orchestration Engine v1.0
    Implements: File Watcher, JSON State Management, Resource Locking, Dashboard Logging.

.DESCRIPTION
    The "Muscle" of the agent system. Monitors .agents/orchestrator/inbox for JSON commands.
    Executes 'gemini' CLI for analysis/worker tasks.
    Enforces locking to prevent conflicts.
#>

$baseDir = $PSScriptRoot
$inboxDir = Join-Path $baseDir "inbox"
$outboxDir = Join-Path $baseDir "outbox"
$archiveDir = Join-Path $baseDir "archive"
$logsDir = Join-Path $baseDir "logs"
$stateFile = Join-Path $baseDir "state.json"
$dashboardFile = Join-Path $baseDir "dashboard.md"

# --- 1. Initialization ---
$baseDir, $inboxDir, $outboxDir, $archiveDir, $logsDir | ForEach-Object {
    if (-not (Test-Path $_)) { New-Item -ItemType Directory -Path $_ -Force | Out-Null }
}

# --- 2. Dashboard Logic ---
function Update-Dashboard {
    param ($message, $status = "INFO")
    $timestamp = Get-Date -Format "yyyy-MM-dd HH:mm:ss"
    $icon = switch ($status) {
        "INFO" { "ℹ️" }
        "SUCCESS" { "✅" }
        "WARNING" { "⚠️" }
        "ERROR" { "❌" }
        "CRITICAL" { "🔥" }
        "RUNNING" { "🔄" }
        "LOCKED" { "🔒" }
        Default { "📝" }
    }
    
    $logEntry = "| $timestamp | $icon **$status** | $message |"
    
    if (-not (Test-Path $dashboardFile)) {
        Set-Content -Path $dashboardFile -Value "# 🕹️ Orchestration Dashboard`n`n| Time | Status | Message |`n|---|---|---|" -Force
    }
    
    # Prepend log to keep newest at top (simulated by reading existing lines)
    # For performance, we'll append for now, but in a real web dashboard we'd reverse.
    # Actually, let's keep it simple: Append.
    Add-Content -Path $dashboardFile -Value $logEntry
}

# --- 3. State & Locking Logic ---

function Get-State {
    if (Test-Path $stateFile) {
        try {
            return Get-Content $stateFile -Raw -Encoding UTF8 | ConvertFrom-Json
        }
        catch {
            Update-Dashboard "Corrupt state file. Resetting." "CRITICAL"
            return @{ system = @{ version = "1.0" }; context = @{ active_locks = @{} } }
        }
    }
    return @{}
}

function Save-State {
    param ($stateObj)
    $stateObj | ConvertTo-Json -Depth 10 | Set-Content -Path $stateFile -Force -Encoding UTF8
}

function Check-Locks {
    param ($requiredResources)
    if (-not $requiredResources) { return $true }
    
    $state = Get-State
    $activeLocks = $state.context.active_locks
    
    foreach ($res in $requiredResources) {
        if ($activeLocks.$res) {
            # Check expiry (simple string comparison for now, or assume active if present)
            # Todo: Implement actual time check
            return $false
        }
    }
    return $true
}

function Lock-Resources {
    param ($taskId, $resources)
    if (-not $resources) { return }
    
    $state = Get-State
    # Ensure active_locks exists
    if (-not $state.context.active_locks) { $state.context.active_locks = @{} }
    
    $expiry = (Get-Date).AddMinutes(5).ToString("o")
    
    foreach ($res in $resources) {
        $state.context.active_locks | Add-Member -Type NoteProperty -Name $res -Value @{ holder = $taskId; expires = $expiry } -Force
    }
    
    Save-State $state
    Update-Dashboard "Locked resources: $($resources -join ', ')" "LOCKED"
}

function Unlock-Resources {
    param ($resources)
    if (-not $resources) { return }
    
    $state = Get-State
    if ($state.context.active_locks) {
        foreach ($res in $resources) {
            if ($state.context.active_locks.PSObject.Properties.Match($res).Count -gt 0) {
                $state.context.active_locks.PSObject.Properties.Remove($res)
            }
        }
        Save-State $state
        Update-Dashboard "Unlocked resources: $($resources -join ', ')" "INFO"
    }
}

# --- 4. Processing Logic ---

function Process-Task {
    param ($taskFile)
    
    $timestamp = Get-Date -Format "yyyyMMdd-HHmmss"
    
    try {
        $taskContent = Get-Content $taskFile.FullName -Raw | ConvertFrom-Json
    }
    catch {
        Update-Dashboard "Failed to read JSON: $($taskFile.Name)" "ERROR"
        Move-Item $taskFile.FullName -Destination $archiveDir -Force
        return
    }

    $taskId = if ($taskContent.id) { $taskContent.id } else { $taskFile.BaseName }
    
    # 1. Validation
    if (-not $taskContent.instruction) {
        Update-Dashboard "Task invalid: Missing 'instruction' in $taskId" "WARNING"
        Move-Item $taskFile.FullName -Destination $archiveDir -Force
        return
    }

    # 2. Check Locks
    $resources = if ($taskContent.locking -and $taskContent.locking.resources) { $taskContent.locking.resources } else { @() }
    
    if (-not (Check-Locks $resources)) {
        Update-Dashboard "Task $taskId deferred. Resources locked." "WARNING"
        # Leave in inbox to retry later
        return 
    }

    # 3. Lock & Run
    Update-Dashboard "Starting Task: $taskId" "RUNNING"
    Lock-Resources $taskId $resources

    $model = if ($taskContent.model) { $taskContent.model } else { "gemini-2.5-pro" }
    $prompt = $taskContent.instruction
    if ($taskContent.context) { $prompt = "CONTEXT:`n" + $taskContent.context + "`n`nTASK:`n" + $prompt }

    try {
        # Execution
        $output = gemini -m $model --output-format text "$prompt" 2>&1
        $status = if ($LASTEXITCODE -eq 0) { "success" } else { "error" }

        # Save Result
        $result = @{
            id        = $taskId
            timestamp = $timestamp
            status    = $status
            output    = $output | Out-String
        }
        
        $resultJson = $result | ConvertTo-Json -Depth 5
        Set-Content -Path (Join-Path $outboxDir "$taskId.result.json") -Value $resultJson -Force
        
        Move-Item $taskFile.FullName -Destination $archiveDir -Force
        Update-Dashboard "Completed Task: $taskId" "SUCCESS"

    }
    catch {
        Update-Dashboard "Execution Failed: $_" "CRITICAL"
        # Move to archive even if failed to prevent loop
        Move-Item $taskFile.FullName -Destination $archiveDir -Force
    }
    finally {
        Unlock-Resources $resources
    }
}

# --- 5. Main Loop ---
Update-Dashboard "Orchestration Engine v1.0 Online" "SYSTEM"
Write-Host "🤖 Orchestration Engine Active. Watching $inboxDir..." -ForegroundColor Cyan

# Update boot time in state
try {
    $state = Get-State
    $state.system.boot_time = (Get-Date).ToString("o")
    Save-State $state
}
catch { Write-Host "Warning: Could not update boot time." -ForegroundColor Yellow }

while ($true) {
    $tasks = Get-ChildItem -Path $inboxDir -Filter "*.json"
    foreach ($task in $tasks) {
        Process-Task -taskFile $task
    }
    Start-Sleep -Seconds 2
}
