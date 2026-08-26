param(
    [string]$AssemblyPath = "",
    [string]$OutputRoot = "D:\CodexBuildData\SmartBackgroundNap\window-material-smoke"
)

$ErrorActionPreference = "Stop"
$repoRoot = Split-Path -Parent $PSScriptRoot
$dotnet = Join-Path $repoRoot ".dotnet-sdk\dotnet.exe"
$smokeProject = Join-Path $PSScriptRoot "WindowMaterialSmoke\WindowMaterialSmoke.csproj"

if ([string]::IsNullOrWhiteSpace($AssemblyPath)) {
    $AssemblyPath = Join-Path $repoRoot "bin\Release\net9.0-windows\win-x64\SmartBackgroundNap.dll"
}

$AssemblyPath = [IO.Path]::GetFullPath($AssemblyPath)
$OutputRoot = [IO.Path]::GetFullPath($OutputRoot)
$resultPath = Join-Path $OutputRoot "window-material-smoke.json"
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
if ($LASTEXITCODE -ne 0) { throw "Window material smoke harness build failed with exit code $LASTEXITCODE." }

$harness = Get-ChildItem -LiteralPath $binPath -Filter "SmartNapWindowMaterialSmoke.exe" -Recurse -File |
    Select-Object -First 1 -ExpandProperty FullName
if ([string]::IsNullOrWhiteSpace($harness)) {
    throw "Window material smoke harness executable was not produced."
}

& $harness $AssemblyPath $OutputRoot $resultPath
if ($LASTEXITCODE -ne 0) {
    if (Test-Path -LiteralPath $resultPath) { Get-Content -LiteralPath $resultPath -Raw | Write-Host }
    throw "Window material runtime smoke failed with exit code $LASTEXITCODE."
}

$result = Get-Content -LiteralPath $resultPath -Raw | ConvertFrom-Json
if (-not $result.Passed) { throw "Window material runtime smoke did not satisfy its assertions." }

Write-Host "Window material runtime smoke passed."
Write-Host "Result: $resultPath"
