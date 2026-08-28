param(
    [string]$Configuration = "Release",
    [string]$DotNetPath,
    [string]$BuildDataRoot,
    [switch]$NoRootCopy,
    [switch]$SignArtifacts,
    [string]$SignToolPath,
    [string]$SigningCertificateThumbprint,
    [string]$SigningCertificatePath,
    [string]$SigningCertificatePassword,
    [string]$TimestampUrl,
    [switch]$SkipFrontendBuild
)

$ErrorActionPreference = "Stop"

$projectRoot = $PSScriptRoot
if ((Split-Path -Leaf $PSScriptRoot) -ieq "build") {
    $projectRoot = Split-Path -Parent $PSScriptRoot
}

$projectFile = Join-Path $projectRoot "SmartBackgroundNap.csproj"
if (-not (Test-Path -LiteralPath $projectFile)) {
    throw "Project file not found: $projectFile"
}

function Resolve-BuildDataRoot {
    param(
        [string]$ProjectRoot,
        [string]$ExplicitRoot
    )

    if (-not [string]::IsNullOrWhiteSpace($ExplicitRoot)) {
        return $ExplicitRoot
    }
    if (-not [string]::IsNullOrWhiteSpace($env:SMART_NAP_BUILD_DATA_ROOT)) {
        return $env:SMART_NAP_BUILD_DATA_ROOT
    }
    if (-not [string]::IsNullOrWhiteSpace($env:CODEX_BUILD_DATA_ROOT)) {
        return (Join-Path $env:CODEX_BUILD_DATA_ROOT "SmartBackgroundNap")
    }
    if (Test-Path -LiteralPath "D:\") {
        return "D:\CodexBuildData\SmartBackgroundNap"
    }

    return (Join-Path $ProjectRoot ".build-data")
}

function Add-TrailingDirectorySeparator {
    param([string]$Path)

    if ($Path.EndsWith([System.IO.Path]::DirectorySeparatorChar) -or
        $Path.EndsWith([System.IO.Path]::AltDirectorySeparatorChar)) {
        return $Path
    }

    return $Path + [System.IO.Path]::DirectorySeparatorChar
}

$buildDataRoot = [System.IO.Path]::GetFullPath((Resolve-BuildDataRoot -ProjectRoot $projectRoot -ExplicitRoot $BuildDataRoot))
$env:SMART_NAP_BUILD_DATA_ROOT = $buildDataRoot
$env:DOTNET_CLI_HOME = Join-Path $buildDataRoot "dotnet-home"
$env:DOTNET_SKIP_FIRST_TIME_EXPERIENCE = "1"
$env:DOTNET_CLI_TELEMETRY_OPTOUT = "1"
$env:DOTNET_NOLOGO = "1"
$env:DOTNET_GENERATE_ASPNET_CERTIFICATE = "false"
$env:NUGET_PACKAGES = Join-Path $buildDataRoot "nuget\packages"
$env:APPDATA = Join-Path $buildDataRoot "appdata\Roaming"
$env:LOCALAPPDATA = Join-Path $buildDataRoot "appdata\Local"
$msbuildRoot = Join-Path $buildDataRoot "msbuild"
$baseIntermediateOutputPath = Add-TrailingDirectorySeparator (Join-Path $msbuildRoot "obj")
$baseOutputPath = Add-TrailingDirectorySeparator (Join-Path $msbuildRoot "bin")
$projectExtensionsPath = Add-TrailingDirectorySeparator (Join-Path $msbuildRoot "project-extensions")
New-Item -ItemType Directory -Path $buildDataRoot -Force | Out-Null
New-Item -ItemType Directory -Path $env:DOTNET_CLI_HOME -Force | Out-Null
New-Item -ItemType Directory -Path $env:NUGET_PACKAGES -Force | Out-Null
New-Item -ItemType Directory -Path $env:APPDATA -Force | Out-Null
New-Item -ItemType Directory -Path $env:LOCALAPPDATA -Force | Out-Null
New-Item -ItemType Directory -Path $baseIntermediateOutputPath -Force | Out-Null
New-Item -ItemType Directory -Path $baseOutputPath -Force | Out-Null
New-Item -ItemType Directory -Path $projectExtensionsPath -Force | Out-Null

function Find-DotNet {
    $candidates = @()
    if ($DotNetPath) { $candidates += $DotNetPath }
    if ($env:SMART_NAP_DOTNET) { $candidates += $env:SMART_NAP_DOTNET }
    $candidates += (Join-Path $buildDataRoot "dotnet-sdk\dotnet.exe")
    $candidates += (Join-Path $projectRoot ".dotnet-sdk\dotnet.exe")

    $cmd = Get-Command dotnet.exe -ErrorAction SilentlyContinue
    if ($cmd) { $candidates += $cmd.Source }

    foreach ($candidate in $candidates) {
        if (-not $candidate) { continue }
        if (-not (Test-Path -LiteralPath $candidate)) { continue }

        $sdks = & $candidate --list-sdks 2>$null
        if ($LASTEXITCODE -ne 0) { continue }
        if ($sdks | Select-String -Pattern "^9\.") {
            return $candidate
        }
    }

    return $null
}

function Find-Node {
    $candidates = @()
    if ($env:SMART_NAP_NODE) { $candidates += $env:SMART_NAP_NODE }
    $candidates += (Join-Path $projectRoot "tools\node\node.exe")
    $candidates += (Join-Path $env:USERPROFILE ".cache\codex-runtimes\codex-primary-runtime\dependencies\node\bin\node.exe")

    $cmd = Get-Command node.exe -ErrorAction SilentlyContinue
    if ($cmd) { $candidates += $cmd.Source }

    foreach ($candidate in $candidates) {
        if (-not $candidate) { continue }
        if (Test-Path -LiteralPath $candidate) { return $candidate }
    }

    return $null
}

function Invoke-FrontendStep {
    param(
        [string]$NodePath,
        [string]$ScriptPath,
        [string[]]$Arguments = @()
    )

    & $NodePath $ScriptPath @Arguments
    if ($LASTEXITCODE -ne 0) {
        throw "Frontend step failed with exit code $LASTEXITCODE`: $ScriptPath"
    }
}

$dotnet = Find-DotNet
if (-not $dotnet) {
    throw "A .NET 9 SDK was not found. Install the SDK or run build\install-dotnet9-sdk.ps1 first."
}

foreach ($engineGuard in @(
    (Join-Path $projectRoot "tests\engine-regression-guard.ps1"),
    (Join-Path $projectRoot "tests\engine-io-guard.ps1"),
    (Join-Path $projectRoot "tests\engine-runtime-smoke.ps1")
)) {
    if (-not (Test-Path -LiteralPath $engineGuard)) {
        throw "Engine guard was not found: $engineGuard"
    }
    & $engineGuard
    if ($LASTEXITCODE -ne 0) {
        throw "Engine guard failed with exit code $LASTEXITCODE`: $engineGuard"
    }
}

$trayMenuGuard = Join-Path $projectRoot "tests\tray-menu-guard.ps1"
if (-not (Test-Path -LiteralPath $trayMenuGuard)) {
    throw "Tray menu guard was not found: $trayMenuGuard"
}
& $trayMenuGuard
if ($LASTEXITCODE -ne 0) {
    throw "Tray menu guard failed with exit code $LASTEXITCODE."
}

$frontendIndex = Join-Path $projectRoot "build\frontend\index.html"
if (-not $SkipFrontendBuild) {
    $node = Find-Node
    if (-not $node) {
        throw "Node.js was not found. Install dependencies and set SMART_NAP_NODE before publishing the modern frontend."
    }

    $typescript = Join-Path $projectRoot "node_modules\typescript\bin\tsc"
    $vite = Join-Path $projectRoot "node_modules\vite\bin\vite.js"
    foreach ($required in @($typescript, $vite)) {
        if (-not (Test-Path -LiteralPath $required)) {
            throw "Frontend dependency is missing: $required. Run npm install before publishing."
        }
    }

    Push-Location $projectRoot
    try {
        & (Join-Path $projectRoot "tests\text-encoding-guard.ps1")
        if ($LASTEXITCODE -ne 0) {
            throw "Text encoding guard failed with exit code $LASTEXITCODE."
        }
        Invoke-FrontendStep -NodePath $node -ScriptPath (Join-Path $projectRoot "site\scripts\generate-frontend-contract.mjs") -Arguments @("--check")
        Invoke-FrontendStep -NodePath $node -ScriptPath $typescript -Arguments @("--project", ".\src\frontend\tsconfig.json", "--noEmit")
        Invoke-FrontendStep -NodePath $node -ScriptPath (Join-Path $projectRoot "tests\frontend-contract.mjs")
        Invoke-FrontendStep -NodePath $node -ScriptPath (Join-Path $projectRoot "tests\frontend-theme-contrast.mjs")
        Invoke-FrontendStep -NodePath $node -ScriptPath (Join-Path $projectRoot "tests\topbar-input-guard.mjs")
        Invoke-FrontendStep -NodePath $node -ScriptPath $vite -Arguments @("build", "--config", ".\src\frontend\vite.config.ts")
        Invoke-FrontendStep -NodePath $node -ScriptPath (Join-Path $projectRoot "tests\frontend-package-guard.mjs")
        Invoke-FrontendStep -NodePath $node -ScriptPath (Join-Path $projectRoot "tests\frontend-visual-guard.mjs")
    }
    finally {
        Pop-Location
    }
}

if (-not (Test-Path -LiteralPath $frontendIndex)) {
    throw "Modern frontend artifact was not generated: $frontendIndex"
}

$publishDir = Join-Path $buildDataRoot "publish\net9-single"
New-Item -ItemType Directory -Path $publishDir -Force | Out-Null

& $dotnet publish $projectFile `
    --nologo `
    --configuration $Configuration `
    --runtime win-x64 `
    --self-contained false `
    -p:PublishSingleFile=true `
    -p:IncludeNativeLibrariesForSelfExtract=true `
    -p:EnableCompressionInSingleFile=false `
    -p:DebugType=none `
    -p:DebugSymbols=false `
    "-p:BaseIntermediateOutputPath=$baseIntermediateOutputPath" `
    "-p:BaseOutputPath=$baseOutputPath" `
    "-p:MSBuildProjectExtensionsPath=$projectExtensionsPath" `
    "-p:RestorePackagesPath=$env:NUGET_PACKAGES" `
    -o $publishDir

if ($LASTEXITCODE -ne 0) {
    throw "dotnet publish failed with exit code $LASTEXITCODE"
}

$publishedExe = Join-Path $publishDir "SmartBackgroundNap.exe"
if (-not (Test-Path -LiteralPath $publishedExe)) {
    throw "Published EXE not found: $publishedExe"
}

$builtAssembly = Join-Path $baseOutputPath (Join-Path $Configuration "net9.0-windows\win-x64\SmartBackgroundNap.dll")
if (-not (Test-Path -LiteralPath $builtAssembly)) {
    $builtAssembly = Get-ChildItem -LiteralPath $baseOutputPath -Filter "SmartBackgroundNap.dll" -File -Recurse -ErrorAction SilentlyContinue |
        Sort-Object LastWriteTimeUtc -Descending |
        Select-Object -First 1 -ExpandProperty FullName
}
if (-not $builtAssembly -or -not (Test-Path -LiteralPath $builtAssembly)) {
    throw "Published Smart Nap assembly was not found for the engine I/O smoke test."
}
$engineIoSmoke = Join-Path $projectRoot "tests\engine-io-smoke.ps1"
& $engineIoSmoke -DotNetPath $dotnet -AssemblyPath $builtAssembly -BuildDataRoot $buildDataRoot
if ($LASTEXITCODE -ne 0) {
    throw "Engine .NET I/O smoke failed with exit code $LASTEXITCODE."
}

$signingRequested = $SignArtifacts -or $env:SMART_NAP_SIGN_ARTIFACTS -eq "1"
if ($signingRequested) {
    $signScript = Join-Path $PSScriptRoot "sign-release-artifacts.ps1"
    if (-not (Test-Path -LiteralPath $signScript)) {
        throw "Signing script not found: $signScript"
    }
    $signArgs = @{
        ArtifactPath = @($publishedExe)
    }
    if ($SignToolPath) { $signArgs.SignToolPath = $SignToolPath }
    if ($SigningCertificateThumbprint) { $signArgs.CertificateThumbprint = $SigningCertificateThumbprint }
    if ($SigningCertificatePath) { $signArgs.CertificatePath = $SigningCertificatePath }
    if ($SigningCertificatePassword) { $signArgs.CertificatePassword = $SigningCertificatePassword }
    if ($TimestampUrl) { $signArgs.TimestampUrl = $TimestampUrl }
    & $signScript @signArgs | Out-Null
}

$rootExe = Join-Path $projectRoot "SmartBackgroundNap.exe"
if (-not $NoRootCopy) {
    Copy-Item -LiteralPath $publishedExe -Destination $rootExe -Force
}

$manifestPath = Join-Path $publishDir "SmartBackgroundNap.release-manifest.json"
$manifestScript = Join-Path $PSScriptRoot "new-release-manifest.ps1"
if (Test-Path -LiteralPath $manifestScript) {
    & $manifestScript -ArtifactPath @($publishedExe) -OutputPath $manifestPath -ProductVersion (Select-String -Path (Join-Path $projectRoot "src\SmartBackgroundNap.cs") -Pattern 'private const string AppVersion = "([^"]+)"' | ForEach-Object { $_.Matches[0].Groups[1].Value } | Select-Object -First 1) | Out-Null
}

$signature = Get-AuthenticodeSignature -LiteralPath $publishedExe
[pscustomobject]@{
    Target = "net9.0-windows"
    DotNet = $dotnet
    BuildDataRoot = $buildDataRoot
    PublishedExe = $publishedExe
    RootExe = if ($NoRootCopy) { "" } else { $rootExe }
    ReleaseManifest = if (Test-Path -LiteralPath $manifestPath) { $manifestPath } else { "" }
    SizeKB = [math]::Round((Get-Item -LiteralPath $publishedExe).Length / 1KB, 1)
    SHA256 = (Get-FileHash -LiteralPath $publishedExe -Algorithm SHA256).Hash
    SignatureStatus = $signature.Status
}
