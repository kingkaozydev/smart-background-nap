param(
    [string]$AssemblyPath = "",
    [string]$OutputRoot = "D:\CodexBuildData\SmartBackgroundNap\tray-flyout-smoke"
)

$ErrorActionPreference = "Stop"
$repoRoot = Split-Path -Parent $PSScriptRoot
$dotnet = Join-Path $repoRoot ".dotnet-sdk\dotnet.exe"
$smokeProject = Join-Path $PSScriptRoot "TrayFlyoutSmoke\TrayFlyoutSmoke.csproj"

if ([string]::IsNullOrWhiteSpace($AssemblyPath)) {
    $AssemblyPath = Join-Path $repoRoot "bin\Release\net9.0-windows\win-x64\SmartBackgroundNap.dll"
}

$AssemblyPath = [IO.Path]::GetFullPath($AssemblyPath)
$OutputRoot = [IO.Path]::GetFullPath($OutputRoot)
$screenshotPath = Join-Path $OutputRoot "tray-flyout-dark-acrylic.png"
$resultPath = Join-Path $OutputRoot "tray-flyout-smoke.json"
$objPath = Join-Path $OutputRoot "obj\"
$binPath = Join-Path $OutputRoot "bin\"

if (-not (Test-Path -LiteralPath $dotnet)) {
    throw "Bundled .NET SDK not found: $dotnet"
}
if (-not (Test-Path -LiteralPath $AssemblyPath)) {
    throw "SmartBackgroundNap assembly not found: $AssemblyPath"
}

New-Item -ItemType Directory -Path $OutputRoot -Force | Out-Null
& $dotnet build $smokeProject --configuration Release --nologo --verbosity minimal "-p:BaseIntermediateOutputPath=$objPath" "-p:BaseOutputPath=$binPath"
if ($LASTEXITCODE -ne 0) { throw "Tray flyout smoke harness build failed with exit code $LASTEXITCODE." }

$harness = Get-ChildItem -LiteralPath $binPath -Filter "SmartNapTrayFlyoutSmoke.exe" -Recurse -File |
    Select-Object -First 1 -ExpandProperty FullName
if ([string]::IsNullOrWhiteSpace($harness)) {
    throw "Tray flyout smoke harness executable was not produced."
}

& $harness $AssemblyPath $screenshotPath $resultPath
if ($LASTEXITCODE -ne 0) {
    if (Test-Path -LiteralPath $resultPath) { Get-Content -LiteralPath $resultPath -Raw | Write-Host }
    throw "Tray flyout runtime smoke failed with exit code $LASTEXITCODE."
}

$result = Get-Content -LiteralPath $resultPath -Raw | ConvertFrom-Json
if (-not $result.Passed) { throw "Tray flyout runtime smoke did not satisfy its assertions." }

Write-Host "Tray flyout runtime smoke passed."
Write-Host "Screenshot: $screenshotPath"
Write-Host "Result: $resultPath"
