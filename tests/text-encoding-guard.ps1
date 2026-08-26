param(
    [string]$SourceRoot = (Join-Path $PSScriptRoot "..\src")
)

$ErrorActionPreference = "Stop"
$resolvedRoot = (Resolve-Path -LiteralPath $SourceRoot).Path
$utf8Strict = [System.Text.UTF8Encoding]::new($false, $true)
$textExtensions = @('.cs', '.css', '.html', '.js', '.mjs', '.json', '.ps1', '.ts', '.tsx', '.xml')
$violations = New-Object System.Collections.Generic.List[string]

$mojibakePatterns = @(
    [regex]::new('\u00C3[\u0080-\u00BF]'),
    [regex]::new('\u00C2[\u0080-\u00BF]'),
    [regex]::new('\u00D0[\u0080-\u00BF]'),
    [regex]::new('\u00D1[\u0080-\u00BF]'),
    [regex]::new('\u00E2(?:\u20AC|\u2122|\u0153|\u201C|\u201D|\u2013|\u2014|\u2026)')
)

foreach ($file in (Get-ChildItem -LiteralPath $resolvedRoot -Recurse -File)) {
    if ($textExtensions -notcontains $file.Extension) {
        continue
    }

    if ($file.FullName -match '\\node_modules\\|\\dist\\|\\bin\\|\\obj\\') {
        continue
    }

    try {
        $text = [System.IO.File]::ReadAllText($file.FullName, $utf8Strict)
    }
    catch {
        $violations.Add("$($file.FullName): invalid UTF-8 ($($_.Exception.Message))")
        continue
    }

    if ($text.IndexOf([char]0) -ge 0) {
        $violations.Add("$($file.FullName): contains NUL bytes")
    }

    if ($text.IndexOf([char]0xFFFD) -ge 0) {
        $violations.Add("$($file.FullName): contains the Unicode replacement character")
    }

    foreach ($pattern in $mojibakePatterns) {
        $match = $pattern.Match($text)
        if (-not $match.Success) {
            continue
        }

        $line = 1 + ([regex]::Matches($text.Substring(0, $match.Index), "`n")).Count
        $escapedValue = ($match.Value.ToCharArray() | ForEach-Object { 'U+{0:X4}' -f [int]$_ }) -join ' '
        $violations.Add("$($file.FullName):$line contains likely mojibake ($escapedValue)")
        break
    }
}

if ($violations.Count -gt 0) {
    throw "Text encoding guard failed:`n - $($violations -join "`n - ")"
}

Write-Host "text encoding guard ok"
