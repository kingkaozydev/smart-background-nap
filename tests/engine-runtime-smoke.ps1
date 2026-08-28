param(
    [string]$RuntimePath = (Join-Path $PSScriptRoot "..\src\runtime\background-nap.ps1"),
    [string]$BrowserRuntimePath = (Join-Path $PSScriptRoot "..\src\runtime\browser-nap.ps1"),
    [string]$ConfigPath = (Join-Path $PSScriptRoot "..\src\runtime\game-session.config.json")
)

$ErrorActionPreference = "Stop"
$windowsPowerShell = Join-Path $env:SystemRoot "System32\WindowsPowerShell\v1.0\powershell.exe"
if (-not (Test-Path -LiteralPath $windowsPowerShell)) { throw "Windows PowerShell was not found." }

$tempRoot = Join-Path ([System.IO.Path]::GetTempPath()) ("smart-nap-engine-smoke-" + [Guid]::NewGuid().ToString("N"))
try {
    New-Item -ItemType Directory -Path $tempRoot -Force | Out-Null
    $mainCopy = Join-Path $tempRoot "background-nap.ps1"
    $browserCopy = Join-Path $tempRoot "browser-nap.ps1"
    $configCopy = Join-Path $tempRoot "game-session.config.json"
    Copy-Item -LiteralPath (Resolve-Path -LiteralPath $RuntimePath) -Destination $mainCopy
    Copy-Item -LiteralPath (Resolve-Path -LiteralPath $BrowserRuntimePath) -Destination $browserCopy
    Copy-Item -LiteralPath (Resolve-Path -LiteralPath $ConfigPath) -Destination $configCopy

    $rotationHarness = Join-Path $tempRoot "operational-log-rotation-smoke.ps1"
    @'
param([string]$RuntimePath, [string]$LogPath)
$ErrorActionPreference = "Stop"
$tokens = $null
$errors = $null
$ast = [System.Management.Automation.Language.Parser]::ParseFile($RuntimePath, [ref]$tokens, [ref]$errors)
if ($errors.Count -gt 0) { throw ($errors | Out-String) }
$wanted = @("Limit-OperationalLogFileUnderLock", "Rotate-OperationalLogUnderLock")
foreach ($name in $wanted) {
    $definition = $ast.FindAll({
        param($node)
        $node -is [System.Management.Automation.Language.FunctionDefinitionAst] -and $node.Name -eq $name
    }, $true) | Select-Object -First 1
    if (-not $definition) { throw "Missing runtime function: $name" }
    Invoke-Expression $definition.Extent.Text
}
$script:LogPath = $LogPath
$script:operationalLogMaxBytes = 8MB
$script:operationalLogArchiveCount = 3
[System.IO.Directory]::CreateDirectory([System.IO.Path]::GetDirectoryName($LogPath)) | Out-Null
$oversized = [System.Array]::CreateInstance([byte], [int]((8MB) + 4096))
[System.IO.File]::WriteAllBytes($LogPath + ".1", $oversized)
[System.IO.File]::WriteAllText($LogPath, "active")
Rotate-OperationalLogUnderLock
if ((New-Object System.IO.FileInfo($LogPath + ".1")).Length -gt 8MB) { throw "Legacy archive was not capped." }
if ([System.IO.File]::ReadAllText($LogPath) -ne "active") { throw "Active log changed while capping a legacy archive." }
$artifacts = @(Get-ChildItem -LiteralPath ([System.IO.Path]::GetDirectoryName($LogPath)) -File | Where-Object { $_.Name -match '\.(tmp|replace)-|\.lock$' })
if ($artifacts.Count -gt 0) { throw "Log rotation left temporary artifacts: $($artifacts.Name -join ', ')" }
'@ | Set-Content -LiteralPath $rotationHarness -Encoding UTF8

    $rotationLog = Join-Path $tempRoot "rotation\background-nap-auto.log"
    $rotationOutput = & $windowsPowerShell -NoLogo -NoProfile -ExecutionPolicy Bypass -File $rotationHarness -RuntimePath $mainCopy -LogPath $rotationLog 2>&1
    if ($LASTEXITCODE -ne 0) { throw "Operational log rotation smoke failed: $($rotationOutput | Out-String)" }

    $statusOutput = & $windowsPowerShell -NoLogo -NoProfile -ExecutionPolicy Bypass -File $mainCopy -Action Status -Quiet 2>&1
    if ($LASTEXITCODE -ne 0) { throw "Main Status failed: $($statusOutput | Out-String)" }
    if (Test-Path -LiteralPath (Join-Path $tempRoot "outputs")) { throw "Status created an output directory." }

    $browserOutput = & $windowsPowerShell -NoLogo -NoProfile -ExecutionPolicy Bypass -File $browserCopy -Action Status -Quiet 2>&1
    if ($LASTEXITCODE -ne 0) { throw "Browser Status failed: $($browserOutput | Out-String)" }
    if (Test-Path -LiteralPath (Join-Path $tempRoot "outputs")) { throw "Browser Status created an output directory." }

    $previewOutput = & $windowsPowerShell -NoLogo -NoProfile -ExecutionPolicy Bypass -File $mainCopy -Action Apply -Preview -StateMode None -Quiet 2>&1
    if ($LASTEXITCODE -ne 0) { throw "Preview failed: $($previewOutput | Out-String)" }

    $outputDir = Join-Path $tempRoot "outputs"
    $files = @(Get-ChildItem -LiteralPath $outputDir -File -ErrorAction Stop)
    if ($files.Count -ne 1 -or $files[0].Name -ne "background-nap-preview-latest.json") {
        throw "Preview wrote unexpected files: $($files.Name -join ', ')"
    }
    $preview = Get-Content -LiteralPath $files[0].FullName -Raw | ConvertFrom-Json
    if (-not [bool]$preview.Preview) { throw "Preview flag was not persisted." }
    if ($preview.PSObject.Properties.Name -notcontains "Items") { throw "Preview score items are missing." }
    $timestamp = if ($preview.Timestamp -is [DateTime]) {
        [DateTime]$preview.Timestamp
    } else {
        [DateTime]::Parse([string]$preview.Timestamp, $null, [Globalization.DateTimeStyles]::RoundtripKind)
    }
    if ([math]::Abs(((Get-Date).ToUniversalTime() - $timestamp.ToUniversalTime()).TotalMinutes) -gt 5) { throw "Preview timestamp is stale." }

    "engine runtime smoke ok"
}
finally {
    Remove-Item -LiteralPath $tempRoot -Recurse -Force -ErrorAction SilentlyContinue
}
