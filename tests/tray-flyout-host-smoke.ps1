param(
    [Parameter(Mandatory = $true)]
    [string]$AssemblyPath,
    [string]$OutputRoot = "D:\CodexBuildData\SmartBackgroundNap\tray-flyout-host-smoke"
)

$ErrorActionPreference = "Stop"
$repoRoot = Split-Path -Parent $PSScriptRoot
$dotnet = Join-Path $repoRoot ".dotnet-sdk\dotnet.exe"
$smokeProject = Join-Path $PSScriptRoot "TrayFlyoutHostSmoke\TrayFlyoutHostSmoke.csproj"
$AssemblyPath = [IO.Path]::GetFullPath($AssemblyPath)
$OutputRoot = [IO.Path]::GetFullPath($OutputRoot)
$resultPath = Join-Path $OutputRoot "tray-flyout-host-smoke.json"
$objPath = Join-Path $OutputRoot "obj\"
$binPath = Join-Path $OutputRoot "bin\"

if (-not (Test-Path -LiteralPath $dotnet)) { throw "Bundled .NET SDK not found: $dotnet" }
if (-not (Test-Path -LiteralPath $AssemblyPath)) { throw "SmartBackgroundNap assembly not found: $AssemblyPath" }

New-Item -ItemType Directory -Path $OutputRoot -Force | Out-Null
& $dotnet build $smokeProject --configuration Release --nologo --verbosity minimal "-p:BaseIntermediateOutputPath=$objPath" "-p:BaseOutputPath=$binPath"
if ($LASTEXITCODE -ne 0) { throw "Tray flyout host smoke build failed with exit code $LASTEXITCODE." }

$harness = Get-ChildItem -LiteralPath $binPath -Filter "SmartNapTrayFlyoutHostSmoke.exe" -Recurse -File |
    Select-Object -First 1 -ExpandProperty FullName
if ([string]::IsNullOrWhiteSpace($harness)) { throw "Tray flyout host smoke executable was not produced." }

& $harness $AssemblyPath $resultPath
if ($LASTEXITCODE -ne 0) {
    if (Test-Path -LiteralPath $resultPath) { Get-Content -LiteralPath $resultPath -Raw | Write-Host }
    throw "Tray flyout host smoke failed with exit code $LASTEXITCODE."
}

$result = Get-Content -LiteralPath $resultPath -Raw | ConvertFrom-Json
if (-not $result.Passed) { throw "Tray flyout host smoke did not satisfy its assertions." }

Write-Host "Tray flyout host smoke passed."
Write-Host "Result: $resultPath"
