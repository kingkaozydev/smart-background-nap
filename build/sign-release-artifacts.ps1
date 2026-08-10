param(
    [Parameter(Mandatory = $true)]
    [string[]]$ArtifactPath,

    [string]$SignToolPath = $env:SMART_NAP_SIGNTOOL,
    [string]$CertificateThumbprint = $env:SMART_NAP_SIGN_CERT_THUMBPRINT,
    [string]$CertificatePath = $env:SMART_NAP_SIGN_CERT_PATH,
    [string]$CertificatePassword = $env:SMART_NAP_SIGN_CERT_PASSWORD,
    [string]$TimestampUrl = $(if ($env:SMART_NAP_TIMESTAMP_URL) { $env:SMART_NAP_TIMESTAMP_URL } else { "http://timestamp.digicert.com" }),
    [string]$PublisherSubject = $env:SMART_NAP_SIGN_PUBLISHER_SUBJECT
)

$ErrorActionPreference = "Stop"

function Find-SignTool {
    param([string]$ExplicitPath)

    if ($ExplicitPath -and (Test-Path -LiteralPath $ExplicitPath)) {
        return (Resolve-Path -LiteralPath $ExplicitPath).Path
    }

    $cmd = Get-Command signtool.exe -ErrorAction SilentlyContinue
    if ($cmd) { return $cmd.Source }

    $kitRoots = @(
        "${env:ProgramFiles(x86)}\Windows Kits\10\bin",
        "$env:ProgramFiles\Windows Kits\10\bin"
    )

    foreach ($root in $kitRoots) {
        if (-not $root -or -not (Test-Path -LiteralPath $root)) { continue }
        $candidate = Get-ChildItem -LiteralPath $root -Recurse -Filter signtool.exe -ErrorAction SilentlyContinue |
            Where-Object { $_.FullName -match "\\x64\\signtool\.exe$" } |
            Sort-Object FullName -Descending |
            Select-Object -First 1
        if ($candidate) { return $candidate.FullName }
    }

    return $null
}

function Assert-ValidSignature {
    param(
        [string]$Path,
        [string]$ExpectedPublisherSubject
    )

    $signature = Get-AuthenticodeSignature -LiteralPath $Path
    if ($signature.Status -ne "Valid") {
        throw "Invalid Authenticode signature for $Path. Status: $($signature.Status)"
    }
    if ($ExpectedPublisherSubject -and
        (!$signature.SignerCertificate -or $signature.SignerCertificate.Subject -notlike "*$ExpectedPublisherSubject*")) {
        throw "Unexpected publisher for $Path. Subject: $($signature.SignerCertificate.Subject)"
    }
}

$signTool = Find-SignTool -ExplicitPath $SignToolPath
if (-not $signTool) {
    throw "signtool.exe was not found. Install Windows SDK or set SMART_NAP_SIGNTOOL."
}

if (-not $CertificateThumbprint -and -not $CertificatePath) {
    throw "No signing certificate configured. Set SMART_NAP_SIGN_CERT_THUMBPRINT or SMART_NAP_SIGN_CERT_PATH."
}

$resolvedArtifacts = @()
foreach ($path in $ArtifactPath) {
    $resolvedArtifacts += @(Resolve-Path -LiteralPath $path -ErrorAction Stop | ForEach-Object { $_.Path })
}

foreach ($artifact in $resolvedArtifacts) {
    $signArgs = @("sign", "/fd", "SHA256", "/tr", $TimestampUrl, "/td", "SHA256")
    if ($CertificateThumbprint) {
        $signArgs += @("/sha1", $CertificateThumbprint)
    } else {
        $signArgs += @("/f", $CertificatePath)
        if ($CertificatePassword) { $signArgs += @("/p", $CertificatePassword) }
    }
    $signArgs += $artifact

    & $signTool @signArgs
    if ($LASTEXITCODE -ne 0) {
        throw "signtool sign failed for $artifact with exit code $LASTEXITCODE"
    }

    & $signTool verify /pa $artifact
    if ($LASTEXITCODE -ne 0) {
        throw "signtool verify failed for $artifact with exit code $LASTEXITCODE"
    }

    Assert-ValidSignature -Path $artifact -ExpectedPublisherSubject $PublisherSubject
}

$resolvedArtifacts
