$prompt = "Create a file named 'docs/CLI_DEBUG_PROOF.md' with content 'DEBUG SUCCESS'"
$model = "gemini-2.5-pro"

Write-Host "--- DEBUG START ---"
Write-Host "Prompt: $prompt"
Write-Host "Model: $model"

# Attempt 1: Exact syntax from runner.ps1
Write-Host "`n[Test 1] Running exact syntax from runner.ps1:"
try {
    $output = gemini -y -m $model --output-format text -- "$prompt" 2>&1
    Write-Host "Exit Code: $LASTEXITCODE"
    Write-Host "Output: $output"
}
catch {
    Write-Host "Error: $_"
}

# Attempt 2: Without double dash
Write-Host "`n[Test 2] Running without double dash:"
try {
    $output2 = gemini -y -m $model --output-format text "$prompt" 2>&1
    Write-Host "Exit Code: $LASTEXITCODE"
    Write-Host "Output: $output2"
}
catch {
    Write-Host "Error: $_"
}

Write-Host "--- DEBUG END ---"
