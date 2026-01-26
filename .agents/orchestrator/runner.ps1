<#
.SYNOPSIS
    Antigravity Orchestration Engine v2.0 (Workflow Enabled)
    Implements: Task Chaining, Context Passing, Resource Locking.
#>

$baseDir = $PSScriptRoot
$inboxDir = Join-Path $baseDir "inbox"
$outboxDir = Join-Path $baseDir "outbox"
$archiveDir = Join-Path $baseDir "archive"
$logsDir = Join-Path $baseDir "logs"
$stateFile = Join-Path $baseDir "state.json"
$dashboardFile = Join-Path $baseDir "dashboard.md"

# --- Initialization ---
$baseDir, $inboxDir, $outboxDir, $archiveDir, $logsDir | ForEach-Object {
    if (-not (Test-Path $_)) { New-Item -ItemType Directory -Path $_ -Force | Out-Null }
}

# --- Dashboard Logic ---
function Update-Dashboard {
    param ($message, $status = "INFO")
    $timestamp = Get-Date -Format "yyyy-MM-dd HH:mm:ss"
    
    $icon = "(i)"
    if ($status -eq "SUCCESS") { $icon = "(OK)" }
    if ($status -eq "WARNING") { $icon = "(!)" }
    if ($status -eq "ERROR") { $icon = "(X)" }
    if ($status -eq "CRITICAL") { $icon = "(XX)" }
    if ($status -eq "RUNNING") { $icon = "(>)" }
    if ($status -eq "LOCKED") { $icon = "(L)" }
    if ($status -eq "WORKFLOW") { $icon = "(W)" }

    $logEntry = "| $timestamp | $icon **$status** | $message |"
    
    if (-not (Test-Path $dashboardFile)) {
        Set-Content -Path $dashboardFile -Value "# Orchestration Dashboard v2.0`n`n| Time | Status | Message |`n|---|---|---|" -Force -Encoding UTF8
    }
    
    Add-Content -Path $dashboardFile -Value $logEntry -Encoding UTF8
}

# --- State & Locking Logic ---
function Get-State {
    if (Test-Path $stateFile) {
        try { return Get-Content $stateFile -Raw -Encoding UTF8 | ConvertFrom-Json }
        catch { return @{ system = @{ version = "2.0" }; context = @{ active_locks = @{} } } }
    }
    return @{ system = @{ version = "2.0" }; context = @{ active_locks = @{} } }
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
    if (-not $activeLocks) { return $true }
    foreach ($res in $requiredResources) {
        if ($activeLocks.$res) { return $false } # Simple lock check
    }
    return $true
}

function Lock-Resources {
    param ($taskId, $resources)
    if (-not $resources) { return }
    $state = Get-State
    if (-not $state.context.active_locks) { $state.context.active_locks = @{} }
    $expiry = (Get-Date).AddMinutes(10).ToString("o")
    foreach ($res in $resources) {
        if ($state.context.active_locks.$res) { $state.context.active_locks.$res = @{ holder = $taskId; expires = $expiry } }
        else { $state.context.active_locks | Add-Member -Type NoteProperty -Name $res -Value @{ holder = $taskId; expires = $expiry } -Force }
    }
    Save-State $state
}

function Unlock-Resources {
    param ($resources)
    if (-not $resources) { return }
    $state = Get-State
    if ($state.context.active_locks) {
        foreach ($res in $resources) {
            $psobj = $state.context.active_locks.PSObject
            if ($psobj.Properties.Match($res).Count -gt 0) { $psobj.Properties.Remove($res) }
        }
        Save-State $state
    }
}

# --- Execution Logic (Single Step) ---
function Execute-Gemini {
    param ($instruction, $context, $model)
    $prompt = $instruction
    if ($context) { $prompt = "PREVIOUS_CONTEXT:`n$context`n`nTASK:`n$prompt" }
    
    # Use global default if model missing
    $finalModel = if ($model) { $model } else { "gemini-2.5-pro" }
    
    try {
        $output = gemini -y -m $finalModel --output-format text -- "$prompt" 2>&1
        $exitCode = $LASTEXITCODE
        return @{ success = ($exitCode -eq 0); output = ($output | Out-String) }
    }
    catch {
        return @{ success = $false; output = $_.Exception.Message }
    }
}

# --- Processing Logic (Workflow Aware) ---
function Process-Task {
    param ($taskFile)
    
    $timestamp = Get-Date -Format "yyyyMMdd-HHmmss"
    
    try {
        $taskContent = Get-Content $taskFile.FullName -Raw -Encoding UTF8 | ConvertFrom-Json
    }
    catch {
        Update-Dashboard "Failed to read JSON: $($taskFile.Name)" "ERROR"
        Move-Item $taskFile.FullName -Destination $archiveDir -Force
        return
    }

    $taskId = if ($taskContent.id) { $taskContent.id } else { $taskFile.BaseName }
    $resources = if ($taskContent.locking -and $taskContent.locking.resources) { $taskContent.locking.resources } else { @() }
    
    # Check Locks
    if (-not (Check-Locks $resources)) {
        Update-Dashboard "Task $taskId deferred. Locked." "WARNING"
        return 
    }

    Update-Dashboard "Starting $taskId (v2.0)" "RUNNING"
    Lock-Resources $taskId $resources
    
    $workflowResult = @{ id = $taskId; timestamp = $timestamp; status = "pending"; steps = @() }
    $accumulatedContext = ""

    try {
        if ($taskContent.workflow) {
            # --- Workflow Execution ---
            $stepIndex = 1
            foreach ($step in $taskContent.workflow) {
                Update-Dashboard "Running Step $stepIndex/$($taskContent.workflow.Count): $($step.name)" "WORKFLOW"
                
                $execResult = Execute-Gemini -instruction $step.instruction -context $accumulatedContext -model $step.model
                
                $stepRecord = @{
                    step   = $stepIndex
                    name   = $step.name
                    status = if ($execResult.success) { "success" } else { "failed" }
                    output = $execResult.output
                }
                $workflowResult.steps += $stepRecord
                
                if (-not $execResult.success) {
                    throw "Step $stepIndex failed: $($execResult.output)"
                }
                
                # Context passing: Append output to context for next step
                $accumulatedContext += "`n--- OUTPUT OF STEP $stepIndex ($($step.name)) ---`n$($execResult.output)`n"
                $stepIndex++
            }
            $workflowResult.status = "success"
            $workflowResult.final_output = $accumulatedContext # Full trace
            Update-Dashboard "Workflow Completed: $taskId" "SUCCESS"
            
        }
        elseif ($taskContent.instruction) {
            # --- Single Task Execution ---
            $execResult = Execute-Gemini -instruction $taskContent.instruction -context $taskContent.context -model $taskContent.model
            $workflowResult.status = if ($execResult.success) { "success" } else { "failed" }
            $workflowResult.output = $execResult.output
            
            if ($execResult.success) { Update-Dashboard "Task Completed: $taskId" "SUCCESS" }
            else { Update-Dashboard "Task Failed: $taskId" "ERROR" }
        }
        else {
            Update-Dashboard "Invalid payload" "ERROR"
        }

        # Save Result
        $resultJson = $workflowResult | ConvertTo-Json -Depth 10
        Set-Content -Path (Join-Path $outboxDir "$taskId.result.json") -Value $resultJson -Force -Encoding UTF8
        Move-Item $taskFile.FullName -Destination $archiveDir -Force

    }
    catch {
        Update-Dashboard "Execution CRITICAL: $_" "CRITICAL"
        Move-Item $taskFile.FullName -Destination $archiveDir -Force
    }
    finally {
        Unlock-Resources $resources
    }
}

# --- Main Loop ---
Update-Dashboard "Orchestration Engine v2.0 (Workflow) Online" "SYSTEM"
Write-Host "Orchestration Engine v2.0 Active. Watching $inboxDir..." -ForegroundColor Cyan

while ($true) {
    if (Test-Path $inboxDir) {
        $tasks = Get-ChildItem -Path $inboxDir -Filter "*.json"
        foreach ($task in $tasks) {
            Process-Task -taskFile $task
        }
    }
    Start-Sleep -Seconds 2
}
