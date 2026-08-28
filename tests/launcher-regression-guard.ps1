param(
    [string]$LauncherPath = (Join-Path $PSScriptRoot "..\src\SmartBackgroundNap.cs")
)

$ErrorActionPreference = "Stop"
$launcher = Resolve-Path -LiteralPath $LauncherPath
$project = Resolve-Path -LiteralPath (Join-Path (Split-Path -Parent $launcher) "..\SmartBackgroundNap.csproj")
$runtime = Resolve-Path -LiteralPath (Join-Path (Split-Path -Parent $launcher) "runtime\background-nap.ps1")
$dashboard = Resolve-Path -LiteralPath (Join-Path (Split-Path -Parent $launcher) "launcher\dashboard.html")
$source = Get-Content -LiteralPath $launcher -Raw
$projectSource = Get-Content -LiteralPath $project -Raw
$runtimeSource = Get-Content -LiteralPath $runtime -Raw
$dashboardSource = Get-Content -LiteralPath $dashboard -Raw

function Assert-Contains {
    param(
        [string]$Needle,
        [string]$Message
    )
    if ($source -notlike "*$Needle*") {
        throw $Message
    }
}

function Assert-NotContains {
    param(
        [string]$Needle,
        [string]$Message
    )
    if ($source -like "*$Needle*") {
        throw $Message
    }
}

function Assert-Matches {
    param(
        [string]$Pattern,
        [string]$Message
    )
    if (-not [regex]::IsMatch($source, $Pattern)) {
        throw $Message
    }
}

function Assert-RuntimeContains {
    param(
        [string]$Needle,
        [string]$Message
    )
    if ($runtimeSource -notlike "*$Needle*") {
        throw $Message
    }
}

function Assert-DashboardContains {
    param(
        [string]$Needle,
        [string]$Message
    )
    if (-not $dashboardSource.Contains($Needle)) {
        throw $Message
    }
}

Assert-Contains 'private const string AppVersion = "0.12.2"' "Launcher version was not bumped to 0.12.2."
Assert-Matches '(?s)MarkAdminSetupCompletedForCurrentVersion\(string source\).*?if \(IsTaskInstalled\(TrayTaskName\)\) \{ RemoveStartupRegistry\(\); \}' "Modern current-user startup must survive setup completion when the legacy tray task is absent."
Assert-Matches '(?s)RunElevatedSetupIfNeeded\(\).*?if \(ArePrimaryScheduledTasksInstalled\(\).*?if \(IsTaskInstalled\(TrayTaskName\)\) \{ RemoveStartupRegistry\(\); \}' "Elevated setup readiness must not remove modern current-user startup."
Assert-NotContains 'CreateDragOverlay()' "A native drag overlay must not intercept WebView controls."
Assert-NotContains 'TitleDragOverlayWidth' "Hard-coded native drag surfaces must not return."
Assert-Contains 'return new IntPtr(HtClient);' "The native frame must keep non-resize areas available to the WebView."
Assert-NotContains 'TopbarDragHitTestHeight' "Oversized native topbar hit-test band must not return."
Assert-NotContains 'TopbarStatusReserveWidth' "Stretch-based native drag overlay must not return."
Assert-Contains "NormalizeUiThemeMode" "Theme mode normalization is missing."
Assert-Contains "LoadUiThemeMode" "Theme mode persistence loader is missing."
Assert-Contains "BuildDashboardEventSignature" "Dashboard event feed must dedupe active manual policy events against persisted log echoes."
Assert-Contains "AddDashboardEvent(events, eventSignatures, FormatActivityLine" "Dashboard event feed must add persisted log lines through the dedupe helper."
Assert-Contains "SaveUiThemeMode" "Theme mode persistence saver is missing."
Assert-Contains 'state.ThemeMode = String.IsNullOrWhiteSpace(uiThemeMode) ? "system" : uiThemeMode;' "Dashboard state must expose the persisted appearance preference."
Assert-Contains 'String.Equals(action, "setThemeMode", StringComparison.OrdinalIgnoreCase)' "Launcher IPC must accept appearance preference changes."
Assert-Contains 'state.WindowMaterialMode = String.IsNullOrWhiteSpace(uiWindowMaterialMode) ? "system" : uiWindowMaterialMode;' "Dashboard state must expose the requested window material."
Assert-Contains 'state.EffectiveWindowMaterial = ResolveEffectiveWindowMaterial(uiWindowMaterialMode);' "Dashboard state must expose the effective material after compatibility fallback."
Assert-Contains 'String.Equals(action, "setWindowMaterial", StringComparison.OrdinalIgnoreCase)' "Launcher IPC must accept window material changes."
Assert-Contains 'SystemEvents.UserPreferenceChanged += OnSystemUserPreferenceChanged;' "Native System appearance must react to Windows theme changes."
Assert-Contains 'private const string MemoryStabilityGuardMode = "Shadow"' "Memory Stability Guard must start in shadow mode."
Assert-Contains "CreateMemoryResourceNotification" "Memory Stability Guard must include Windows low-memory notification support."
Assert-Contains "QueryMemoryResourceNotification" "Memory Stability Guard must query Windows low-memory notifications."
Assert-Contains "BuildMemoryStabilitySnapshot" "Memory Stability Guard snapshot builder is missing."
Assert-Contains "BuildMemoryStabilityPayload" "Memory Stability Guard payload builder is missing."
Assert-Contains "MemoryStabilityCommitHeadroomPercent" "Commit Headroom Guard metric is missing."
Assert-Contains "memoryStabilityGuard.shadow" "Core service capability for Memory Stability Guard is missing."
Assert-Contains 'private const string SystemIntegrityGuardMode = "Shadow"' "System Integrity Guard must start in shadow mode."
Assert-Contains "BuildSystemIntegritySnapshot" "System Integrity snapshot builder is missing."
Assert-Contains "BuildSystemIntegrityPayload" "System Integrity payload builder is missing."
Assert-Contains "SystemIntegrityAvailable" "System Integrity state must be exposed to the launcher."
Assert-Contains "systemIntegrityGuard.shadow" "Core service capability for System Integrity Guard is missing."
Assert-Contains "mmcssIntegrityCheck.shadow" "MMCSS Integrity Check capability is missing."
Assert-Contains "windowsTweakSanityScanner.shadow" "Windows Tweak Sanity Scanner capability is missing."
Assert-Contains "hybridCpuSchedulerGuard.shadow" "Hybrid CPU Scheduler Guard capability is missing."
Assert-Contains "lowImpactRuntime.v1" "Low Impact Runtime capability is missing."
Assert-Contains "systemOptimizationRecommendations.v1" "System optimization recommendation capability is missing."
Assert-Contains "ApplySessionOptimizationSnapshot" "Session Orchestrator derived snapshot is missing."
Assert-Contains "SessionOptimizationMemoryReserveMB" "Performance Reserve session margin must be exposed to the launcher."
Assert-Contains "SessionOptimizationLoadShieldActive" "Load Shield session state must be exposed to the launcher."
Assert-Contains "SessionOptimizationAdaptiveIntensity" "Adaptive Aggression session state must be exposed to the launcher."
Assert-Contains "SystemOptimizationRecommendation" "System optimization recommendation model is missing."
Assert-Contains "SystemIntegrityRecommendations" "System optimization recommendations must be exposed to the launcher."
Assert-Contains "SafetyGate" "System optimization recommendations must expose a safety gate."
Assert-Contains "CanApply = false" "System optimization recommendations must stay blocked until service-backed snapshot, journal and rollback exist."
Assert-DashboardContains "renderSystemOptimizationCenter" "System optimization guided center renderer is missing."
Assert-DashboardContains "openSystemOptimizationSafetyGate" "System optimization UI must explain why unsafe direct application is blocked."
Assert-DashboardContains "systemRecCard" "System optimization recommendations must render as selectable cards."
Assert-Contains "SetCurrentProcessBackgroundMode" "Low Impact Runtime must use Windows process background mode."
Assert-Contains "ProcessModeBackgroundBegin" "Low Impact Runtime must declare PROCESS_MODE_BACKGROUND_BEGIN."
Assert-DashboardContains "systemIntegrityState" "System Integrity state must be visible in the activity panel."
Assert-DashboardContains "formatSystemIntegrityActivityDetails" "System Integrity details must be formatted for the launcher."
Assert-DashboardContains "LowImpactRuntimeActive" "Low Impact Runtime state must be visible to the launcher."
Assert-Contains "commitHeadroomGuard.v1" "Core service capability for Commit Headroom Guard is missing."
Assert-Contains "browserBurstShield.shadow" "Core service capability for Browser Burst Shield is missing."
Assert-Contains "SmartSNAPCoreService" "Core service name is missing."
Assert-Contains "ServiceBase.Run" "Core service host is missing."
Assert-Contains "ServiceController.GetServices" "Core service status must not depend on localized sc.exe text."
Assert-Contains "SmartSnapCoreService : ServiceBase" "Windows Service class is missing."
Assert-Contains "--core-service" "Core service runtime command is missing."
Assert-Contains "--install-core-service" "Core service install command is missing."
Assert-Contains "--uninstall-core-service" "Core service uninstall command is missing."
Assert-Contains "--core-service-status" "Core service status command is missing."
Assert-Contains "RunCoreServicePass" "Core service watchdog pass is missing."
Assert-Contains "CoreServiceStalePassSeconds" "Core service stale threshold is missing."
Assert-Contains "CoreProtocolVersion = 1" "Core service protocol v1 contract is missing."
Assert-Contains 'CorePipeName = "SmartNap.Core.v1"' "Core service pipe v1 name is missing."
Assert-Contains "CorePipeMaxMessageBytes" "Core pipe message size limit is missing."
Assert-Contains "CoreContextProviderLegacyBridge" "Core service must identify the current user-session bridge provider."
Assert-Contains "BuildCoreServiceCapabilities" "Core service capabilities must be centralized."
Assert-Contains "getSnapshot" "Core service snapshot capability is missing."
Assert-Contains "getCapabilities" "Core service capabilities handshake is missing."
Assert-Contains "subscribe" "Core service subscribe capability is missing."
Assert-Contains "ping" "Core service ping capability is missing."
Assert-Contains "corePipe.v1" "Core pipe capability marker is missing."
Assert-Contains "sessionAgent.v1" "Session Agent capability marker is missing."
Assert-Contains "publishSessionContext" "Session Agent publish command is missing."
Assert-Contains "getSessionContext" "Session Agent context query is missing."
Assert-Contains "scheduledTaskBridge" "Core service must expose the legacy scheduled-task bridge capability during migration."
Assert-Contains "NamedPipeServerStreamAcl.Create" "Core pipe must be created with an explicit ACL."
Assert-Contains "CreateCorePipeSecurity" "Core pipe security builder is missing."
Assert-Contains "WellKnownSidType.LocalSystemSid" "Core pipe ACL must include LocalSystem."
Assert-Contains "WellKnownSidType.BuiltinAdministratorsSid" "Core pipe ACL must include Administrators."
Assert-Contains "RunCorePipeServerLoop" "Core pipe server loop is missing."
Assert-Contains "HandleCorePipeConnection" "Core pipe connection handler is missing."
Assert-Contains "BuildCorePipeResponse" "Core pipe response envelope is missing."
Assert-Contains "--core-pipe-request" "Core pipe diagnostic CLI command is missing."
Assert-Contains "--session-agent" "Session Agent runtime command is missing."
Assert-Contains "--session-agent-once" "Session Agent one-shot diagnostic command is missing."
Assert-Contains "--install-session-agent" "Session Agent install command is missing."
Assert-Contains "--uninstall-session-agent" "Session Agent uninstall command is missing."
Assert-Contains "--session-agent-status" "Session Agent status command is missing."
Assert-Contains 'SessionAgentTaskName = "SmartBackgroundNapSessionAgent"' "Session Agent task name is missing."
Assert-Contains "SessionAgentLoopMilliseconds" "Session Agent loop cadence is missing."
Assert-Contains "smart-snap-session-agent-latest.json" "Session Agent shared snapshot file is missing."
Assert-Contains "BuildSessionAgentTaskXml" "Session Agent scheduled task XML builder is missing."
Assert-Contains "<LogonTrigger>" "Session Agent task must start on user logon."
Assert-Contains "<RunLevel>LeastPrivilege</RunLevel>" "Session Agent must run least-privileged in the user session."
Assert-Contains "InstallSessionAgent(false)" "Full setup must install the Session Agent task."
Assert-Contains "UninstallSessionAgent()" "Full uninstall must remove the Session Agent task."
Assert-Contains "&& IsTaskInstalled(SessionAgentTaskName)" "Primary task readiness must include the Session Agent task."
Assert-Contains "BuildSessionAgentObservation" "Session Agent observation builder is missing."
Assert-Contains "PublishSessionAgentObservationToCore" "Session Agent must publish observations to the Core pipe."
Assert-Contains "IsSessionForegroundProtectedByRuntime" "Session Agent must reconcile foreground protection with runtime protection state."
Assert-Contains "background-nap-protect-latest.json" "Session Agent must read runtime temporary protection state."
Assert-Contains "NetworkUdpGuardGamePid" "Session Agent foreground protection must account for the active Zero Ping game."
Assert-Contains "BuildSessionContextPayload" "Core snapshot must expose Session Agent context."
Assert-Contains "BuildSessionForegroundPayload" "Core snapshot must expose Session Agent foreground data."
Assert-Contains "SessionAgentTaskInstalled" "Core diagnostics must expose Session Agent task installation state."
Assert-Contains "smart-snap-core-service-latest.json" "Core service shared state file is missing."
Assert-Contains "WriteCoreServiceState" "Core service state writer is missing."
Assert-Contains "CoreServiceSnapshot" "Launcher core service snapshot model is missing."
Assert-Contains "LoadCoreServiceSnapshot" "Launcher must read the core service snapshot."
Assert-Contains "CoreServiceHealth" "Launcher must expose core service health."
Assert-Contains "CoreServiceNeedsAttention" "Launcher must expose core service attention state."
Assert-Contains "action=core-service" "Core service events must reach the launcher activity feed."
Assert-Contains "schtasks.exe" "Core service must broker through the scheduled user-session engine task."
Assert-Contains "GetInstallOwnerLocalAppData" "Core service must resolve the installed user's data root when running as LocalSystem."
Assert-Contains "WasAdminSetupCompletedForCurrentVersion() && ArePrimaryScheduledTasksInstalled() && IsCoreServiceInstalled()" "Admin setup readiness must include the core service."
Assert-Contains "IsTaskInstalled(AutoTaskName) && IsStartupInstalled() && IsTaskInstalled(DashboardTaskName) && IsTaskInstalled(SessionAgentTaskName)" "Primary readiness must accept the current-user startup registration used by the launcher."
Assert-NotContains "IsTaskInstalled(AutoTaskName) && IsTaskInstalled(TrayTaskName) && IsTaskInstalled(DashboardTaskName)" "Primary readiness must not require the legacy tray task when current-user startup is enabled."
Assert-Contains "|| !IsCoreServiceRunning()" "Install repair must restart an installed but stopped core service."
Assert-Contains "managed-copy-core-service-restart" "Managed EXE updates must restart the core service after replacing the installed binary."
Assert-Contains "WaitForCoreServiceRunningState(false" "Managed EXE updates must wait for the core service to stop before copying over the installed binary."
Assert-Contains "EnsureInstalledRuntimeReady(false)" "Full setup must verify services after install/update."
Assert-Contains "InstallVerify" "Full setup must write a service verification state."
Assert-Contains "Smart Nap services are installed and running." "Full setup must finish with running-service confirmation."
Assert-Contains "&& IsCoreServiceRunning()" "Admin setup readiness must require the core service to be running."
Assert-Contains "FilesAlreadyMatch(current, target)" "Managed EXE updates must avoid unnecessary service restarts when the installed binary is already current."
Assert-Contains "RestartAutomaticEngineTaskForInstallVerify" "Full setup must recycle the automatic engine task after runtime updates."
Assert-Contains "WaitForFileWriteAfter(scorePath" "Full setup must wait for fresh engine telemetry after install/update."
Assert-Contains '/End /TN " + Quote(AutoTaskName)' "Full setup must stop an already-running engine task so old runtime code is not kept alive."
Assert-RuntimeContains "Find-ExecutableInAliasedGameFolders" "Runtime game path resolution must prioritize known game folders inside game libraries."
Assert-RuntimeContains "resolvedGameExecutablePathCache" "Runtime game path resolution must cache discovered executable paths."
Assert-RuntimeContains "processPathFallbackMissAtByPid" "Runtime process path fallback must not cache missing paths forever."
Assert-RuntimeContains "game-paths.learned.json" "Runtime game path resolution must persist learned executable paths."
Assert-RuntimeContains "Resolve-GameExecutablePathFromSteamManifests" "Runtime game path resolution must read Steam app manifests."
Assert-RuntimeContains "Resolve-GameExecutablePathFromEpicManifests" "Runtime game path resolution must read Epic launcher manifests."
Assert-RuntimeContains "Confirm-ResolvedGameExecutablePath" "Runtime game path resolution must cache and persist successful discoveries through one path."
Assert-RuntimeContains "Test-ResolvedGameExecutablePathPersistable" "Runtime learned game path cache must reject non-game helper processes."
Assert-RuntimeContains "Resolve-InstalledGameExecutablePathByName" "Runtime game path resolution must fall back to installed game libraries by executable name."
Assert-RuntimeContains "Resolve-GameExecutablePathForActiveContext" "Runtime active game contexts must repair missing executable paths before module handoff."
Assert-RuntimeContains "InstalledGameScan" "Runtime learned game path cache must persist installed-library discoveries."
Assert-RuntimeContains "resolved-game-path" "Zero Ping must mark contexts repaired by executable path discovery."
Assert-DashboardContains 'data-activity-card="stability"' "Memory Stability Guard activity insight card is missing."
Assert-DashboardContains "formatMemoryStabilityState" "Memory Stability Guard dashboard formatter is missing."
Assert-DashboardContains "hasMemoryStabilityContext" "Memory Stability Guard dashboard relevance gate is missing."
Assert-DashboardContains "formatMemoryStabilityActivityDetails" "Memory Stability Guard dashboard details are missing."
Assert-DashboardContains "gameLibraryRenderSignature" "Games library must cache render signatures to avoid hover-reset remounts."
Assert-DashboardContains "currentGamesRenderSignature" "Games library render signature builder is missing."
Assert-DashboardContains "v0.7.4 games hover stability" "Games hover CSS stability layer is missing."
Assert-DashboardContains "v0.7.2 games optimization library" "Games optimization library CSS layer is missing."
Assert-DashboardContains "v0.7.2 games library controller" "Games optimization library controller is missing."
Assert-DashboardContains "gamesToolbar" "Games library search/filter toolbar is missing."
Assert-DashboardContains "setGameLibraryView" "Games grid/list view persistence is missing."
Assert-DashboardContains "v0.7.2 games library density polish" "Games library density polish layer is missing."
Assert-DashboardContains 'body.view-games .gamesGrid[data-view="grid"]{grid-template-columns:repeat(4,minmax(0,1fr))' "Games grid must keep stable columns so one result does not stretch into a banner."
Assert-DashboardContains 'body.view-games .gamesGrid[data-view="grid"] .gamePoster{aspect-ratio:3/4' "Games grid covers must keep a bounded library-card proportion."
Assert-DashboardContains 'body.view-games .gamesGrid[data-view="list"] .gameBody{display:grid!important;grid-template-columns:minmax(0,1fr) minmax(178px,220px)' "Games list rows must separate content from compact actions."
Assert-DashboardContains "gameCardText" "Games list rows must wrap game details in a dedicated content column."
Assert-DashboardContains "gamesContinueIcon" "Games continue banner must render as a compact icon-text-action row."
Assert-DashboardContains "onlyFocusedResult" "Games continue banner must hide when the filter already focuses the single pending result."
Assert-DashboardContains "gameLibraryFilterLabel" "Games filters must render localized labels with counts."
Assert-DashboardContains "renderGameEmptyState" "Games filters must show a contextual empty state."
Assert-DashboardContains "gamePresetTabs" "Guided game preset tabs are missing."
Assert-DashboardContains "gamePresetTechnicalToggle" "Game preset technical details toggle is missing."
Assert-DashboardContains "gamePresetCompactInfo" "Game preset narrow modal must have a compact game-information disclosure."
Assert-DashboardContains "gamePresetCompactPreview" "Game preset narrow disclosure must preview real install/preset/backup state."
Assert-DashboardContains "gamePresetFooter" "Game preset footer must be a dedicated non-scroll decision region."
Assert-DashboardContains "gamePresetUsesCompactLayout" "Game preset modal must choose its narrow layout from real viewport/container constraints."
Assert-DashboardContains "previousScroll" "Game preset technical details toggle must preserve the review scroll position."
Assert-DashboardContains "gamePresetApplyButton" "Game preset primary CTA must have a stable id for dynamic state."
Assert-DashboardContains "gamePresetCancelButton" "Game preset cancel/close action must be addressable for compact applied-state copy."
Assert-DashboardContains "gamePresetAppliedNote" "Game preset compact layout must replace a dead applied CTA with an informative state."
Assert-DashboardContains "appliedClean" "Game preset panel must expose applied-without-pending-changes state to layout rules."
Assert-DashboardContains "gamePresetSelectionChanged" "Game preset CTA must compare current selection against the applied state."
Assert-DashboardContains "updateGamePresetActionState" "Game preset primary CTA must be driven by real operation state."
Assert-DashboardContains "renderGamePresetOperation" "Game preset apply/restore must show an in-modal operation state instead of closing silently."
Assert-DashboardContains "gamePresetOperationKind" "Game preset apply/restore must lock modal controls while the backend operation is pending."
Assert-DashboardContains "reconcileGamePresetPending" "Game preset pending state must resolve from the refreshed backend preset state."
Assert-DashboardContains "Aplicando otimizações" "Game preset apply must expose clear loading copy in the current app design."
Assert-DashboardContains "aguardando confirmação do backend" "Game preset loading must not pretend success before backend confirmation."
Assert-DashboardContains "formatGamePresetHardwareSummary" "Game preset hardware summary must be structured from real PC state."
Assert-DashboardContains "gameRestoreBtnNeutral" "Game preset restore action must use neutral tertiary styling."
Assert-DashboardContains "Nenhum backup válido foi encontrado" "Game preset restore must handle missing backups without pretending restore is available."
Assert-DashboardContains "Informação indisponível" "Game preset technical details must use honest unavailable-state copy instead of fake values."
Assert-Contains "PresetApplied" "Game preset applied state is missing from the WebView model."
Assert-Contains "ApplyEaFcPreset" "EAFC preset must apply a real guarded fcsetup.ini recipe instead of only saving state."
Assert-Contains "FindEaFcSetupIniCandidates" "EAFC preset must look for the current LocalAppData fcsetup.ini path."
Assert-Contains 'Path.Combine(local, folder, "fcsetup.ini")' "EAFC preset backups must include the LocalAppData settings file."
Assert-Contains "MAX_FRAME_RATE" "EAFC stutter guard must control the existing frame cap keys when present."
Assert-Contains "TARGET_FRAME_RATE" "EAFC stutter guard must control the existing target frame cap key when present."
Assert-DashboardContains "#gameModeOverlay.open{z-index:var(--modal-layer,122)!important}" "Game mode prompt must use the shared modal layer variable instead of a fixed layer."
Assert-DashboardContains "#energyOverlay.open{z-index:var(--modal-layer,123)!important}" "Energy review prompt must use the shared modal layer variable instead of a fixed layer."
Assert-DashboardContains "z-index:var(--modal-layer,140)!important" "Game preset modal must not hardcode a layer above child prompts."
Assert-DashboardContains 'el.style.setProperty("--modal-layer",String(140+index))' "Modal stack must apply real CSS layers, not only logical focus order."
Assert-DashboardContains "refreshModalStackLayers();" "Opening and closing overlays must refresh visible modal layers."
Assert-RuntimeContains "PathPending" "Zero Ping QoS must expose pending game path resolution without treating local protection as failed."
Assert-RuntimeContains 'if ($null -eq $Hints -or' "Game path hint collection must accept the first root instead of treating an empty ArrayList as missing."

$servicePassIndex = $source.IndexOf("private static RunResult RunCoreServicePass", [StringComparison]::Ordinal)
if ($servicePassIndex -lt 0) {
    throw "Core service watchdog function is missing."
}
$nextMethodIndex = $source.IndexOf("private static RunResult InstallAutomatic", $servicePassIndex, [StringComparison]::Ordinal)
if ($nextMethodIndex -lt 0) {
    throw "Could not isolate Core Service watchdog function."
}
$servicePassBlock = $source.Substring($servicePassIndex, $nextMethodIndex - $servicePassIndex)
foreach ($forbidden in @("RunApplyNow", "RunPowerShellScript(backgroundScriptPath", "GetForegroundWindow", "FindWindow", "OpenProcess")) {
    if ($servicePassBlock -like "*$forbidden*") {
        throw "Core service watchdog must not apply foreground/session optimizations directly: $forbidden"
    }
}
$memoryGuardIndex = $source.IndexOf("private static MemoryStabilitySnapshot BuildMemoryStabilitySnapshot", [StringComparison]::Ordinal)
if ($memoryGuardIndex -lt 0) {
    throw "Memory Stability Guard snapshot builder is missing."
}
$memoryGuardEndIndex = $source.IndexOf("private static List<object> BuildMemoryStabilityProcessPayload", $memoryGuardIndex, [StringComparison]::Ordinal)
if ($memoryGuardEndIndex -lt 0) {
    throw "Could not isolate Memory Stability Guard snapshot builder."
}
$memoryGuardBlock = $source.Substring($memoryGuardIndex, $memoryGuardEndIndex - $memoryGuardIndex)
foreach ($forbidden in @("RunApplyNow", "RunRestore", "SetProcessWorkingSetSize", "EmptyWorkingSet", "PagingFiles", "powercfg", "TrySetMemoryPriority", "TrySetIoPriority", "NtSetInformationProcess", "SetProcessInformation")) {
    if ($memoryGuardBlock -like "*$forbidden*") {
        throw "Memory Stability Guard must stay diagnostic/shadow in 0.9.0: $forbidden"
    }
}


$systemGuardIndex = $source.IndexOf("private static SystemIntegritySnapshot BuildSystemIntegritySnapshot", [StringComparison]::Ordinal)
if ($systemGuardIndex -lt 0) {
    throw "System Integrity snapshot builder is missing."
}
$systemGuardEndIndex = $source.IndexOf("private static IDictionary<string, object> BuildSystemIntegrityPayload", $systemGuardIndex, [StringComparison]::Ordinal)
if ($systemGuardEndIndex -lt 0) {
    throw "Could not isolate System Integrity snapshot builder."
}
$systemGuardBlock = $source.Substring($systemGuardIndex, $systemGuardEndIndex - $systemGuardIndex)
foreach ($forbidden in @("CreateSubKey", ".SetValue(", "DeleteValue", "RunPowerShellScript", "Process.Start", "powercfg")) {
    if ($systemGuardBlock -like "*$forbidden*") {
        throw "System Integrity recommendations must diagnose only until service-backed backup/journal/rollback exist: $forbidden"
    }
}
foreach ($needle in @("AddSystemOptimizationRecommendation", "SafetyGate", "CanApply = false", "BackupRequired = true")) {
    if ($systemGuardBlock -notlike "*$needle*") {
        throw "System Integrity recommendations are missing the safe recommendation contract: $needle"
    }
}
$pipeResponseIndex = $source.IndexOf("private static IDictionary<string, object> BuildCorePipeResponse", [StringComparison]::Ordinal)
if ($pipeResponseIndex -lt 0) {
    throw "Core pipe response builder is missing."
}
$pipeResponseEndIndex = $source.IndexOf("private static bool IsAcceptedCorePipeResponse", $pipeResponseIndex, [StringComparison]::Ordinal)
if ($pipeResponseEndIndex -lt 0) {
    throw "Could not isolate Core pipe response builder."
}
$pipeResponseBlock = $source.Substring($pipeResponseIndex, $pipeResponseEndIndex - $pipeResponseIndex)
foreach ($forbidden in @("optimizeNow", "cancelOperation", "pause", "resume", "restore", "setMode", "setConfiguration", "upsertRule", "deleteRule", "enableModule", "disableModule", "RunApplyNow", "RunRestore")) {
    if ($pipeResponseBlock -like "*$forbidden*") {
        throw "Core pipe v1 must not expose critical operation commands until operation queue/journal are implemented: $forbidden"
    }
}

$sessionAgentIndex = $source.IndexOf("private static RunResult RunSessionAgentHost", [StringComparison]::Ordinal)
if ($sessionAgentIndex -lt 0) {
    throw "Session Agent host function is missing."
}
$sessionAgentEndIndex = $source.IndexOf("private static CoreServiceSnapshot LoadCoreServiceSnapshot", $sessionAgentIndex, [StringComparison]::Ordinal)
if ($sessionAgentEndIndex -lt 0) {
    throw "Could not isolate Session Agent host function."
}
$sessionAgentBlock = $source.Substring($sessionAgentIndex, $sessionAgentEndIndex - $sessionAgentIndex)
foreach ($forbidden in @("RunApplyNow", "RunRestore", "RunPowerShellScript(backgroundScriptPath", "TrySetMemoryPriority", "TrySetIoPriority", "TryClearPowerThrottling", "ActivatePowerPlan")) {
    if ($sessionAgentBlock -like "*$forbidden*") {
        throw "Session Agent must observe only and must not apply privileged changes: $forbidden"
    }
}

Assert-NotContains "Service installed: no." "Safety report still claims there is no Windows service."

if ($projectSource -notlike "*System.IO.Pipes.AccessControl*") {
    throw "Core pipe ACL package reference is missing."
}

"launcher regression guard ok"
