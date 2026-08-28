param(
    [string]$LauncherPath = (Join-Path $PSScriptRoot "..\src\SmartBackgroundNap.cs"),
    [string]$FlyoutPath = (Join-Path $PSScriptRoot "..\src\TrayFlyout.cs"),
    [string]$MaterialPath = (Join-Path $PSScriptRoot "..\src\WindowMaterials.cs")
)

$ErrorActionPreference = "Stop"
$launcher = Get-Content -LiteralPath (Resolve-Path -LiteralPath $LauncherPath) -Raw
$flyout = Get-Content -LiteralPath (Resolve-Path -LiteralPath $FlyoutPath) -Raw
$materials = Get-Content -LiteralPath (Resolve-Path -LiteralPath $MaterialPath) -Raw
$checks = 0

function Assert-Contains {
    param([string]$Source, [string]$Needle, [string]$Message)
    $script:checks += 1
    if (-not $Source.Contains($Needle)) { throw $Message }
}

function Assert-NotContains {
    param([string]$Source, [string]$Needle, [string]$Message)
    $script:checks += 1
    if ($Source.Contains($Needle)) { throw $Message }
}

function Assert-Matches {
    param([string]$Source, [string]$Pattern, [string]$Message)
    $script:checks += 1
    if (-not [regex]::IsMatch($Source, $Pattern)) { throw $Message }
}

Assert-Contains $launcher 'dashboardHost.ShowTrayFlyout(BuildTrayFlyoutModel()' "The production tray must open the WPF flyout."
Assert-Contains $launcher 'if (e.Button == MouseButtons.Left || e.Button == MouseButtons.Right) { ShowTrayFlyout(); }' "Left-click and right-click must both open the dedicated tray flyout."
Assert-Matches $launcher '(?s)#if NET9_0_OR_GREATER\s+dashboardHost = new WpfDashboardHost.*?ShowTrayFlyout\(\);.*?#else\s+trayMenu = BuildMenu\(\);' "The ContextMenuStrip must remain outside the NET9 production path."
Assert-Contains $launcher 'private SmartNapTrayFlyout trayFlyout;' "The WPF host must own exactly one flyout instance."
Assert-Contains $launcher 'bool wasOpen = trayFlyout != null && trayFlyout.IsVisible;' "A second tray click must toggle the open flyout."
Assert-Contains $launcher 'lastTrayFlyoutClosedAtUtc).TotalMilliseconds < 180.0' "A tray-icon click must not reopen a flyout that deactivation just closed."
Assert-Contains $launcher 'CloseTrayFlyoutCore();' "The WPF host must centrally dispose the tray flyout."
Assert-Contains $launcher 'uiContext.Post(delegate { run(); }, null);' "Tray commands must return to the WinForms application context."

Assert-Contains $flyout 'private sealed class SmartNapTrayFlyout : System.Windows.Window' "The dedicated WPF tray window is missing."
Assert-Contains $flyout 'Deactivated += delegate' "Clicking outside must close the flyout through window deactivation."
Assert-Contains $flyout 'OpeningFocusGraceMilliseconds = 260.0' "The flyout must survive the tray click focus transition."
Assert-Contains $flyout 'ScheduleActivationRetry(OpeningFocusGraceMilliseconds - visibleMilliseconds);' "Premature deactivation must retry foreground activation."
Assert-Contains $flyout 'if (closing || !IsVisible || IsActive) { return; }' "Deactivation must verify the current flyout state before closing."
Assert-Contains $flyout 'System.Windows.Input.Key.Escape' "Escape must close the flyout."
Assert-Contains $flyout 'SetForegroundWindow(hwnd);' "The popup must explicitly take foreground focus so outside-click detection works."
Assert-Contains $flyout 'GetForegroundWindow() == hwnd' "Foreground activation must be verified against the native window handle."
Assert-Contains $flyout 'ShowInTaskbar = false;' "The tray flyout must not create a taskbar button."
Assert-Contains $flyout 'Topmost = true;' "The tray flyout must remain above the taskbar interaction that opened it."
Assert-Contains $flyout 'ApplyThemeWindowFrame(hwnd, this.model.ThemeMode, true);' "The tray flyout must use the transient native Acrylic material path."
Assert-Contains $flyout 'SetWindowPos(hwnd, new IntPtr(-1)' "The flyout must be positioned in monitor pixels for mixed-DPI screens."
Assert-Contains $flyout 'System.Windows.Forms.Screen.FromPoint(cursor)' "The flyout must clamp itself to the active monitor work area."
Assert-Contains $flyout 'System.Windows.Input.Keyboard.Focus(FindFirstAction' "Keyboard navigation must start on a real tray action."
Assert-NotContains $flyout 'ContextMenuStrip' "The production tray flyout must not depend on ContextMenuStrip."
Assert-NotContains $flyout 'ToolStripMenuItem' "The production tray flyout must not reintroduce nested WinForms menus."

Assert-Contains $flyout '"Abrir Smart Nap"' "The tray must keep the dashboard action."
Assert-Contains $flyout '"Otimizar agora"' "The tray must keep immediate optimization."
Assert-Contains $flyout '"Pausar motor"' "The tray must expose motor control."
Assert-Contains $flyout '"Modo da sessão"' "The tray must expose session modes without a submenu."
Assert-Contains $flyout '"Zero Ping"' "The Zero Ping toggle is missing."
Assert-Contains $flyout '"Smart Learning"' "The Smart Learning toggle is missing."
Assert-Contains $flyout '"Iniciar com o Windows"' "The startup toggle is missing."
Assert-Contains $flyout '"Atualizações automáticas"' "The update preference is missing."
Assert-Contains $flyout '"Sair do Smart Nap"' "The exit action is missing."

Assert-Contains $materials 'private const int DwmSystemBackdropType = 38;' "The documented Windows system-backdrop attribute is missing."
Assert-Contains $materials 'private const int DwmBackdropMica = 2;' "Mica support is missing."
Assert-Contains $materials 'private const int DwmBackdropAcrylic = 3;' "Acrylic support is missing."
Assert-Contains $materials 'private const int AccentEnableAcrylicBlurBehind = 4;' "The Windows 10 Acrylic fallback is missing."
Assert-Contains $materials 'DwmExtendFrameIntoClientArea' "Native material must extend into the full client area."
Assert-Contains $materials 'return "solid";' "Unsupported systems must retain a solid fallback."
Assert-Contains $materials 'DwmIsCompositionEnabled' "Material support must verify that desktop composition is actually active."
Assert-Contains $materials 'SystemInformation.TerminalServerSession' "Remote sessions must use the solid safety fallback."
Assert-Contains $materials 'SystemParameters.HighContrast' "High Contrast must disable transparent materials."
Assert-Contains $materials 'MaterialApplyResult.Solid(false)' "Failed native calls must report a solid fallback to the frontend."
Assert-Contains $materials 'ResolveEffectiveForEnvironment' "Material fallback decisions must remain independently testable."

Write-Output "Tray and material guard passed ($checks checks)."
