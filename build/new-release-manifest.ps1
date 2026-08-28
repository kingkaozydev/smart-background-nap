param(
    [Parameter(Mandatory = $true)]
    [string[]]$ArtifactPath,

    [Parameter(Mandatory = $true)]
    [string]$OutputPath,

    [string]$ProductName = "Smart Nap",
    [string]$ProductVersion = ""
)

$ErrorActionPreference = "Stop"

function Get-FileSignatureInfo {
    param([string]$Path)

    $signature = Get-AuthenticodeSignature -LiteralPath $Path
    $signer = ""
    $issuer = ""
    $notAfter = ""
    if ($signature.SignerCertificate) {
        $signer = $signature.SignerCertificate.Subject
        $issuer = $signature.SignerCertificate.Issuer
        $notAfter = $signature.SignerCertificate.NotAfter.ToString("o")
    }

    [ordered]@{
        status = [string]$signature.Status
        signer = $signer
        issuer = $issuer
        notAfter = $notAfter
    }
}

$files = @()
foreach ($path in $ArtifactPath) {
    $resolved = Resolve-Path -LiteralPath $path -ErrorAction Stop
    foreach ($item in $resolved) {
        $file = Get-Item -LiteralPath $item.Path -ErrorAction Stop
        if (-not $file.PSIsContainer) {
            $files += [ordered]@{
                name = $file.Name
                path = $file.FullName
                size = $file.Length
                sha256 = (Get-FileHash -LiteralPath $file.FullName -Algorithm SHA256).Hash
                authenticode = Get-FileSignatureInfo -Path $file.FullName
            }
        }
    }
}

$manifest = [ordered]@{
    schema = 1
    product = $ProductName
    version = $ProductVersion
    generatedAtUtc = [DateTime]::UtcNow.ToString("o")
    files = $files
}

$parent = Split-Path -Parent $OutputPath
if ($parent) {
    New-Item -ItemType Directory -Path $parent -Force | Out-Null
}

$json = $manifest | ConvertTo-Json -Depth 8
$utf8NoBom = New-Object System.Text.UTF8Encoding($false)
[System.IO.File]::WriteAllText($OutputPath, $json + [Environment]::NewLine, $utf8NoBom)

Get-Item -LiteralPath $OutputPath
