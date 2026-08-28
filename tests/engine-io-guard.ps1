param(
    [string]$MainSourcePath = (Join-Path $PSScriptRoot "..\src\SmartBackgroundNap.cs"),
    [string]$RuntimePath = (Join-Path $PSScriptRoot "..\src\runtime\background-nap.ps1"),
    [string]$BrowserRuntimePath = (Join-Path $PSScriptRoot "..\src\runtime\browser-nap.ps1")
)

$ErrorActionPreference = "Stop"
$mainSource = Get-Content -LiteralPath (Resolve-Path -LiteralPath $MainSourcePath) -Raw
$runtimeSource = Get-Content -LiteralPath (Resolve-Path -LiteralPath $RuntimePath) -Raw
$browserSource = Get-Content -LiteralPath (Resolve-Path -LiteralPath $BrowserRuntimePath) -Raw

function Assert-TextContains {
    param([string]$Text, [string]$Needle, [string]$Message)
    if ($Text.IndexOf($Needle, [System.StringComparison]::Ordinal) -lt 0) { throw $Message }
}

function Assert-TextNotContains {
    param([string]$Text, [string]$Needle, [string]$Message)
    if ($Text.IndexOf($Needle, [System.StringComparison]::Ordinal) -ge 0) { throw $Message }
}

function Get-FunctionBlock {
    param([string]$Text, [string]$Name)
    $match = [regex]::Match($Text, "function\s+$([regex]::Escape($Name))\s*\{")
    if (-not $match.Success) { throw "Missing function: $Name" }
    $braceStart = $Text.IndexOf("{", $match.Index)
    $depth = 0
    for ($i = $braceStart; $i -lt $Text.Length; $i++) {
        if ($Text[$i] -eq "{") { $depth++ }
        elseif ($Text[$i] -eq "}") {
            $depth--
            if ($depth -eq 0) { return $Text.Substring($match.Index, $i - $match.Index + 1) }
        }
    }
    throw "Unclosed function: $Name"
}

[scriptblock]::Create($runtimeSource) | Out-Null
[scriptblock]::Create($browserSource) | Out-Null

foreach ($needle in @(
    "AcquireExclusiveFileLock",
    "AtomicWriteAllBytes",
    "AtomicWriteTransientJsonMap",
    "CleanupStaleAtomicArtifacts",
    "ReadAllTextShared",
    "ReadTailLines",
    "RotateOperationalLogUnderLock",
    "GetProcessParentIdMapForWake",
    "Interlocked.CompareExchange(ref reactiveApplyGate",
    "using (Process process = Process.GetProcessById(pid))"
)) {
    Assert-TextContains $mainSource $needle "The .NET motor is missing the reliability guard: $needle"
}

foreach ($forbidden in @(
    "File.AppendAllText",
    "File.ReadAllLines",
    'File.Copy(path, path + ".lastgood", true)',
    "File.WriteAllBytes(targetPath, bytes)"
)) {
    Assert-TextNotContains $mainSource $forbidden "A legacy .NET I/O path returned: $forbidden"
}

foreach ($needle in @(
    '$script:readOnlyPassActive = ($Action -eq "Status" -or [bool]$Preview)',
    "Enter-ExclusiveFileLock",
    "Write-AtomicUtf8Text",
    "Write-OperationalLogLine",
    "Test-StateProcessIdentity",
    "Test-LiveForegroundProtected",
    "previewOutputWriteActive",
    "background-nap-engine-pass"
)) {
    Assert-TextContains $runtimeSource $needle "The PowerShell motor is missing the reliability guard: $needle"
}

foreach ($forbidden in @("Set-Content", "File.AppendAllText", "File.ReadAllLines")) {
    Assert-TextNotContains $runtimeSource $forbidden "A legacy PowerShell I/O path returned: $forbidden"
}

$scoreBlock = Get-FunctionBlock $runtimeSource "Write-NapScore"
Assert-TextContains $scoreBlock '$score = [pscustomobject]@{' "Write-NapScore must retain its score object before writing it."
Assert-TextContains $scoreBlock 'Write-StateObject -Path $Path' "Write-NapScore must use the atomic state writer."

$groupBlock = Get-FunctionBlock $runtimeSource "Convert-NapResultGroupToScoreItem"
Assert-TextNotContains $groupBlock '$score = [pscustomobject]@{' "Score item conversion must return its object to the pipeline."

$rowsBlock = Get-FunctionBlock $runtimeSource "Get-BackgroundProcessRows"
foreach ($needle in @(
    '-not $script:readOnlyPassActive -and $foregroundSwitchAccelerator',
    '-not $script:readOnlyPassActive -and $smartAutoProtect',
    '-not $script:readOnlyPassActive -and $path -and $smartBurstWatcher'
)) {
    Assert-TextContains $rowsBlock $needle "Read-only analysis can still mutate observations: $needle"
}

foreach ($needle in @(
    "Write-BrowserAtomicJson",
    "Read-BrowserStateJson",
    "Test-BrowserProcessIdentity",
    "Get-BrowserForegroundProtectedPids",
    "Restore-BrowserRuntimeState",
    "background-nap-engine-pass",
    'Status = "IdentityMismatch"'
)) {
    Assert-TextContains $browserSource $needle "Browser Nap is missing the reliability guard: $needle"
}

foreach ($forbidden in @("Set-Content", 'Get-Content -LiteralPath $StatePath -Raw')) {
    Assert-TextNotContains $browserSource $forbidden "A legacy Browser Nap state path returned: $forbidden"
}

"engine io guard ok"
