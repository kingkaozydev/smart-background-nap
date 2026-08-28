param(
    [Parameter(Mandatory = $true)]
    [string]$DotNetPath,
    [Parameter(Mandatory = $true)]
    [string]$AssemblyPath,
    [string]$BuildDataRoot = "D:\CodexBuildData\SmartBackgroundNap"
)

$ErrorActionPreference = "Stop"
$project = Join-Path $PSScriptRoot "EngineIoSmoke\EngineIoSmoke.csproj"
if (-not (Test-Path -LiteralPath $DotNetPath)) { throw "dotnet was not found: $DotNetPath" }
if (-not (Test-Path -LiteralPath $AssemblyPath)) { throw "Smart Nap assembly was not found: $AssemblyPath" }

$testRoot = Join-Path $BuildDataRoot "tests\engine-io-smoke"
$obj = (Join-Path $testRoot "obj") + [System.IO.Path]::DirectorySeparatorChar
$bin = (Join-Path $testRoot "bin") + [System.IO.Path]::DirectorySeparatorChar
$extensions = (Join-Path $testRoot "project-extensions") + [System.IO.Path]::DirectorySeparatorChar
New-Item -ItemType Directory -Path $obj -Force | Out-Null
New-Item -ItemType Directory -Path $bin -Force | Out-Null
New-Item -ItemType Directory -Path $extensions -Force | Out-Null

& $DotNetPath run `
    --project $project `
    --configuration Release `
    --runtime win-x64 `
    --no-launch-profile `
    "-p:BaseIntermediateOutputPath=$obj" `
    "-p:BaseOutputPath=$bin" `
    "-p:MSBuildProjectExtensionsPath=$extensions" `
    -- `
    (Resolve-Path -LiteralPath $AssemblyPath)

if ($LASTEXITCODE -ne 0) { throw "Engine .NET I/O smoke failed with exit code $LASTEXITCODE." }
