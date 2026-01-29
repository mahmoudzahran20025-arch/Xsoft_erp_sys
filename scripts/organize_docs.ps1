$sourceDir = Join-Path (Get-Location) "docs"
$docsDir = Join-Path $sourceDir "docs"
$archiveDir = Join-Path $docsDir "archive"
$cutoffDate = (Get-Date).AddDays(-2)

# Ensure directories exist
if (-not (Test-Path $docsDir)) { New-Item -ItemType Directory -Force -Path $docsDir | Out-Null }
if (-not (Test-Path $archiveDir)) { New-Item -ItemType Directory -Force -Path $archiveDir | Out-Null }

# Helper to get unique filename
function Get-UniquePath($path) {
    if (-not (Test-Path $path)) { return $path }
    $dir = Split-Path $path
    $name = [System.IO.Path]::GetFileNameWithoutExtension($path)
    $ext = [System.IO.Path]::GetExtension($path)
    $count = 1
    do {
        $newPath = Join-Path $dir "${name}_${count}${ext}"
        $count++
    } while (Test-Path $newPath)
    return $newPath
}

# Recursively find .md files
# Exclude node_modules, .git, .next, dist, and the target docs/archive folder itself
Get-ChildItem -Path $sourceDir -Recurse -Filter "*.md" -File -ErrorAction SilentlyContinue | ForEach-Object {
    $file = $_
    
    # Skip excluded directories
    if ($file.FullName -match "\\node_modules\\" -or 
        $file.FullName -match "\\\.git\\" -or 
        $file.FullName -match "\\\.next\\" -or 
        $file.FullName -match "\\dist\\" -or
        $file.FullName -match "\\\.agents\\workflow\\" -or
        $file.FullName.StartsWith($archiveDir)) {
        return
    }

    # Skip the script itself if it were md (it's ps1) but good practice.
    # Also skip files ALREADY in simple docs/ folder if they are recent (no move needed)
    # But if they are old in docs/, they move to archive.
    
    # Strategy: Categorize by Name PATTERN mostly.
    # We want to clear the root docs/ folder of clutter.

    $category = "General"
    $shouldMove = $true
    
    if ($file.Name -match "_AR\.md$") { $category = "Reports" }
    elseif ($file.Name -match "^TASK_.*\.md$") { $category = "Tasks" }
    elseif ($file.Name -match "^CHECKPOINT_.*\.md$") { $category = "Reports" }
    elseif ($file.Name -match "shift|money|expense|tax|financial") { $category = "Financials" }
    elseif ($file.Name -match "stock|product|item|inventory|warehouse") { $category = "Inventory" }
    elseif ($file.Name -match "user|employee|auth|role|task|permission") { $category = "HR" }
    elseif ($file.Name -match "api|schema|database|worker|d1|kv") { $category = "Tech" }
    elseif ($file.Name -match "BUSINESS_LOGIC|IMPLEMENTATION|MIGRATION") { $category = "Tech" }
    else {
        # If it doesn't match a category, AND it's recent, keep it in root.
        # If it's old (but we know timestamps are reset), we might keep it.
        # Let's keep unmatched files in root for safety.
        $shouldMove = $false
        if ($file.Name -match "readme|guide|manual") { $category = "General"; $shouldMove = $true }
    }
    
    # EXCEPTION: Always keep these in root
    if ($file.Name -in @("SCHEMA_OVERVIEW.md", "README.md", "RECOVERY_SUMMARY.md", "PROJECT_MASTER_PLAN.md")) {
        $shouldMove = $false
    }

    if ($shouldMove) {
        $currentDestDir = Join-Path $archiveDir $category
        if (-not (Test-Path $currentDestDir)) { New-Item -ItemType Directory -Force -Path $currentDestDir | Out-Null }
        
        $destPath = Join-Path $currentDestDir $file.Name
        if ($file.FullName -eq $destPath) { return }
        $destPath = Get-UniquePath $destPath
        
        Write-Host "Moving $($file.FullName) -> $destPath"
        Move-Item -Path $file.FullName -Destination $destPath -Force
    }
}

Write-Host "Done organizing documentation."
