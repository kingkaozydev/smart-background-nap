import fs from "node:fs";
import path from "node:path";

const root = process.cwd();
const frontendRoot = path.join(root, "src", "frontend");
const read = relative => fs.readFileSync(path.join(root, relative), "utf8");
const errors = [];

function assert(condition, message) {
  if (!condition) errors.push(message);
}

function exists(relative) {
  return fs.existsSync(path.join(root, relative));
}

assert(exists("src/frontend/index.html"), "frontend index is missing");
assert(exists("src/frontend/vite.config.ts"), "frontend vite config is missing");
assert(exists("src/frontend/src/design-system/tokens.css"), "design tokens are missing");
assert(exists("src/frontend/src/smart-nap/bridge.ts"), "WebView2 bridge is missing");
assert(exists("src/frontend/src/smart-nap/backendContract.generated.ts"), "generated backend contract is missing");
assert(exists("src/frontend/src/smart-nap/normalizeText.ts"), "frontend text normalization is missing");
assert(exists("src/frontend/src/smart-nap/presentTelemetry.ts"), "frontend telemetry presentation normalization is missing");
assert(exists("src/frontend/src/smart-nap/stateSelectors.ts"), "frontend state selectors are missing");
assert(exists("src/frontend/src/i18n/index.tsx"), "frontend i18n provider is missing");
assert(exists("src/frontend/src/i18n/translations.generated.json"), "frontend translation catalogue is missing");
assert(exists("src/frontend/src/app/AppShell.tsx"), "React app shell is missing");
assert(exists("src/frontend/src/app/Sidebar.tsx"), "React sidebar is missing");
assert(exists("src/frontend/src/app/Topbar.tsx"), "React topbar is missing");
assert(exists("src/frontend/src/app/ThemeMenu.tsx"), "React theme menu is missing");
assert(exists("src/frontend/src/app/navigation.ts"), "React navigation map is missing");
assert(exists("src/frontend/src/product/engine/EngineStatus.tsx"), "React engine status component is missing");
assert(exists("src/frontend/src/product/engine/engineViewModel.ts"), "React engine status view model is missing");
assert(exists("src/frontend/src/product/engine/EngineStatus.module.css"), "React engine status styles are missing");
assert(exists("src/frontend/src/product/activity/MotorActivity.tsx"), "React motor activity component is missing");
assert(exists("src/frontend/src/product/activity/activityViewModel.ts"), "React motor activity view model is missing");
assert(exists("src/frontend/src/product/activity/MotorActivity.module.css"), "React motor activity styles are missing");
assert(exists("src/frontend/src/product/session/SessionSummary.tsx"), "React session summary component is missing");
assert(exists("src/frontend/src/product/session/sessionViewModel.ts"), "React session summary view model is missing");
assert(exists("src/frontend/src/product/session/SessionSummary.module.css"), "React session summary styles are missing");
assert(exists("src/frontend/src/product/manager/LiveManager.tsx"), "React live manager component is missing");
assert(exists("src/frontend/src/product/manager/DynamicIntensityLabel.tsx"), "React dynamic intensity label is missing");
assert(exists("src/frontend/src/product/manager/DecisionReason.tsx"), "React decision reason component is missing");
assert(exists("src/frontend/src/product/manager/managerViewModel.ts"), "React live manager view model is missing");
assert(exists("src/frontend/src/product/manager/LiveManager.module.css"), "React live manager styles are missing");
assert(exists("src/frontend/src/product/optimization/OptimizationCenter.tsx"), "React optimization center component is missing");
assert(exists("src/frontend/src/product/optimization/optimizationViewModel.ts"), "React optimization center view model is missing");
assert(exists("src/frontend/src/product/optimization/OptimizationCenter.module.css"), "React optimization center styles are missing");
assert(exists("src/frontend/src/product/games/GameLibrary.tsx"), "React game library component is missing");
assert(exists("src/frontend/src/product/games/GameCard.tsx"), "React game card component is missing");
assert(exists("src/frontend/src/product/games/gameLibraryViewModel.ts"), "React game library view model is missing");
assert(exists("src/frontend/src/product/games/GameLibrary.module.css"), "React game library styles are missing");
assert(exists("src/frontend/src/product/pages/ActivityPage.tsx"), "React activity page is missing");
assert(exists("src/frontend/src/product/pages/SystemPage.tsx"), "React system page is missing");
assert(exists("src/frontend/src/product/pages/SettingsPage.tsx"), "React settings page is missing");
assert(exists("src/frontend/src/product/pages/Pages.module.css"), "React page composition styles are missing");
assert(exists("src/frontend/src/design-system/gallery/ThemeGallery.tsx"), "React theme gallery component is missing");
assert(exists("src/frontend/src/design-system/gallery/ThemeGallery.module.css"), "React theme gallery styles are missing");
assert(exists("tests/frontend-theme-contrast.mjs"), "frontend theme contrast guard is missing");
assert(exists("tests/frontend-package-guard.mjs"), "frontend package guard is missing");
assert(exists("tests/frontend-visual-guard.mjs"), "frontend visual guard is missing");

const pkg = JSON.parse(read("package.json"));
assert(pkg.scripts?.["frontend:build"], "frontend build script is missing");
assert(pkg.scripts?.["frontend:contract:generate"], "frontend contract generator script is missing");
assert(pkg.scripts?.["frontend:contract:check"], "frontend contract parity check is missing");
assert(pkg.scripts?.["frontend:package"], "frontend package script is missing");
assert(pkg.scripts?.["frontend:typecheck"], "frontend typecheck script is missing");
assert(pkg.scripts?.["frontend:guard"], "frontend guard script is missing");
assert(pkg.scripts?.["frontend:theme-guard"], "frontend theme guard script is missing");
assert(pkg.scripts?.["frontend:visual-guard"], "frontend visual guard script is missing");
assert(pkg.scripts?.["frontend:guard"]?.includes("frontend:theme-guard"), "frontend guard must include theme contrast guard");
assert(pkg.scripts?.["frontend:package"]?.includes("frontend:package-guard"), "frontend package flow must include the generated asset guard");
assert(pkg.scripts?.["frontend:package"]?.includes("frontend:visual-guard"), "frontend package flow must include rendered visual validation");

const project = read("SmartBackgroundNap.csproj");
assert(project.includes("build\\frontend\\**\\*.*"), "csproj must embed the complete Vite build");
assert(project.includes("SmartBackgroundNap.UI/"), "csproj must expose modern frontend resources through one manifest prefix");
assert(project.includes("EnsureModernFrontend"), "csproj must fail when the modern frontend build is missing");
assert(!project.includes("src\\launcher\\dashboard.html"), "csproj must not embed the legacy dashboard.html file");
assert(!project.includes("SmartBackgroundNap.Resources.dashboard_html"), "csproj must not expose the legacy dashboard_html resource");

const dotnetShell = read("src/SmartBackgroundNap.cs");
assert(dotnetShell.includes("FrontendBaseUrl"), "WebView2 shell must host the modern frontend on a stable local origin");
assert(dotnetShell.includes("LoadModernFrontendResources"), "WebView2 shell must load the Vite resource manifest");
assert(dotnetShell.includes("OnFrontendWebResourceRequested"), "WebView2 shell must serve embedded Vite assets");
assert(dotnetShell.includes("AddWebResourceRequestedFilter"), "WebView2 shell must intercept the modern frontend origin");
assert(dotnetShell.includes("BuildMissingModernFrontendHtml"), "WebView2 shell must show a build error when modern assets are absent");
assert(!dotnetShell.includes("ResourcePrefix + \"dashboard_html\""), "WebView2 shell must not load dashboard_html");
assert(!dotnetShell.includes("LoadDashboardHtml"), "legacy dashboard loader must not remain in the WebView2 shell");
assert(!dotnetShell.includes("NavigateToString(BuildHtml())"), "production must not navigate to the legacy monolithic document");

const buildScript = read("build/build-net9.ps1");
assert(buildScript.includes("frontend\\index.html"), "build-net9.ps1 must validate the generated Vite entrypoint");
assert(buildScript.includes("frontend-contract.mjs"), "build-net9.ps1 must run the frontend contract before publish");
assert(buildScript.includes("frontend-theme-contrast.mjs"), "build-net9.ps1 must run the frontend theme guard before publish");
assert(buildScript.includes("frontend-package-guard.mjs"), "build-net9.ps1 must validate the final frontend package before publish");
assert(buildScript.includes("text-encoding-guard.ps1"), "build-net9.ps1 must reject corrupted text before publish");
assert(buildScript.includes("frontend-visual-guard.mjs"), "build-net9.ps1 must validate rendered frontend scenarios before publish");
const tokens = read("src/frontend/src/design-system/tokens.css");
for (const token of ["--color-canvas", "--color-surface", "--text-primary", "--text-meta", "--accent-primary", "--motion-fast"]) {
  assert(tokens.includes(token), `design token ${token} is missing`);
}
assert(tokens.includes('[data-theme="light"]'), "light theme tokens are missing");
assert(tokens.includes('[data-theme="dark"]'), "dark theme tokens are missing");

const bridge = read("src/frontend/src/smart-nap/bridge.ts");
assert(bridge.includes("chrome?.webview?.postMessage"), "typed WebView2 postMessage bridge is missing");
assert(bridge.includes("window.smartNapUpdate"), "direct state update bridge is missing");
assert(bridge.includes('action: "ready"'), "ready command is missing");

const stateTypes = read("src/frontend/src/smart-nap/types.ts");
assert(stateTypes.includes("BackendStateEnvelope"), "SmartNapState must include the generated backend state envelope");
assert(stateTypes.includes("BackendAction"), "SmartNapCommand must include every generated backend action");

const topbar = read("src/frontend/src/app/Topbar.tsx");
for (const action of ['action: "toggleStartup"', 'action: "setThemeMode"', 'action: "toggleMotor"']) {
  assert(topbar.includes(action), `Topbar command ${action} is missing`);
}
const stateSelectors = read("src/frontend/src/smart-nap/stateSelectors.ts");
assert(stateSelectors.includes("StartupInstalled ?? state.Startup"), "startup state must use the backend startup aliases");
assert(!stateSelectors.includes("AutoInstalled") && !stateSelectors.includes("AutoMode"), "startup state must not be inferred from the automatic engine state");
assert(topbar.includes("isStartupEnabled(state)"), "Topbar must use the shared startup selector");
assert(topbar.includes("data-no-window-drag"), "Topbar startup action must stay outside the window drag surface");
const appShell = read("src/frontend/src/app/AppShell.tsx");
assert(appShell.includes('action: "checkUpdate"'), "AppShell update command is missing");
assert(appShell.includes("UpdateDialog"), "AppShell must expose the native updater flow");

const engineStatus = read("src/frontend/src/product/engine/EngineStatus.tsx");
for (const action of ['action: "apply"', 'action: "toggleMotor"', 'action: "restore"']) {
  assert(engineStatus.includes(action), `EngineStatus command ${action} is missing`);
}

const engineViewModel = read("src/frontend/src/product/engine/engineViewModel.ts");
const telemetryPresenter = read("src/frontend/src/smart-nap/presentTelemetry.ts");
for (const field of ["SessionOptimizationActive", "Managed", "ProcessCount", "NextPass", "MemoryStabilityState", "NetworkUdpGuardActive", "ShaderBoostState"]) {
  assert((engineViewModel + telemetryPresenter).includes(field), `EngineStatus view model must consume backend field ${field}`);
}
for (const rawState of ["notanalyzed", "wakeguardactive", "startupoff", "dashboardactive"]) {
  assert(telemetryPresenter.includes(rawState), `Telemetry presenter must normalize backend state ${rawState}`);
}
assert(engineViewModel.includes("reclaimedRaw"), "EngineStatus must normalize reclaimed memory before presentation");

const sessionSummary = read("src/frontend/src/product/session/SessionSummary.tsx");
assert(sessionSummary.includes("aria-labelledby"), "SessionSummary must expose a labelled section");
assert(sessionSummary.includes("buildSessionSummaryViewModel"), "SessionSummary must render from its view model");

const sessionViewModel = read("src/frontend/src/product/session/sessionViewModel.ts");
for (const field of ["SessionOptimizationActive", "SessionOptimizationGame", "SessionOptimizationFeatureCount", "SessionOptimizationMemoryReserveMB", "SessionOptimizationLoadShieldActive", "LowImpactRuntimeActive", "NetworkUdpGuardActive", "ShaderBoostState"]) {
  assert((sessionViewModel + telemetryPresenter).includes(field), `SessionSummary view model must consume backend field ${field}`);
}
for (const label of ["CPU", "RAM", "Rede", "Shaders", "I/O", "UI"]) {
  assert(sessionViewModel.includes(label), `SessionSummary feature label ${label} is missing`);
}

const liveManager = read("src/frontend/src/product/manager/LiveManager.tsx");
assert(liveManager.includes("aria-labelledby"), "LiveManager must expose a labelled section");
assert(liveManager.includes("buildLiveManagerViewModel"), "LiveManager must render from its view model");
assert(liveManager.includes('action: "apply"'), "LiveManager must use typed optimize command");

const liveManagerViewModel = read("src/frontend/src/product/manager/managerViewModel.ts");
for (const field of ["Rows", "Apps", "SessionOptimizationAdaptiveIntensity", "SessionOptimizationAdaptiveReason", "CurrentGame", "SessionOptimizationGame", "NetworkUdpGuardActive", "LowImpactRuntimeActive"]) {
  assert(liveManagerViewModel.includes(field), `LiveManager view model must consume backend field ${field}`);
}
for (const label of ["Gerenciador ao vivo", "Por que", "Automático", "Protegido", "CPU", "RAM", "I/O"]) {
  assert(liveManagerViewModel.includes(label) || liveManager.includes(label), `LiveManager label ${label} is missing`);
}

const optimizationCenter = read("src/frontend/src/product/optimization/OptimizationCenter.tsx");
assert(optimizationCenter.includes("aria-labelledby"), "OptimizationCenter must expose a labelled section");
assert(optimizationCenter.includes("buildOptimizationCenterViewModel"), "OptimizationCenter must render from its view model");
assert(optimizationCenter.includes("return null"), "OptimizationCenter must stay hidden when no applicable recommendations exist");

const optimizationViewModel = read("src/frontend/src/product/optimization/optimizationViewModel.ts");
for (const field of ["SystemIntegrity", "SystemIntegrityRecommendations", "SystemIntegritySafeRecommendationCount", "SystemIntegrityOptionalRecommendationCount", "SystemIntegrityExperimentalRecommendationCount", "SystemIntegrityRestartRecommendationCount", "CanApply", "SelectedByDefault", "RequiresRestart", "BackupRequired"]) {
  assert(optimizationViewModel.includes(field), `OptimizationCenter view model must consume backend field ${field}`);
}
for (const label of ["Recomendações para este PC", "Selecionar seguras", "Detalhes técnicos", "Valor atual", "Valor sugerido"]) {
  assert(optimizationViewModel.includes(label) || optimizationCenter.includes(label), `OptimizationCenter label ${label} is missing`);
}

const themeGallery = read("src/frontend/src/design-system/gallery/ThemeGallery.tsx");
for (const token of ["--color-canvas", "--color-surface", "--accent-primary", "--success", "--warning", "--danger", "--info", "--indigo"]) {
  assert(themeGallery.includes(token), `ThemeGallery token sample ${token} is missing`);
}
for (const label of ["Galeria de tema", "Tipografia", "Botões", "Estados", "Métricas", "Tokens"]) {
  assert(themeGallery.includes(label), `ThemeGallery label ${label} is missing`);
}
assert(themeGallery.includes("SegmentedControl"), "ThemeGallery must include segmented control sample");
assert(themeGallery.includes("disabled"), "ThemeGallery must include disabled control sample");
const app = read("src/frontend/src/app/App.tsx");
for (const route of ["GameLibrary", "ActivityPage", "SystemPage", "SettingsPage"]) {
  assert(app.includes(route), `App route integration ${route} is missing`);
}

const activityPage = read("src/frontend/src/product/pages/ActivityPage.tsx");
assert(activityPage.includes("MotorActivity"), "ActivityPage must reuse MotorActivity");
assert(activityPage.includes("aria-labelledby"), "ActivityPage must expose a labelled section");

const systemPage = read("src/frontend/src/product/pages/SystemPage.tsx");
const systemPageViewModel = read("src/frontend/src/product/pages/systemPageViewModel.ts");
for (const field of ["CoreServiceRunning", "MemoryStabilityState", "LowImpactRuntimeActive"]) {
  assert(systemPageViewModel.includes(field), `SystemPage view model must consume backend field ${field}`);
}
assert(systemPageViewModel.includes("buildOptimizationCenterViewModel"), "SystemPage view model must consume normalized SystemIntegrity recommendations");
assert(systemPage.includes("OptimizationCenter"), "SystemPage must reuse OptimizationCenter");
assert(systemPage.includes("buildSystemPageViewModel"), "SystemPage must render from its consumer-facing view model");
assert(systemPage.includes('data-ui="system-consumer-view"'), "SystemPage must expose its production consumer surface to visual guards");
for (const internalSurface of ["CoreServiceSummary", "LowImpactRuntimeReason", 'action: "log"', 'action: "folder"', 'action: "config"', 'action: "github"']) {
  assert(!systemPage.includes(internalSurface), `SystemPage must not expose internal maintenance surface ${internalSurface}`);
}
for (const consumerLabel of ["Saúde do Smart Nap", "Impacto do Smart Nap", "Ajustes do sistema", "Nenhuma recomendação pendente"]) {
  assert(systemPage.includes(consumerLabel) || systemPageViewModel.includes(consumerLabel), `SystemPage consumer label ${consumerLabel} is missing`);
}

const settingsPage = read("src/frontend/src/product/pages/SettingsPage.tsx");
for (const action of ['action: "setThemeMode"', 'action: "toggleMotor"', 'action: "restore"', 'action: "toggleStartup"', 'action: "checkUpdate"']) {
  assert(settingsPage.includes(action), `SettingsPage command ${action} is missing`);
}
assert(settingsPage.includes("isStartupEnabled(state)"), "Settings must use the shared startup selector");
assert(!settingsPage.includes("ThemeGallery"), "SettingsPage must not expose development galleries in production");
assert(!settingsPage.includes("ui.react"), "SettingsPage must not expose migration feature flags in production");
assert(!settingsPage.includes("Fundacao paralela"), "SettingsPage must not describe itself as parallel preview");
assert(!settingsPage.includes("sem substituir"), "SettingsPage must not point back to replaced production screens");
for (const label of ["Aparência", "Configurações", "Inicialização", "Atualizações"]) {
  assert(settingsPage.includes(label), `SettingsPage label ${label} is missing`);
}
const gameLibrary = read("src/frontend/src/product/games/GameLibrary.tsx");
assert(gameLibrary.includes("aria-labelledby"), "GameLibrary must expose a labelled section");
assert(gameLibrary.includes("buildGameLibraryViewModel"), "GameLibrary must render from its view model");
for (const action of ['action: "refreshGames"', 'action: "selectGameFolder"', 'action: "applyGamePreset"', 'action: "restoreGamePreset"']) {
  assert(gameLibrary.includes(action), `GameLibrary command ${action} is missing`);
}

const gameLibraryViewModel = read("src/frontend/src/product/games/gameLibraryViewModel.ts");
for (const field of ["GamePresets", "SafeOptimizations", "ExperimentalOptimizations", "DetectedPath", "Running", "PresetApplied", "CoverDataUrl"]) {
  assert(gameLibraryViewModel.includes(field), `GameLibrary view model must consume backend field ${field}`);
}
for (const label of ["Biblioteca de jogos", "Aplicar preset", "Escolher pasta", "Receitas revisadas"]) {
  assert(gameLibraryViewModel.includes(label) || gameLibrary.includes(label), `GameLibrary label ${label} is missing`);
}
const motorActivity = read("src/frontend/src/product/activity/MotorActivity.tsx");
assert(motorActivity.includes("data-log-row"), "MotorActivity must expose stable log rows for overlap checks");
assert(motorActivity.includes("<ol"), "MotorActivity must render a semantic ordered activity list");

const activityViewModel = read("src/frontend/src/product/activity/activityViewModel.ts");
for (const field of ["Events", "Logs", "TopApp", "Result", "NetworkUdpGuardActive", "NetworkUdpGuardProcessCount"]) {
  assert(activityViewModel.includes(field), `MotorActivity view model must consume backend field ${field}`);
}
for (const helper of ["parsePairs", "collapseRepeated", "normalizeEvent", "buildMotorActivityViewModel"]) {
  assert(activityViewModel.includes(helper), `MotorActivity normalization helper ${helper} is missing`);
}
assert(!/VirtualList|FixedSizeList|VariableSizeList|useVirtualizer|estimateSize|rowHeight|itemSize/.test(activityViewModel + motorActivity), "MotorActivity must not use virtualized fixed-height rows");
assert(!app.includes("fundacao paralela"), "React app copy must not describe the UI as a parallel preview");
assert(!app.includes("Dashboard atual ainda e o padrao"), "React app copy must not point back to the legacy dashboard");
const sidebar = read("src/frontend/src/app/Sidebar.tsx");
assert(sidebar.includes("aria-current"), "Sidebar must expose active navigation state");

const frontendFiles = [];
function walk(directory) {
  for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
    const full = path.join(directory, entry.name);
    if (entry.isDirectory()) walk(full);
    else if (/\.(ts|tsx|css)$/.test(entry.name)) frontendFiles.push(full);
  }
}
walk(frontendRoot);

const bannedPatterns = [
  /powershell/i,
  /child_process/i,
  /reg\.exe/i,
  /sc\.exe/i,
  /fsutil/i,
  /powercfg/i,
  /SetPriorityClass/i,
  /SetProcessInformation/i,
  /CreateMemoryResourceNotification/i,
  /innerHTML/,
  /querySelector/,
  /classList/
];

for (const file of frontendFiles) {
  const source = fs.readFileSync(file, "utf8");
  for (const pattern of bannedPatterns) {
    assert(!pattern.test(source), `${path.relative(root, file)} contains banned frontend pattern ${pattern}`);
  }
}

if (errors.length) {
  console.error(errors.join("\n"));
  process.exit(1);
}

console.log(`frontend contract guard ok (${frontendFiles.length} files)`);
