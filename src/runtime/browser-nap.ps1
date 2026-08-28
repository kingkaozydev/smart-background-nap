param(
    [ValidateSet("Status", "Apply", "Restore", "Watch")]
    [string]$Action = "Status",

    [string]$ConfigPath = (Join-Path $PSScriptRoot "game-session.config.json"),

    [string]$StatePath,

    [int]$WatchMinutes = 90,

    [int]$IntervalSeconds = 30,

    [switch]$IncludeForeground,

    [switch]$NoTrimWorkingSet,

    [switch]$Quiet
)

$ErrorActionPreference = "Continue"

if (-not (Test-Path -LiteralPath $ConfigPath)) {
    throw "Config not found: $ConfigPath"
}

$config = Get-Content -LiteralPath $ConfigPath -Raw | ConvertFrom-Json
$nap = $config.BrowserNap
if (-not $nap -or -not $nap.Enabled) {
    throw "BrowserNap is disabled or missing in config."
}

$workspace = $PSScriptRoot
$outDir = Join-Path $workspace "outputs"
if ($Action -ne "Status") {
    New-Item -ItemType Directory -Path $outDir -Force | Out-Null
}
$enginePassLockPath = Join-Path $outDir "background-nap-engine-pass"

function Enter-BrowserFileLock {
    param([string]$TargetPath, [int]$TimeoutMs = 30000)

    $lockPath = $TargetPath + ".lock"
    $timer = [System.Diagnostics.Stopwatch]::StartNew()
    do {
        try {
            return New-Object System.IO.FileStream(
                $lockPath,
                [System.IO.FileMode]::OpenOrCreate,
                [System.IO.FileAccess]::ReadWrite,
                [System.IO.FileShare]::None,
                1,
                [System.IO.FileOptions]::DeleteOnClose
            )
        } catch [System.IO.IOException] {
        } catch [System.UnauthorizedAccessException] {
        }
        Start-Sleep -Milliseconds 40
    } while ($timer.ElapsedMilliseconds -lt [math]::Max(1, $TimeoutMs))
    throw "Timed out waiting for the browser worker lock: $TargetPath"
}

function Move-BrowserPreparedFileAtomically {
    param([string]$PreparedPath, [string]$TargetPath, [string]$ReplaceBackupPath)

    $lastError = $null
    for ($attempt = 0; $attempt -lt 8; $attempt++) {
        try {
            if ([System.IO.File]::Exists($ReplaceBackupPath)) { [System.IO.File]::Delete($ReplaceBackupPath) }
            if ([System.IO.File]::Exists($TargetPath)) {
                [System.IO.File]::Replace($PreparedPath, $TargetPath, $ReplaceBackupPath, $true)
            } else {
                [System.IO.File]::Move($PreparedPath, $TargetPath)
            }
            return
        } catch [System.IO.IOException] {
            $lastError = $_.Exception
        } catch [System.UnauthorizedAccessException] {
            $lastError = $_.Exception
        }
        if (-not [System.IO.File]::Exists($PreparedPath) -and [System.IO.File]::Exists($TargetPath)) { return }
        Start-Sleep -Milliseconds (40 * ($attempt + 1))
    }
    if ($lastError) { throw $lastError }
    throw "Could not atomically replace browser state: $TargetPath"
}

function Write-BrowserAtomicJson {
    param([string]$Path, [object]$Value, [int]$Depth = 5)

    $tempPath = $Path + ".tmp-" + [Guid]::NewGuid().ToString("N")
    $replaceBackupPath = $Path + ".replace-" + [Guid]::NewGuid().ToString("N")
    $writeLock = $null
    $stream = $null
    try {
        $writeLock = Enter-BrowserFileLock -TargetPath $Path -TimeoutMs 5000
        $directory = Split-Path -Parent $Path
        $leaf = Split-Path -Leaf $Path
        $cutoffUtc = (Get-Date).ToUniversalTime().AddMinutes(-30)
        foreach ($artifact in @(Get-ChildItem -LiteralPath $directory -File -ErrorAction SilentlyContinue | Where-Object {
            ($_.Name.StartsWith($leaf + ".tmp-", [System.StringComparison]::OrdinalIgnoreCase) -or
             $_.Name.StartsWith($leaf + ".replace-", [System.StringComparison]::OrdinalIgnoreCase)) -and
            $_.LastWriteTimeUtc -lt $cutoffUtc
        })) {
            try { [System.IO.File]::Delete($artifact.FullName) } catch { }
        }
        $encoding = New-Object System.Text.UTF8Encoding($false)
        $json = ($Value | ConvertTo-Json -Depth $Depth) + [Environment]::NewLine
        $payload = $encoding.GetBytes($json)
        $stream = New-Object System.IO.FileStream(
            $tempPath,
            [System.IO.FileMode]::Create,
            [System.IO.FileAccess]::Write,
            [System.IO.FileShare]::Read,
            65536,
            [System.IO.FileOptions]::WriteThrough
        )
        $stream.Write($payload, 0, $payload.Length)
        $stream.Flush($true)
        $stream.Dispose()
        $stream = $null
        Move-BrowserPreparedFileAtomically -PreparedPath $tempPath -TargetPath $Path -ReplaceBackupPath $replaceBackupPath
    } finally {
        if ($stream) { $stream.Dispose() }
        if ($writeLock) { $writeLock.Dispose() }
        try { if ([System.IO.File]::Exists($tempPath)) { [System.IO.File]::Delete($tempPath) } } catch { }
        try { if ([System.IO.File]::Exists($replaceBackupPath)) { [System.IO.File]::Delete($replaceBackupPath) } } catch { }
    }
}

function Read-BrowserStateJson {
    param([string]$Path)

    if (-not (Test-Path -LiteralPath $Path)) { return $null }
    $stream = $null
    $reader = $null
    try {
        $stream = New-Object System.IO.FileStream(
            $Path,
            [System.IO.FileMode]::Open,
            [System.IO.FileAccess]::Read,
            ([System.IO.FileShare]::ReadWrite -bor [System.IO.FileShare]::Delete)
        )
        $reader = New-Object System.IO.StreamReader($stream, (New-Object System.Text.UTF8Encoding($false)), $true)
        $json = $reader.ReadToEnd()
        if ([string]::IsNullOrWhiteSpace($json)) { return $null }
        return ($json | ConvertFrom-Json)
    } catch {
        return $null
    } finally {
        if ($reader) { $reader.Dispose() }
        elseif ($stream) { $stream.Dispose() }
    }
}

$processNames = @($nap.ProcessNames | ForEach-Object { [string]$_ })
$priorityClass = [string]$nap.PriorityClass
$useEcoQos = [bool]$nap.EnableEcoQoS
$ignoreTimerResolution = [bool]$nap.IgnoreTimerResolution
$trimWorkingSet = [bool]$nap.TrimWorkingSetOnce -and -not $NoTrimWorkingSet
$skipForeground = [bool]$nap.SkipForegroundProcess -and -not $IncludeForeground

$memoryPriorityMap = @{
    VeryLow = 1
    Low = 2
    Medium = 3
    BelowNormal = 4
    Normal = 5
}
$memoryPriorityName = [string]$nap.MemoryPriority
if (-not $memoryPriorityMap.ContainsKey($memoryPriorityName)) {
    $memoryPriorityName = "Low"
}
$targetMemoryPriority = [int]$memoryPriorityMap[$memoryPriorityName]
$normalMemoryPriority = [int]$memoryPriorityMap["Normal"]
$targetPriorityClass = [System.Enum]::Parse([System.Diagnostics.ProcessPriorityClass], $priorityClass, $true)

$ioPriorityMap = @{
    VeryLow = 0
    Low = 1
    Normal = 2
    High = 3
}
$ioPriorityName = [string]$nap.IoPriority
if (-not $ioPriorityMap.ContainsKey($ioPriorityName)) {
    $ioPriorityName = "Low"
}
$useIoPriority = [bool]$nap.EnableIoPriority
$targetIoPriority = [int]$ioPriorityMap[$ioPriorityName]
$normalIoPriority = [int]$ioPriorityMap["Normal"]
$ioPriorityNameByValue = @{}
foreach ($key in $ioPriorityMap.Keys) {
    $ioPriorityNameByValue[[int]$ioPriorityMap[$key]] = [string]$key
}

$cs = @"
using System;
using System.Runtime.InteropServices;

public static class BrowserNapNative {
    private const UInt32 PROCESS_SET_INFORMATION = 0x0200;
    private const UInt32 PROCESS_QUERY_INFORMATION = 0x0400;
    private const UInt32 PROCESS_SET_QUOTA = 0x0100;
    private const UInt32 PROCESS_QUERY_LIMITED_INFORMATION = 0x1000;
    private const Int32 ProcessMemoryPriority = 0;
    private const Int32 ProcessPowerThrottling = 4;
    private const Int32 ProcessIoPriority = 33;
    private const UInt32 PROCESS_POWER_THROTTLING_CURRENT_VERSION = 1;
    private const UInt32 PROCESS_POWER_THROTTLING_EXECUTION_SPEED = 0x1;
    private const UInt32 PROCESS_POWER_THROTTLING_IGNORE_TIMER_RESOLUTION = 0x4;

    [StructLayout(LayoutKind.Sequential)]
    private struct MEMORY_PRIORITY_INFORMATION {
        public UInt32 MemoryPriority;
    }

    [StructLayout(LayoutKind.Sequential)]
    private struct PROCESS_POWER_THROTTLING_STATE {
        public UInt32 Version;
        public UInt32 ControlMask;
        public UInt32 StateMask;
    }

    [DllImport("kernel32.dll", SetLastError = true)]
    private static extern IntPtr OpenProcess(UInt32 dwDesiredAccess, bool bInheritHandle, Int32 dwProcessId);

    [DllImport("kernel32.dll", SetLastError = true)]
    private static extern bool CloseHandle(IntPtr hObject);

    [DllImport("kernel32.dll", SetLastError = true)]
    private static extern bool SetProcessInformation(IntPtr hProcess, Int32 processInformationClass, IntPtr processInformation, UInt32 processInformationSize);

    [DllImport("ntdll.dll")]
    private static extern Int32 NtSetInformationProcess(IntPtr ProcessHandle, Int32 ProcessInformationClass, ref UInt32 ProcessInformation, UInt32 ProcessInformationLength);

    [DllImport("ntdll.dll")]
    private static extern Int32 NtQueryInformationProcess(IntPtr ProcessHandle, Int32 ProcessInformationClass, out UInt32 ProcessInformation, UInt32 ProcessInformationLength, out UInt32 ReturnLength);

    [DllImport("psapi.dll", SetLastError = true)]
    private static extern bool EmptyWorkingSet(IntPtr hProcess);

    [DllImport("user32.dll")]
    private static extern IntPtr GetForegroundWindow();

    [DllImport("user32.dll")]
    private static extern UInt32 GetWindowThreadProcessId(IntPtr hWnd, out UInt32 lpdwProcessId);

    public static Int32 GetForegroundPid() {
        UInt32 pid;
        IntPtr hwnd = GetForegroundWindow();
        if (hwnd == IntPtr.Zero) {
            return 0;
        }
        GetWindowThreadProcessId(hwnd, out pid);
        return (Int32)pid;
    }

    public static Int32 SetMemoryPriority(Int32 pid, UInt32 memoryPriority) {
        IntPtr h = OpenProcess(PROCESS_SET_INFORMATION | PROCESS_QUERY_LIMITED_INFORMATION, false, pid);
        if (h == IntPtr.Zero) {
            return Marshal.GetLastWin32Error();
        }

        MEMORY_PRIORITY_INFORMATION info = new MEMORY_PRIORITY_INFORMATION();
        info.MemoryPriority = memoryPriority;
        IntPtr ptr = Marshal.AllocHGlobal(Marshal.SizeOf(typeof(MEMORY_PRIORITY_INFORMATION)));
        try {
            Marshal.StructureToPtr(info, ptr, false);
            bool ok = SetProcessInformation(h, ProcessMemoryPriority, ptr, (UInt32)Marshal.SizeOf(typeof(MEMORY_PRIORITY_INFORMATION)));
            if (!ok) {
                return Marshal.GetLastWin32Error();
            }
            return 0;
        } finally {
            Marshal.FreeHGlobal(ptr);
            CloseHandle(h);
        }
    }

    public static Int32 SetPowerThrottling(Int32 pid, bool ecoQos, bool ignoreTimerResolution, bool restoreNormal) {
        UInt32 mask = 0;
        if (ecoQos) {
            mask |= PROCESS_POWER_THROTTLING_EXECUTION_SPEED;
        }
        if (ignoreTimerResolution) {
            mask |= PROCESS_POWER_THROTTLING_IGNORE_TIMER_RESOLUTION;
        }
        if (mask == 0) {
            return 0;
        }

        IntPtr h = OpenProcess(PROCESS_SET_INFORMATION | PROCESS_QUERY_LIMITED_INFORMATION, false, pid);
        if (h == IntPtr.Zero) {
            return Marshal.GetLastWin32Error();
        }

        PROCESS_POWER_THROTTLING_STATE state = new PROCESS_POWER_THROTTLING_STATE();
        state.Version = PROCESS_POWER_THROTTLING_CURRENT_VERSION;
        state.ControlMask = mask;
        state.StateMask = restoreNormal ? 0 : mask;

        IntPtr ptr = Marshal.AllocHGlobal(Marshal.SizeOf(typeof(PROCESS_POWER_THROTTLING_STATE)));
        try {
            Marshal.StructureToPtr(state, ptr, false);
            bool ok = SetProcessInformation(h, ProcessPowerThrottling, ptr, (UInt32)Marshal.SizeOf(typeof(PROCESS_POWER_THROTTLING_STATE)));
            if (!ok) {
                return Marshal.GetLastWin32Error();
            }
            return 0;
        } finally {
            Marshal.FreeHGlobal(ptr);
            CloseHandle(h);
        }
    }

    public static Int32 SetIoPriority(Int32 pid, UInt32 ioPriority) {
        IntPtr h = OpenProcess(PROCESS_SET_INFORMATION | PROCESS_QUERY_LIMITED_INFORMATION, false, pid);
        if (h == IntPtr.Zero) {
            return unchecked((Int32)0xC0000022);
        }

        try {
            return NtSetInformationProcess(h, ProcessIoPriority, ref ioPriority, sizeof(UInt32));
        } finally {
            CloseHandle(h);
        }
    }

    public static Int32 GetIoPriority(Int32 pid, out UInt32 ioPriority) {
        ioPriority = 0;
        UInt32 returnLength = 0;
        IntPtr h = OpenProcess(PROCESS_QUERY_LIMITED_INFORMATION, false, pid);
        if (h == IntPtr.Zero) {
            return unchecked((Int32)0xC0000022);
        }

        try {
            return NtQueryInformationProcess(h, ProcessIoPriority, out ioPriority, sizeof(UInt32), out returnLength);
        } finally {
            CloseHandle(h);
        }
    }

    public static Int32 TrimWorkingSet(Int32 pid) {
        IntPtr h = OpenProcess(PROCESS_SET_QUOTA | PROCESS_QUERY_INFORMATION | PROCESS_QUERY_LIMITED_INFORMATION, false, pid);
        if (h == IntPtr.Zero) {
            return Marshal.GetLastWin32Error();
        }

        try {
            bool ok = EmptyWorkingSet(h);
            if (!ok) {
                return Marshal.GetLastWin32Error();
            }
            return 0;
        } finally {
            CloseHandle(h);
        }
    }
}
"@

if (-not ("BrowserNapNative" -as [type])) {
    Add-Type -TypeDefinition $cs -Language CSharp
}

function Get-ForegroundInfo {
    $foregroundPid = [BrowserNapNative]::GetForegroundPid()
    $proc = $null
    if ($foregroundPid -gt 0) {
        $proc = Get-Process -Id $foregroundPid -ErrorAction SilentlyContinue
    }

    [pscustomobject]@{
        Id = $foregroundPid
        ProcessName = if ($proc) { $proc.ProcessName } else { $null }
    }
}

function Get-BrowserProcesses {
    $all = @(Get-Process -ErrorAction SilentlyContinue)
    $all | Where-Object { $processNames -contains $_.ProcessName } | Sort-Object ProcessName, Id
}

function Get-BrowserForegroundProtectedPids {
    param([int]$ForegroundPid, [array]$Processes)

    $protected = New-Object 'System.Collections.Generic.HashSet[int]'
    if (-not $skipForeground -or $ForegroundPid -le 0) { Write-Output -NoEnumerate $protected; return }
    $parents = @{}
    try {
        foreach ($item in @(Get-CimInstance Win32_Process -ErrorAction Stop | Select-Object ProcessId, ParentProcessId)) {
            $parents[[int]$item.ProcessId] = [int]$item.ParentProcessId
        }
    } catch {
    }

    $targetPids = New-Object 'System.Collections.Generic.HashSet[int]'
    foreach ($process in @($Processes)) { [void]$targetPids.Add([int]$process.Id) }

    $rootPid = [int]$ForegroundPid
    $visited = New-Object 'System.Collections.Generic.HashSet[int]'
    while ($rootPid -gt 0 -and $visited.Add($rootPid) -and $parents.ContainsKey($rootPid)) {
        $parentPid = [int]$parents[$rootPid]
        if (-not $targetPids.Contains($parentPid)) { break }
        $rootPid = $parentPid
    }

    [void]$protected.Add($rootPid)
    [void]$protected.Add([int]$ForegroundPid)
    $frontier = @($rootPid)
    for ($depth = 0; $depth -lt 6 -and $frontier.Count -gt 0; $depth++) {
        $next = New-Object System.Collections.ArrayList
        foreach ($parentPid in @($frontier)) {
            foreach ($process in @($Processes)) {
                $processId = [int]$process.Id
                if ($protected.Contains($processId)) { continue }
                if ($parents.ContainsKey($processId) -and [int]$parents[$processId] -eq [int]$parentPid) {
                    [void]$protected.Add($processId)
                    [void]$next.Add($processId)
                }
            }
        }
        $frontier = @($next)
    }
    Write-Output -NoEnumerate $protected
}

function New-BrowserProcessIdentity {
    param([System.Diagnostics.Process]$Process)

    [pscustomobject]@{
        Id = if ($Process) { [int]$Process.Id } else { 0 }
        ProcessName = if ($Process) { [string]$Process.ProcessName } else { "" }
        Path = if ($Process) { Get-ProcessPathText -Process $Process } else { "" }
        StartTimeUtc = if ($Process) { try { $Process.StartTime.ToUniversalTime().ToString("o") } catch { "" } } else { "" }
    }
}

function Test-BrowserProcessIdentity {
    param(
        [object]$Expected,
        [System.Diagnostics.Process]$Process
    )

    if (-not $Expected -or -not $Process) { return $false }
    if ([int]$Expected.Id -gt 0 -and [int]$Expected.Id -ne [int]$Process.Id) { return $false }
    if (-not [string]::IsNullOrWhiteSpace([string]$Expected.ProcessName) -and
        -not ([string]$Expected.ProcessName).Equals([string]$Process.ProcessName, [System.StringComparison]::OrdinalIgnoreCase)) {
        return $false
    }

    $savedPath = [string]$Expected.Path
    if (-not [string]::IsNullOrWhiteSpace($savedPath)) {
        $currentPath = Get-ProcessPathText -Process $Process
        if ([string]::IsNullOrWhiteSpace($currentPath) -or
            -not $savedPath.Equals($currentPath, [System.StringComparison]::OrdinalIgnoreCase)) {
            return $false
        }
    }

    $savedStart = [string]$Expected.StartTimeUtc
    if (-not [string]::IsNullOrWhiteSpace($savedStart)) {
        try {
            $expectedStart = [DateTime]::Parse($savedStart, $null, [Globalization.DateTimeStyles]::RoundtripKind).ToUniversalTime()
            $actualStart = $Process.StartTime.ToUniversalTime()
            if ([math]::Abs(($actualStart - $expectedStart).TotalSeconds) -gt 2.0) { return $false }
        } catch {
            return $false
        }
    }
    return $true
}

function Get-ProcessPriorityText {
    param([System.Diagnostics.Process]$Process)
    try { return [string]$Process.PriorityClass } catch { return $null }
}

function Get-ProcessPathText {
    param([System.Diagnostics.Process]$Process)
    try { return [string]$Process.Path } catch { return $null }
}

function Get-ProcessIoPriorityText {
    param([System.Diagnostics.Process]$Process)
    try {
        $raw = [uint32]0
        $status = [BrowserNapNative]::GetIoPriority([int]$Process.Id, [ref]$raw)
        if ($status -ne 0) { return $null }
        $value = [int]$raw
        if ($ioPriorityNameByValue.ContainsKey($value)) {
            return [string]$ioPriorityNameByValue[$value]
        }
        return [string]$value
    } catch {
        return $null
    }
}

function New-StateSnapshot {
    param(
        [array]$Processes,
        [object]$Foreground
    )

    $stamp = Get-Date -Format "yyyyMMdd-HHmmss"
    $path = Join-Path $outDir "browser-nap-state-$stamp.json"
    $state = [pscustomobject]@{
        Timestamp = (Get-Date).ToString("o")
        ConfigPath = $ConfigPath
        Foreground = $Foreground
        Processes = @($Processes | ForEach-Object {
            [pscustomobject]@{
                Id = $_.Id
                ProcessName = $_.ProcessName
                PriorityClass = Get-ProcessPriorityText -Process $_
                IoPriority = Get-ProcessIoPriorityText -Process $_
                WorkingSetMB = [math]::Round($_.WorkingSet64 / 1MB, 1)
                Path = Get-ProcessPathText -Process $_
                StartTimeUtc = try { $_.StartTime.ToUniversalTime().ToString("o") } catch { "" }
            }
        })
    }
    Write-BrowserAtomicJson -Path $path -Value $state -Depth 5
    $snapshots = @(Get-ChildItem -LiteralPath $outDir -Filter "browser-nap-state-*.json" -File -ErrorAction SilentlyContinue |
        Where-Object { $_.Name -match '^browser-nap-state-\d{8}-\d{6}\.json$' } |
        Sort-Object LastWriteTimeUtc -Descending)
    foreach ($snapshot in @($snapshots | Select-Object -Skip 20)) {
        try { [System.IO.File]::Delete($snapshot.FullName) } catch { }
    }
    return $path
}

function Convert-Win32Result {
    param([int]$Code)
    if ($Code -eq 0) { return "OK" }
    return "Win32Error=$Code"
}

function Convert-NtStatusResult {
    param([int]$Code)
    if ($Code -eq 0) { return "OK" }
    $unsigned = [BitConverter]::ToUInt32([BitConverter]::GetBytes([int]$Code), 0)
    return ("NtStatus=0x{0:X8}" -f $unsigned)
}

function Get-StatusRows {
    $foreground = Get-ForegroundInfo
    $processes = @(Get-BrowserProcesses)
    $protectedPids = Get-BrowserForegroundProtectedPids -ForegroundPid ([int]$foreground.Id) -Processes $processes

    $processes | ForEach-Object {
        [pscustomobject]@{
            Id = $_.Id
            ProcessName = $_.ProcessName
            ForegroundNameSkipped = $protectedPids.Contains([int]$_.Id)
            PriorityClass = Get-ProcessPriorityText -Process $_
            IoPriority = Get-ProcessIoPriorityText -Process $_
            WorkingSetMB = [math]::Round($_.WorkingSet64 / 1MB, 1)
            CpuSeconds = if ($_.CPU -ne $null) { [math]::Round($_.CPU, 1) } else { $null }
            Path = Get-ProcessPathText -Process $_
        }
    }
}

function Restore-BrowserRuntimeState {
    param(
        [System.Diagnostics.Process]$Process,
        [object]$Item,
        [string]$StatePathToUse,
        [bool]$FallbackIfNapped = $true
    )

    $currentPriority = Get-ProcessPriorityText -Process $Process
    $currentIo = Get-ProcessIoPriorityText -Process $Process
    $looksNapped = ($currentPriority -in @("Idle", "BelowNormal")) -or ($currentIo -in @("VeryLow", "Low"))
    if (-not $Item -and (-not $FallbackIfNapped -or -not $looksNapped)) {
        return [pscustomobject]@{
            Id = $Process.Id
            ProcessName = $Process.ProcessName
            Status = "Noop"
            PriorityRestore = $currentPriority
            IoPriority = $currentIo
            StatePath = $StatePathToUse
        }
    }

    $targetPriority = "Normal"
    if ($Item -and $Item.PriorityClass -and ([string]$Item.PriorityClass) -notin @("Idle", "BelowNormal")) {
        $targetPriority = [string]$Item.PriorityClass
    }
    $targetIo = $normalIoPriority
    if ($Item -and $Item.IoPriority -and $ioPriorityMap.ContainsKey([string]$Item.IoPriority)) {
        $savedIo = [string]$Item.IoPriority
        if ($savedIo -notin @("VeryLow", "Low")) { $targetIo = [int]$ioPriorityMap[$savedIo] }
    }

    $priorityStatus = "OK"
    try {
        $restorePriority = [System.Enum]::Parse([System.Diagnostics.ProcessPriorityClass], $targetPriority, $true)
        $Process.PriorityClass = $restorePriority
    } catch {
        $priorityStatus = "Error: $($_.Exception.Message)"
    }

    [pscustomobject]@{
        Id = $Process.Id
        ProcessName = $Process.ProcessName
        Status = "Restored"
        PriorityRestore = $priorityStatus
        TargetPriority = $targetPriority
        MemoryPriority = Convert-Win32Result ([BrowserNapNative]::SetMemoryPriority([int]$Process.Id, [uint32]$normalMemoryPriority))
        IoPriority = if ($useIoPriority) { Convert-NtStatusResult ([BrowserNapNative]::SetIoPriority([int]$Process.Id, [uint32]$targetIo)) } else { "Disabled" }
        PowerThrottling = Convert-Win32Result ([BrowserNapNative]::SetPowerThrottling([int]$Process.Id, $useEcoQos, $ignoreTimerResolution, $true))
        StatePath = $StatePathToUse
    }
}

function Invoke-ApplyOnce {
    param([bool]$SaveState = $true)

    $enginePassLock = $null
    try {
        $enginePassLock = Enter-BrowserFileLock -TargetPath $enginePassLockPath -TimeoutMs 30000
        $foreground = Get-ForegroundInfo
        $targets = @(Get-BrowserProcesses)
        $protectedPids = Get-BrowserForegroundProtectedPids -ForegroundPid ([int]$foreground.Id) -Processes $targets
        $state = $null
        if ($SaveState) { $state = New-StateSnapshot -Processes $targets -Foreground $foreground }

        $results = foreach ($original in $targets) {
            $expected = New-BrowserProcessIdentity -Process $original
            $p = Get-Process -Id $original.Id -ErrorAction SilentlyContinue
            $identityValid = Test-BrowserProcessIdentity -Expected $expected -Process $p
            $skipped = -not $identityValid -or $protectedPids.Contains([int]$original.Id)
            $skipReason = if (-not $identityValid) { "IdentityChanged" } elseif ($skipped) { "ForegroundTree" } else { "" }
            $priorityStatus = "Skipped"
            $memoryStatus = "Skipped"
            $ioStatus = "Skipped"
            $powerStatus = "Skipped"
            $trimStatus = "Skipped"
            $beforeMB = if ($p) { [math]::Round($p.WorkingSet64 / 1MB, 1) } else { $null }

            if (-not $skipped) {
                $originalItem = [pscustomobject]@{
                    PriorityClass = Get-ProcessPriorityText -Process $p
                    IoPriority = Get-ProcessIoPriorityText -Process $p
                }
                try {
                    $p.PriorityClass = $targetPriorityClass
                    $priorityStatus = "OK"
                } catch {
                    $priorityStatus = "Error: $($_.Exception.Message)"
                }
                $memoryStatus = Convert-Win32Result ([BrowserNapNative]::SetMemoryPriority([int]$p.Id, [uint32]$targetMemoryPriority))
                $ioStatus = if ($useIoPriority) {
                    Convert-NtStatusResult ([BrowserNapNative]::SetIoPriority([int]$p.Id, [uint32]$targetIoPriority))
                } else { "Disabled" }
                $powerStatus = Convert-Win32Result ([BrowserNapNative]::SetPowerThrottling([int]$p.Id, $useEcoQos, $ignoreTimerResolution, $false))

                $liveForeground = Get-ForegroundInfo
                $liveTargets = @(Get-BrowserProcesses)
                $liveProtected = Get-BrowserForegroundProtectedPids -ForegroundPid ([int]$liveForeground.Id) -Processes $liveTargets
                $liveProcess = Get-Process -Id $p.Id -ErrorAction SilentlyContinue
                if (-not (Test-BrowserProcessIdentity -Expected $expected -Process $liveProcess)) {
                    $skipped = $true
                    $skipReason = "IdentityChanged"
                } elseif ($liveProtected.Contains([int]$p.Id)) {
                    $null = Restore-BrowserRuntimeState -Process $liveProcess -Item $originalItem -StatePathToUse $state -FallbackIfNapped $true
                    $skipped = $true
                    $skipReason = "ForegroundChanged"
                    $trimStatus = "Skipped"
                } elseif ($trimWorkingSet) {
                    $trimStatus = Convert-Win32Result ([BrowserNapNative]::TrimWorkingSet([int]$p.Id))
                } else {
                    $trimStatus = "Disabled"
                }
            }

            Start-Sleep -Milliseconds 30
            $after = Get-Process -Id $original.Id -ErrorAction SilentlyContinue
            $afterMB = if ($after -and (Test-BrowserProcessIdentity -Expected $expected -Process $after)) { [math]::Round($after.WorkingSet64 / 1MB, 1) } else { $null }
            [pscustomobject]@{
                Id = $original.Id
                ProcessName = $original.ProcessName
                Skipped = $skipped
                SkipReason = $skipReason
                Priority = $priorityStatus
                MemoryPriority = $memoryStatus
                IoPriority = $ioStatus
                PowerThrottling = $powerStatus
                TrimWorkingSet = $trimStatus
                WorkingSetBeforeMB = $beforeMB
                WorkingSetAfterMB = $afterMB
                StatePath = $state
            }
        }
        $results
    } finally {
        if ($enginePassLock) { $enginePassLock.Dispose() }
    }
}

function Invoke-Restore {
    $enginePassLock = $null
    try {
        $enginePassLock = Enter-BrowserFileLock -TargetPath $enginePassLockPath -TimeoutMs 30000
        $targets = @(Get-BrowserProcesses)
        $state = $null
        if ($StatePath) {
            if (Test-Path -LiteralPath $StatePath) { $state = Read-BrowserStateJson -Path $StatePath }
            else { Write-Warning "State file not found: $StatePath. Only visibly napped browser processes will be normalized." }
        }
        if (-not $state) {
            $latest = Get-ChildItem -LiteralPath $outDir -Filter "browser-nap-state-*.json" -File -ErrorAction SilentlyContinue |
                Sort-Object LastWriteTimeUtc -Descending |
                Select-Object -First 1
            if ($latest) {
                $state = Read-BrowserStateJson -Path $latest.FullName
                $StatePath = $latest.FullName
            }
        }

        $stateByPid = @{}
        if ($state -and $state.Processes) {
            foreach ($item in @($state.Processes)) { if ($item.Id) { $stateByPid[[string]$item.Id] = $item } }
        }

        foreach ($p in $targets) {
            $item = if ($stateByPid.ContainsKey([string]$p.Id)) { $stateByPid[[string]$p.Id] } else { $null }
            if ($item -and -not (Test-BrowserProcessIdentity -Expected $item -Process $p)) {
                [pscustomobject]@{
                    Id = $p.Id
                    ProcessName = $p.ProcessName
                    Status = "IdentityMismatch"
                    PriorityRestore = "Skipped"
                    StatePath = $StatePath
                }
                continue
            }
            Restore-BrowserRuntimeState -Process $p -Item $item -StatePathToUse $StatePath -FallbackIfNapped $true
        }
    } finally {
        if ($enginePassLock) { $enginePassLock.Dispose() }
    }
}

switch ($Action) {
    "Status" {
        Get-StatusRows
    }
    "Apply" {
        Invoke-ApplyOnce -SaveState $true
    }
    "Restore" {
        $results = @(Invoke-Restore)
        if (-not $Quiet) {
            $results
        }
    }
    "Watch" {
        if ($WatchMinutes -lt 1) { $WatchMinutes = 1 }
        if ($IntervalSeconds -lt 5) { $IntervalSeconds = 5 }

        $deadline = (Get-Date).AddMinutes($WatchMinutes)
        $first = $true
        while ((Get-Date) -lt $deadline) {
            Invoke-ApplyOnce -SaveState:$first
            $first = $false
            if ((Get-Date) -lt $deadline) {
                Start-Sleep -Seconds $IntervalSeconds
            }
        }
    }
}
