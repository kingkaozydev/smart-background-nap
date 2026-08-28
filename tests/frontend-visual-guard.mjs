import { spawn } from "node:child_process";
import { createServer } from "node:http";
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";

const root = process.cwd();
const frontendRoot = path.join(root, "build", "frontend");
const chromePath = process.env.CHROME_PATH || "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe";
const outputRoot = process.env.SMARTNAP_FRONTEND_QA_OUT || (existsSync("D:\\")
  ? "D:\\CodexBuildData\\SmartBackgroundNap\\modern-frontend-qa"
  : path.join(root, "build", "modern-frontend-qa"));
const logoPath = path.join(root, "assets", "smart-nap-logo-v2.png");

if (!existsSync(path.join(frontendRoot, "index.html"))) throw new Error("Modern frontend build is missing. Run the Vite build first.");
if (!existsSync(chromePath)) throw new Error(`Chrome not found: ${chromePath}`);
mkdirSync(outputRoot, { recursive: true });

const sleep = milliseconds => new Promise(resolve => setTimeout(resolve, milliseconds));

class DevToolsClient {
  constructor(socket) {
    this.socket = socket;
    this.nextId = 1;
    this.pending = new Map();
    socket.addEventListener("message", event => {
      const message = JSON.parse(event.data);
      if (!message.id || !this.pending.has(message.id)) return;
      const pending = this.pending.get(message.id);
      this.pending.delete(message.id);
      if (message.error) pending.reject(new Error(message.error.message || JSON.stringify(message.error)));
      else pending.resolve(message.result || {});
    });
  }

  send(method, params = {}) {
    const id = this.nextId++;
    this.socket.send(JSON.stringify({ id, method, params }));
    return new Promise((resolve, reject) => {
      this.pending.set(id, { resolve, reject });
      setTimeout(() => {
        if (!this.pending.has(id)) return;
        this.pending.delete(id);
        reject(new Error(`DevTools timeout: ${method}`));
      }, 12000);
    });
  }
}

async function fetchJson(url, tries = 60) {
  let failure;
  for (let attempt = 0; attempt < tries; attempt += 1) {
    try {
      const response = await fetch(url);
      if (response.ok) return response.json();
      failure = new Error(`HTTP ${response.status}`);
    } catch (error) {
      failure = error;
    }
    await sleep(120);
  }
  throw failure || new Error(`Could not fetch ${url}`);
}

function contentType(filePath) {
  const extension = path.extname(filePath).toLowerCase();
  if (extension === ".html") return "text/html; charset=utf-8";
  if (extension === ".js") return "text/javascript; charset=utf-8";
  if (extension === ".css") return "text/css; charset=utf-8";
  if (extension === ".png") return "image/png";
  return "application/octet-stream";
}

function startStaticServer() {
  const server = createServer((request, response) => {
    const pathname = new URL(request.url || "/", "http://127.0.0.1").pathname;
    if (pathname === "/qa-logo.png" && existsSync(logoPath)) {
      response.writeHead(200, { "Content-Type": "image/png", "Cache-Control": "no-store" });
      response.end(readFileSync(logoPath));
      return;
    }

    const relative = pathname === "/" ? "index.html" : decodeURIComponent(pathname.slice(1));
    const filePath = path.resolve(frontendRoot, relative);
    if (!filePath.startsWith(path.resolve(frontendRoot) + path.sep) && filePath !== path.resolve(frontendRoot, "index.html")) {
      response.writeHead(403).end();
      return;
    }
    if (!existsSync(filePath)) {
      response.writeHead(404).end();
      return;
    }
    response.writeHead(200, { "Content-Type": contentType(filePath), "Cache-Control": "no-store" });
    response.end(readFileSync(filePath));
  });

  return new Promise(resolve => {
    server.listen(0, "127.0.0.1", () => resolve({ server, port: server.address().port }));
  });
}

function appRow(name, policy, score, cpu, bursts, instances, role) {
  return {
    Key: name.toLowerCase(), Name: name, ProcessName: `${name.toLowerCase()}.exe`, Path: `C:\\Apps\\${name}\\${name}.exe`,
    Policy: policy, PolicySource: policy === "Auto" ? "Aprendizado local" : "Regra manual", Score: String(score), Cpu: String(cpu),
    Bursts: String(bursts), InstanceCount: instances, Role: role, Action: `Nap: ${policy} · CPU · RAM · I/O`,
    BehaviorReason: "Pressão de memória e jogo em primeiro plano.", BehaviorConfidence: 0.94
  };
}

function game(id, name, platform, running, applied, tier, accent) {
  return {
    Id: id, Name: name, ShortName: name, Platform: platform, Installed: true, Running: running, PresetApplied: applied,
    Tier: tier, Summary: "Receita revisada para preservar frame pacing, cache e estabilidade sem alterar o gameplay.",
    DetectedPath: `D:\\Games\\${name}\\${id}.exe`, Accent: accent,
    SafeOptimizations: ["Proteger o processo principal", "Reduzir concorrência de I/O", "Preservar cache gráfico saudável"],
    ExperimentalOptimizations: ["Warmup assistido após atualização", "Contenção avançada de auxiliares"]
  };
}

function mockState(origin, theme) {
  const timestamp = new Date().toISOString();
  const logs = [`LIVE 12:09:27 next 03:47 event now`, ...Array.from({ length: 14 }, (_, index) => ({
    id: `event-${index}`,
    timestamp,
    category: index % 3 === 0 ? "memory" : index % 3 === 1 ? "status" : "game",
    title: index === 0 ? "Proteção de memória reforçada" : index === 1 ? "Sessão otimizada" : `Atividade registrada ${index + 1}`,
    summary: index === 2 ? "DescriÃ§Ã£o antiga reparada antes de chegar ao componente." : "O conteúdo ocupa a própria altura e o próximo registro começa somente depois dele.",
    severity: index % 5 === 0 ? "warning" : "info"
  }))];

  return {
    AppVersion: "0.12.0-qa", ThemeMode: theme, WindowMaterialMode: "solid", EffectiveWindowMaterial: "solid", WindowMaterialSupported: true, Language: "pt-BR", Logo: `${origin.replace(/\/$/, "")}/qa-logo.png`, FirstRun: false,
    AutoMode: true, StartupInstalled: true, MotorPaused: false, Busy: false, CanStop: false,
    CurrentGame: "Battlefield 6", SessionMode: "Competitive", IntentName: "Jogo em foco", IntentConfidence: 0.94,
    ProtectedApps: 12, AppCount: 12, ProcessCount: 32, Managed: "12 apps", Reclaimed: "245,4 MB", FreeMemoryMB: 18432,
    AvailableMemoryText: "18 GB livres", NextPass: "4 s", LastEventAge: "agora", LastRun: "agora", Wake: "Ativo", Heartbeat: "12:09:27",
    Detail: "Foreground priorizado, rede observada e cache gráfico acompanhado.", RunState: "Monitorando",
    Learning: true, LearningProfiles: 7, AdaptiveExclusions: true,
    NetworkUdpGuard: true, NetworkUdpGuardActive: true, NetworkUdpGuardGame: "Battlefield 6", NetworkUdpGuardProcessCount: 15,
    ShaderBoostEnabled: true, ShaderBoostState: "Cache preparado", ShaderBoostReadiness: 85,
    SessionOptimizationActive: true, SessionOptimizationGame: "Battlefield 6", SessionOptimizationFeatureCount: 6,
    SessionOptimizationAppCount: 12, SessionOptimizationProcessCount: 32, SessionOptimizationMemoryReserveMB: 1434,
    SessionOptimizationLoadShieldActive: false, SessionOptimizationCpuState: "Protected", SessionOptimizationStorageState: "Normal",
    SessionOptimizationAdaptiveIntensity: "Forte", SessionOptimizationAdaptiveReason: "Pressão de memória + jogo em primeiro plano",
    MemoryStabilityAvailable: true, MemoryStabilityRelevant: true, MemoryStabilityState: "Protegida", MemoryStabilitySummary: "Margem da sessÃ£o preservada &amp; validada.",
    LowImpactRuntimeAvailable: true, LowImpactRuntimeActive: true, LowImpactRuntimeReason: "Jogo em execução", LowImpactRuntimeCadenceSeconds: 4,
    CoreServiceRunning: true, CoreServiceHealth: "Healthy", CoreServiceSummary: "Serviço operacional",
    ManualPolicyCount: 5, PermissionDeniedCount: 0, EnergyIdleGuardEnabled: true, EnergyIdleGuardMinutes: 12,
    Rows: [
      appRow("Chrome", "Balanced", "1482,8", "8,2", 126, 11, "Navegador"),
      appRow("Discord", "Protect", "468,4", "1,4", 36, 6, "Chat e áudio"),
      appRow("EA App", "Light", "128,2", "0,5", 8, 7, "Launcher do jogo"),
      appRow("Lightshot", "Auto", "12,0", "0,0", 0, 1, "Mídia"),
      appRow("Updater Helper", "Deep", "18,0", "0,1", 0, 2, "Atualizador")
    ],
    Logs: logs, Events: [], TopApp: "Chrome Background Tabs", Result: "245,4 MB", MemoryPressure: "Elevated",
    GameBetaWelcome: false,
    GamePresets: [
      game("battlefield-6", "Battlefield 6", "EA App", true, true, "Competitive FPS", "#ff9f0a"),
      game("counter-strike-2", "Counter-Strike 2", "Steam", false, false, "Competitive Shooter", "#5856d6"),
      game("eafc-26", "EA SPORTS FC 26", "Steam", false, false, "Sports Online", "#00c7be"),
      game("valorant", "VALORANT", "Riot Client", false, false, "Tactical FPS", "#ff375f")
    ],
    SystemIntegrityState: "Attention", SystemIntegritySummary: "2 recomendações para revisar", SystemIntegrityRecommendationCount: 2,
    SystemIntegritySafeRecommendationCount: 1, SystemIntegrityOptionalRecommendationCount: 1,
    SystemIntegrityRecommendations: [
      { Id: "mmcss", Tier: "Safe", Title: "Responsividade multimídia", Summary: "Uma configuração foi alterada por outro software.", Category: "Windows", SelectedByDefault: true, CanApply: true, RequiresAdmin: true, BackupRequired: true, Reversible: true, Backup: "Snapshot do Registro antes de alterar." },
      { Id: "trim", Tier: "Optional", Title: "Política de armazenamento", Summary: "Validar TRIM e o tipo do volume antes de aplicar.", Category: "Armazenamento", SelectedByDefault: false, CanApply: true, RequiresAdmin: true, BackupRequired: true, Reversible: true, Restart: "Não" }
    ],
    UpdateAutoChecks: true, UpdateAvailable: false, UpdateChecking: false, PostUpdateNotice: false
  };
}

const scenarios = [
  { name: "dashboard-light-1920", width: 1920, height: 1080, theme: "light", route: "Início" },
  { name: "dashboard-idle-light-1920", width: 1920, height: 1080, theme: "light", route: "Início", sessionIdle: true },
  { name: "dashboard-dark-1920", width: 1920, height: 1080, theme: "dark", route: "Início" },
  { name: "dashboard-light-1366", width: 1366, height: 768, theme: "light", route: "Início" },
  { name: "dashboard-dark-1366", width: 1366, height: 768, theme: "dark", route: "Início" },
  { name: "dashboard-mica-light-1366", width: 1366, height: 768, theme: "light", material: "mica", route: "Início" },
  { name: "dashboard-acrylic-dark-1366", width: 1366, height: 768, theme: "dark", material: "acrylic", route: "Início" },
  { name: "dashboard-light-1024", width: 1024, height: 768, theme: "light", route: "Início" },
  { name: "dashboard-dark-800", width: 800, height: 720, theme: "dark", route: "Início" },
  { name: "dashboard-light-compact", width: 700, height: 820, theme: "light", route: "Início" },
  { name: "games-light-1920", width: 1920, height: 1080, theme: "light", route: "Biblioteca de jogos" },
  { name: "games-dark-1366", width: 1366, height: 768, theme: "dark", route: "Biblioteca de jogos" },
  { name: "activity-dark-1366", width: 1366, height: 768, theme: "dark", route: "Atividade" },
  { name: "system-light-1366", width: 1366, height: 768, theme: "light", route: "Sistema" },
  { name: "system-dark-1366", width: 1366, height: 768, theme: "dark", route: "Sistema" },
  { name: "system-light-800", width: 800, height: 720, theme: "light", route: "Sistema" },
  { name: "settings-dark-1366", width: 1366, height: 768, theme: "dark", route: "Configurações" },
  { name: "theme-popover-light-1366", width: 1366, height: 768, theme: "light", route: "Início", openTheme: true },
  { name: "language-popover-dark-1366", width: 1366, height: 768, theme: "dark", route: "Início", openLanguage: true },
  { name: "updates-loading-dark-1366", width: 1366, height: 768, theme: "dark", route: "Início", openUpdates: true, updateChecking: true },
  { name: "preset-loading-light-1366", width: 1366, height: 768, theme: "light", route: "Biblioteca de jogos", presetLoading: true },
  { name: "preset-dense-light-1134", width: 1134, height: 854, theme: "light", route: "Biblioteca de jogos", presetOpen: true, presetDense: true },
  { name: "preset-dense-dark-1134", width: 1134, height: 854, theme: "dark", route: "Biblioteca de jogos", presetOpen: true, presetDense: true },
  { name: "startup-loading-light-1366", width: 1366, height: 768, theme: "light", route: "Início", skipState: true },
  { name: "first-run-light-1366", width: 1366, height: 768, theme: "light", route: "Início", firstRun: true },
  { name: "dashboard-russian-dark-1366", width: 1366, height: 768, theme: "dark", route: "Início", language: "ru-RU" }
];

async function evaluate(client, expression) {
  const response = await client.send("Runtime.evaluate", { expression, returnByValue: true, awaitPromise: true });
  if (response.exceptionDetails) {
    const description = response.exceptionDetails.exception?.description
      || response.exceptionDetails.exception?.value
      || response.exceptionDetails.text
      || "Runtime evaluation failed";
    throw new Error(String(description));
  }
  return response.result?.value;
}

async function runMotionChecks(client, scenario, state) {
  const checks = {};

  if (scenario.name === "dashboard-light-1920") {
    Object.assign(checks, await evaluate(client, `(async () => {
      const wait = milliseconds => new Promise(resolve => setTimeout(resolve, milliseconds));
      const optimize = [...document.querySelectorAll('button')].find(button => button.textContent?.includes('Otimizar agora'));
      if (optimize) {
        const rect = optimize.getBoundingClientRect();
        optimize.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, button: 0, pointerId: 51, clientX: rect.left + rect.width / 2, clientY: rect.top + rect.height / 2 }));
        optimize.dispatchEvent(new PointerEvent('pointerup', { bubbles: true, button: 0, pointerId: 51, clientX: rect.left + rect.width / 2, clientY: rect.top + rect.height / 2 }));
      }
      await wait(24);
      const buttonRelease = Boolean(optimize?.getAnimations().some(animation => animation.id === 'sn-button-release'));

      const appearance = document.querySelector('button[aria-label="Aparência"]');
      appearance?.click();
      await wait(24);
      const popoverOrigin = Boolean(document.querySelector('[role="menu"]')?.getAnimations().length);
      appearance?.click();

      document.querySelector('button[aria-label="Biblioteca de jogos"]')?.click();
      await wait(24);
      const sidebarTravel = Boolean(document.querySelector('aside nav > span')?.getAnimations().some(animation => animation.id === 'sn-sidebar-settle'));
      return { buttonRelease, popoverOrigin, sidebarTravel };
    })()`));
  }

  if (scenario.name === "games-light-1920") {
    checks.segmentedTravel = await evaluate(client, `(async () => {
      const target = [...document.querySelectorAll('[role="radiogroup"] button[role="radio"]')].find(button => button.textContent?.trim() === 'Instalados');
      target?.click();
      await new Promise(resolve => setTimeout(resolve, 24));
      return Boolean(target?.closest('[role="radiogroup"]')?.querySelector('span')?.getAnimations().some(animation => animation.id === 'sn-segmented-settle'));
    })()`);
  }

  if (scenario.name === "settings-dark-1366") {
    await evaluate(client, `window.smartNapUpdate(${JSON.stringify({ ...state, UpdateAutoChecks: !state.UpdateAutoChecks })})`);
    await sleep(24);
    checks.switchSettle = await evaluate(client, `[...document.querySelectorAll('[role="switch"] span')].some(knob => knob.getAnimations().some(animation => animation.id === 'sn-switch-settle'))`);
  }

  return checks;
}

async function runFloatingMenuChecks(client, scenario) {
  const targetValue = scenario.openTheme ? "light" : scenario.openLanguage ? "en-US" : "";
  if (!targetValue) return {};

  const hitTest = await evaluate(client, `(() => {
    const menu = document.querySelector('[data-floating-menu]');
    const target = menu?.querySelector('[data-menu-value=${JSON.stringify(targetValue)}]');
    if (!menu || !target) return { portaled: false, hitTarget: false, interactive: false, coordinates: null };
    const rect = target.getBoundingClientRect();
    const x = rect.left + rect.width / 2;
    const y = rect.top + rect.height / 2;
    const hit = document.elementFromPoint(x, y);
    return {
      portaled: menu.parentElement === document.body,
      hitTarget: hit === target || Boolean(hit?.closest('[data-menu-value]') === target),
      interactive: getComputedStyle(target).pointerEvents !== 'none',
      coordinates: { x, y }
    };
  })()`);

  if (hitTest.coordinates) {
    await client.send("Input.dispatchMouseEvent", { type: "mousePressed", x: hitTest.coordinates.x, y: hitTest.coordinates.y, button: "left", buttons: 1, clickCount: 1 });
    await client.send("Input.dispatchMouseEvent", { type: "mouseReleased", x: hitTest.coordinates.x, y: hitTest.coordinates.y, button: "left", buttons: 0, clickCount: 1 });
    await sleep(80);
  }

  return {
    portaled: hitTest.portaled,
    hitTarget: hitTest.hitTarget,
    interactive: hitTest.interactive,
    closedAfterClick: await evaluate(client, `!document.querySelector('[data-floating-menu]')`)
  };
}

async function runScenario(client, origin, scenario) {
  await client.send("Emulation.setDeviceMetricsOverride", { width: scenario.width, height: scenario.height, deviceScaleFactor: 1, mobile: false, screenWidth: scenario.width, screenHeight: scenario.height });
  if (scenario.skipState) await evaluate(client, `localStorage.setItem('smartNap.themeMode', ${JSON.stringify(scenario.theme)})`);
  await client.send("Page.navigate", { url: origin });
  await sleep(240);
  const state = mockState(origin, scenario.theme);
  if (scenario.material) {
    state.WindowMaterialMode = scenario.material;
    state.EffectiveWindowMaterial = scenario.material;
  }
  if (scenario.firstRun) state.FirstRun = true;
  if (scenario.language) state.Language = scenario.language;
  if (scenario.updateChecking) state.UpdateChecking = true;
  if (scenario.sessionIdle) {
    state.CurrentGame = "";
    state.SessionOptimizationActive = false;
    state.SessionOptimizationGame = "";
    state.SessionOptimizationFeatureCount = 0;
    state.SessionOptimizationMemoryReserveMB = 0;
    state.NetworkUdpGuardActive = false;
    state.NetworkUdpGuardGame = "";
    state.ShaderBoostGame = "";
    state.Heartbeat = "12:09:27";
  }
  if (scenario.presetDense) {
    state.GamePresets[0].SafeOptimizations = [
      "FC setup sanity: detectar arquivo de settings e fazer backup",
      "Stutter guard: cap de FPS por Hz e estabilidade de cutscenes",
      "EA/Steam overlay guard: reduzir overlays e downloads durante partida",
      "Shader/cache refresh guiado após update de driver ou patch",
      "CPU/GPU balance: crowd, hair e cloth em perfil de desempenho",
      "Fullscreen e Hz corretos sem mexer em câmera, controle ou gameplay"
    ];
  }
  if (!scenario.skipState) await evaluate(client, `window.smartNapUpdate(${JSON.stringify(state)})`);
  await sleep(480);
  if (!scenario.skipState && scenario.route !== "Início") {
    await evaluate(client, `document.querySelector('button[aria-label=${JSON.stringify(scenario.route)}]')?.click()`);
    await sleep(420);
  }
  if (scenario.openTheme) {
    await evaluate(client, `document.querySelector('button[aria-label="Aparência"]')?.click()`);
    await sleep(120);
  }
  if (scenario.openLanguage) {
    await evaluate(client, `[...document.querySelectorAll('button')].find(button => button.textContent?.includes('Português BR'))?.click()`);
    await sleep(120);
  }
  if (scenario.openUpdates) {
    await evaluate(client, `[...document.querySelectorAll('button')].find(button => button.textContent?.includes('Procurar atualizações'))?.click()`);
    await sleep(180);
  }
  if (scenario.presetLoading || scenario.presetOpen) {
    const applyPreset = scenario.presetLoading
      ? "[...document.querySelectorAll('button')].find(button => button.textContent?.trim() === 'Aplicar preset')?.click(); await wait(120);"
      : "";
    await evaluate(client, `(async () => {
      const wait = milliseconds => new Promise(resolve => setTimeout(resolve, milliseconds));
      [...document.querySelectorAll('button')].find(button => button.textContent?.trim() === 'Gerenciar')?.click();
      await wait(140);
      ${applyPreset}
    })()`);
  }
  const result = await evaluate(client, `(() => {
    const bodyText = document.body.innerText;
    const buttons = [...document.querySelectorAll('button')].filter(element => element.getClientRects().length);
    const clippedButtons = buttons.filter(element => element.scrollWidth > element.clientWidth + 2 || element.scrollHeight > element.clientHeight + 2).map(element => element.textContent.trim().slice(0, 80));
    const navRows = [...document.querySelectorAll('aside nav button')].map(element => element.getBoundingClientRect());
    const rectanglesOverlap = (left, right) => left.right > right.left + .5 && left.left < right.right - .5 && left.bottom > right.top + .5 && left.top < right.bottom - .5;
    const unstableNav = navRows.some((rect, index) => index && rectanglesOverlap(navRows[index - 1], rect));
    const logRows = [...document.querySelectorAll('[data-log-row]')].map(element => element.getBoundingClientRect());
    const rawIsoTimestampVisible = [...document.querySelectorAll('[data-log-row]')].some(element => /\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}/.test(element.textContent || ''));
    const logOverlap = logRows.some((rect, index) => index && navSafeBottom(logRows[index - 1]) > rect.top + .5);
    const pageTitle = document.querySelector('main h2');
    const pageTitleStyle = pageTitle ? getComputedStyle(pageTitle) : null;
    const pageTitleRect = pageTitle?.getBoundingClientRect();
    const intro = pageTitle?.closest('section');
    const introStyle = intro ? getComputedStyle(intro) : null;
    const introRect = intro?.getBoundingClientRect();
    const main = document.querySelector('main');
    const mainStyle = main ? getComputedStyle(main) : null;
    const mainRows = main ? [...main.children].map(child => child.getBoundingClientRect()) : [];
    const mainOverlap = mainRows.some((rect, index) => index && mainRows[index - 1].bottom > rect.top + .5);
    const sessionSummaryRect = document.querySelector('[data-ui="session-summary"]')?.getBoundingClientRect();
    const operations = document.querySelector('[data-ui="dashboard-operations"]');
    const operationsRect = operations?.getBoundingClientRect();
    const operationCardRects = operations ? [...operations.children].map(element => element.getBoundingClientRect()) : [];
    const topbarRect = document.querySelector('[data-ui="topbar"]')?.getBoundingClientRect();
    const topbarBrandRect = document.querySelector('[data-ui="topbar-brand"]')?.getBoundingClientRect();
    const topbarActionsRect = document.querySelector('[data-ui="topbar-actions"]')?.getBoundingClientRect();
    const dialogs = [...document.querySelectorAll('[role="dialog"]')]
      .filter(element => element.getClientRects().length)
      .map(element => {
        const rect = element.getBoundingClientRect();
        return {
          label: element.getAttribute('aria-label') || '',
          top: rect.top,
          bottom: rect.bottom,
          centerY: rect.top + rect.height / 2
        };
      });
    const presetScroll = document.querySelector('[data-ui="preset-scroll"]');
    const presetFooter = document.querySelector('[data-ui="preset-footer"]');
    const presetAdvanced = document.querySelector('[data-ui="preset-advanced-toggle"]');
    const presetOptions = [...document.querySelectorAll('[data-ui="preset-option"]')];
    const presetInitialScrollTop = presetScroll?.scrollTop ?? 0;
    if (presetScroll) presetScroll.scrollTop = presetScroll.scrollHeight;
    const presetScrollRect = presetScroll?.getBoundingClientRect();
    const presetFooterRect = presetFooter?.getBoundingClientRect();
    const presetAdvancedRect = presetAdvanced?.getBoundingClientRect();
    const presetOptionRects = presetOptions.map(element => element.getBoundingClientRect());
    const lastSafeOption = [...document.querySelectorAll('[data-ui="preset-safe-options"] [data-ui="preset-option"]')].at(-1)?.getBoundingClientRect();
    const parseColor = value => {
      const match = value.match(/rgba?\\(\\s*([\\d.]+)[, ]+\\s*([\\d.]+)[, ]+\\s*([\\d.]+)(?:\\s*[,/]\\s*([\\d.]+))?\\s*\\)/i);
      return match ? { red: Number(match[1]), green: Number(match[2]), blue: Number(match[3]), alpha: match[4] === undefined ? 1 : Number(match[4]) } : null;
    };
    const blend = (foreground, background) => {
      const alpha = foreground.alpha + background.alpha * (1 - foreground.alpha);
      if (!alpha) return { red: 0, green: 0, blue: 0, alpha: 0 };
      return {
        red: (foreground.red * foreground.alpha + background.red * background.alpha * (1 - foreground.alpha)) / alpha,
        green: (foreground.green * foreground.alpha + background.green * background.alpha * (1 - foreground.alpha)) / alpha,
        blue: (foreground.blue * foreground.alpha + background.blue * background.alpha * (1 - foreground.alpha)) / alpha,
        alpha
      };
    };
    const backgroundFor = element => {
      const layers = [];
      for (let current = element; current instanceof Element; current = current.parentElement) {
        const color = parseColor(getComputedStyle(current).backgroundColor);
        if (color?.alpha) layers.push(color);
      }
      let result = document.documentElement.dataset.theme === 'dark'
        ? { red: 5, green: 5, blue: 5, alpha: 1 }
        : { red: 245, green: 245, blue: 247, alpha: 1 };
      for (let index = layers.length - 1; index >= 0; index -= 1) result = blend(layers[index], result);
      return result;
    };
    const luminance = color => {
      const channels = [color.red, color.green, color.blue].map(channel => {
        const normalized = channel / 255;
        return normalized <= .03928 ? normalized / 12.92 : ((normalized + .055) / 1.055) ** 2.4;
      });
      return channels[0] * .2126 + channels[1] * .7152 + channels[2] * .0722;
    };
    const contrast = (foreground, background) => {
      const foregroundLum = luminance(blend(foreground, background));
      const backgroundLum = luminance(background);
      return (Math.max(foregroundLum, backgroundLum) + .05) / (Math.min(foregroundLum, backgroundLum) + .05);
    };
    const lowContrastButtons = buttons.flatMap(button => {
      const background = backgroundFor(button);
      const textOwners = [button, ...button.querySelectorAll('*')].filter(element =>
        [...element.childNodes].some(node => node.nodeType === Node.TEXT_NODE && node.textContent?.trim()) &&
        element.getClientRects().length && getComputedStyle(element).visibility !== 'hidden'
      );
      const threshold = button.disabled || button.getAttribute('aria-disabled') === 'true' ? 3 : 4.5;
      const ratios = textOwners.map(element => {
        const color = parseColor(getComputedStyle(element).color);
        return color ? contrast(color, background) : 99;
      });
      const minimum = ratios.length ? Math.min(...ratios) : 99;
      const minimumIndex = ratios.indexOf(minimum);
      return minimum + .01 < threshold ? [{
        label: button.textContent.trim().slice(0, 60),
        ratio: Number(minimum.toFixed(2)),
        foreground: minimumIndex >= 0 ? getComputedStyle(textOwners[minimumIndex]).color : '',
        background: 'rgb(' + [background.red, background.green, background.blue].map(value => Math.round(value)).join(', ') + ')',
        disabled: button.disabled,
        opacity: getComputedStyle(button).opacity
      }] : [];
    });
    function navSafeBottom(rect) { return rect.bottom; }
    const sessionSummaryText = document.querySelector('[data-ui="session-summary"]')?.innerText ?? '';
    const systemConsumerText = document.querySelector('[data-ui="system-consumer-view"]')?.innerText ?? '';
    const clockUsedAsDuration = bodyText.includes('Tempo de sessão') && bodyText.includes('12:09:27');
    const dashboardTechnicalDetails = document.querySelector('[data-route="dashboard"] [data-ui="event-details"]');
    if (presetScroll) presetScroll.scrollTop = presetInitialScrollTop;
    return {
      bodyWidth: document.body.scrollWidth,
      viewportWidth: document.documentElement.clientWidth,
      clippedButtons,
      lowContrastButtons,
      unstableNav,
      logOverlap,
      rawIsoTimestampVisible,
      clockUsedAsDuration,
      sessionSummaryText,
      systemConsumerText,
      dashboardTechnicalDetails: Boolean(dashboardTechnicalDetails?.getClientRects().length),
      mainOverlap,
      mojibake: /(?:Ã§|Ã£|Ã¡|Ã¢|Ã©|Ãª|Ã­|Ã³|Ã´|Ãµ|Ãº|â€|â€™|â€œ|â€|â€“|â€”|â€¢|Â\u00a0|�)/u.test(bodyText),
      encodedText: /&(?:amp|apos|gt|lt|nbsp|quot|#\d{1,7}|#x[\da-f]{1,6});/iu.test(bodyText),
      theme: document.documentElement.dataset.theme,
      language: document.documentElement.lang,
      title: document.querySelector('main h2, main h3')?.textContent || '',
      firstRunVisible: Boolean(document.querySelector('[role="dialog"][aria-label="Escolha o idioma"]')?.getClientRects().length),
      startupVisible: Boolean(document.querySelector('[data-ui="startup-loading"]')?.getClientRects().length),
      density: {
        sessionHeight: sessionSummaryRect?.height ?? 0,
        operationsTop: operationsRect?.top ?? 0,
        operationCardBottomDelta: operationCardRects.length === 2 ? Math.abs(operationCardRects[0].bottom - operationCardRects[1].bottom) : 0
      },
      topbar: {
        left: topbarRect?.left ?? 0,
        right: topbarRect?.right ?? 0,
        brandRight: topbarBrandRect?.right ?? 0,
        actionsLeft: topbarActionsRect?.left ?? 0,
        overlap: Boolean(topbarBrandRect && topbarActionsRect && rectanglesOverlap(topbarBrandRect, topbarActionsRect))
      },
      dialogs,
      presetLayout: presetScroll ? {
        optionOverlap: presetOptionRects.some((rect, index) => index && rectanglesOverlap(presetOptionRects[index - 1], rect)),
        lastSafeOverlapsAdvanced: Boolean(lastSafeOption && presetAdvancedRect && lastSafeOption.bottom > presetAdvancedRect.top + .5),
        scrollOverlapsFooter: Boolean(presetScrollRect && presetFooterRect && presetScrollRect.bottom > presetFooterRect.top + .5),
        advancedEscapesScroll: Boolean(presetAdvancedRect && presetScrollRect && presetAdvancedRect.bottom > presetScrollRect.bottom + .5),
        footerOpaque: (parseColor(getComputedStyle(presetFooter).backgroundColor)?.alpha ?? 0) > .01,
        footerHeight: presetFooterRect?.height ?? 0,
        scrollHeight: presetScroll.scrollHeight,
        clientHeight: presetScroll.clientHeight,
        clippedOptions: presetOptions.filter(element => element.scrollHeight > element.clientHeight + 1).map(element => element.textContent.trim().slice(0, 60))
      } : null,
      pageTitle: pageTitle ? {
        color: pageTitleStyle?.color,
        display: pageTitleStyle?.display,
        opacity: pageTitleStyle?.opacity,
        width: pageTitleRect?.width,
        height: pageTitleRect?.height,
        top: pageTitleRect?.top,
        bottom: pageTitleRect?.bottom
      } : null,
      intro: intro ? {
        height: introRect?.height,
        scrollHeight: intro.scrollHeight,
        top: introRect?.top,
        bottom: introRect?.bottom,
        display: introStyle?.display,
        gridTemplateRows: introStyle?.gridTemplateRows,
        overflow: introStyle?.overflow,
        children: [...intro.children].map(child => {
          const rect = child.getBoundingClientRect();
          const style = getComputedStyle(child);
          return { tag: child.tagName, top: rect.top, bottom: rect.bottom, height: rect.height, position: style.position };
        })
      } : null,
      mainGrid: main ? {
        display: mainStyle?.display,
        gridTemplateRows: mainStyle?.gridTemplateRows,
        rowGap: mainStyle?.rowGap,
        children: [...main.children].map(child => {
          const rect = child.getBoundingClientRect();
          const style = getComputedStyle(child);
          return { tag: child.tagName, top: rect.top, bottom: rect.bottom, height: rect.height, gridRow: style.gridRow };
        })
      } : null,
      visibleMain: Boolean(document.querySelector('main')?.getClientRects().length)
    };
  })()`);

    const errors = [];
  if (result.bodyWidth > result.viewportWidth + 1) errors.push(`horizontal overflow ${result.bodyWidth} > ${result.viewportWidth}`);
  if (result.clippedButtons.length) errors.push(`clipped buttons: ${result.clippedButtons.join(", ")}`);
  if (result.lowContrastButtons.length) errors.push(`low contrast buttons: ${result.lowContrastButtons.map(item => `${item.label} (${item.ratio}:1)`).join(", ")}`);
  if (result.unstableNav) errors.push("sidebar items overlap");
    if (result.logOverlap) errors.push("log rows overlap");
  if (result.rawIsoTimestampVisible) errors.push("raw ISO timestamp remains visible in log rows");
  if (result.clockUsedAsDuration) errors.push("heartbeat clock is mislabeled as session duration");
  if (result.dashboardTechnicalDetails) errors.push("technical event details leaked into the Dashboard");
    if (result.mainOverlap) errors.push("main sections overlap");
    if (result.intro && result.intro.scrollHeight > result.intro.height + 1) errors.push(`intro content clipped ${result.intro.scrollHeight} > ${result.intro.height}`);
  if (result.mojibake) errors.push("mojibake remains visible");
  if (result.encodedText) errors.push("encoded HTML entity remains visible");
  if (scenario.width > 720 && result.topbar.left < 50) errors.push(`topbar escaped its desktop grid column: left ${result.topbar.left}px`);
  if (result.topbar.overlap) errors.push(`topbar brand overlaps actions: ${result.topbar.brandRight}px > ${result.topbar.actionsLeft}px`);
  if (result.presetLayout?.optionOverlap) errors.push("preset option rows overlap");
  if (result.presetLayout?.lastSafeOverlapsAdvanced) errors.push("preset advanced toggle overlaps the final safe option");
  if (result.presetLayout?.scrollOverlapsFooter) errors.push("preset scroll area overlaps its footer");
  if (result.presetLayout?.advancedEscapesScroll) errors.push("preset advanced toggle escapes the scroll viewport");
  if (result.presetLayout?.footerOpaque) errors.push("preset footer regressed to an opaque rectangular panel");
  if (scenario.presetDense && result.presetLayout?.footerHeight > 60) errors.push(`preset footer wastes vertical space: ${result.presetLayout.footerHeight}px`);
  if (scenario.presetDense && result.presetLayout?.scrollHeight > result.presetLayout?.clientHeight + 1) errors.push(`dense preset still needs avoidable scroll: ${result.presetLayout.scrollHeight}px > ${result.presetLayout.clientHeight}px`);
  if (result.presetLayout?.clippedOptions.length) errors.push(`preset options clip content: ${result.presetLayout.clippedOptions.join(", ")}`);
  if ((scenario.language ?? "pt-BR").toLowerCase().startsWith("pt") && /\b(?:Elevated|now)\b/.test(await evaluate(client, "document.body.innerText"))) errors.push("raw English telemetry remains visible in Portuguese");
  if (scenario.sessionIdle && /Aguardando dados/i.test(result.sessionSummaryText)) errors.push("idle session summary exposes an unresolved data placeholder");
  if (scenario.sessionIdle && /\b(?:0|1)\s+coordenados\b/i.test(result.sessionSummaryText)) errors.push("idle session summary claims resources are coordinated");
  if (scenario.route === "Sistema" && /dashboard-active|Core service|Low Impact Runtime|Abrir log|Abrir pasta|Configuração técnica|Relatório de segurança|GitHub oficial/i.test(result.systemConsumerText)) errors.push("internal maintenance content leaked into the consumer System page");
  if (scenario.route === "Sistema" && !/Saúde do Smart Nap/.test(result.systemConsumerText)) errors.push("consumer System health summary is missing");
  for (const dialog of result.dialogs) {
    if (dialog.top < -1 || dialog.bottom > scenario.height + 1) errors.push(`dialog ${dialog.label || '(unnamed)'} escaped viewport: ${dialog.top}px..${dialog.bottom}px`);
    if (scenario.width > 620 && Math.abs(dialog.centerY - scenario.height / 2) > 18) errors.push(`dialog ${dialog.label || '(unnamed)'} is not viewport-centered: ${dialog.centerY}px`);
  }
  if (scenario.route === "Início" && !scenario.firstRun && scenario.width >= 1200) {
    const operationsLimit = scenario.width >= 1800 ? 450 : 475;
    const sessionLimit = scenario.width >= 1800 ? 230 : 250;
    if (result.density.operationsTop > operationsLimit) errors.push(`dashboard first fold regressed: operations start at ${result.density.operationsTop}px`);
    if (result.density.sessionHeight > sessionLimit) errors.push(`session summary is too tall: ${result.density.sessionHeight}px`);
    if (result.density.operationCardBottomDelta > 72) errors.push(`dashboard columns leave a large dead zone: ${result.density.operationCardBottomDelta}px`);
  }
  if (result.theme !== scenario.theme) errors.push(`theme ${result.theme} != ${scenario.theme}`);
  if (scenario.language && result.language !== scenario.language) errors.push(`language ${result.language} != ${scenario.language}`);
  if (!result.visibleMain || (!scenario.skipState && !result.title)) errors.push("main content is not visible");
  if (scenario.firstRun && !result.firstRunVisible) errors.push("first-run language dialog is not visible");
  if (scenario.skipState && !result.startupVisible) errors.push("startup loading state is not visible");

  const screenshot = await client.send("Page.captureScreenshot", { format: "png", fromSurface: true });
  writeFileSync(path.join(outputRoot, `${scenario.name}.png`), Buffer.from(screenshot.data, "base64"));
  const floatingMenu = await runFloatingMenuChecks(client, scenario);
  for (const [name, passed] of Object.entries(floatingMenu)) {
    if (!passed) errors.push(`floating menu interaction failed: ${name}`);
  }
  const motion = await runMotionChecks(client, scenario, state);
  for (const [name, passed] of Object.entries(motion)) {
    if (!passed) errors.push(`motion check did not start: ${name}`);
  }
  return { ...scenario, result, floatingMenu, motion, errors };
}

async function main() {
  const { server, port: staticPort } = await startStaticServer();
  const debugPort = 9400 + Math.floor(Math.random() * 300);
  const userDataDir = path.join(os.tmpdir(), `smart-nap-modern-${Date.now()}`);
  const chrome = spawn(chromePath, ["--headless=new", "--disable-gpu", "--disable-extensions", `--remote-debugging-port=${debugPort}`, `--user-data-dir=${userDataDir}`, "about:blank"], { stdio: "ignore" });

  try {
    await fetchJson(`http://127.0.0.1:${debugPort}/json/version`);
    const targets = await fetchJson(`http://127.0.0.1:${debugPort}/json/list`);
    const page = targets.find(target => target.type === "page");
    if (!page?.webSocketDebuggerUrl) throw new Error("Chrome did not expose a page target.");
    const socket = new WebSocket(page.webSocketDebuggerUrl);
    await new Promise((resolve, reject) => { socket.addEventListener("open", resolve, { once: true }); socket.addEventListener("error", reject, { once: true }); });
    const client = new DevToolsClient(socket);
    await client.send("Page.enable");
    await client.send("Runtime.enable");

    const origin = `http://127.0.0.1:${staticPort}/`;
    const results = [];
    for (const scenario of scenarios) results.push(await runScenario(client, origin, scenario));
    writeFileSync(path.join(outputRoot, "report.json"), JSON.stringify(results, null, 2), "utf8");
    const failures = results.filter(result => result.errors.length);
    socket.close();
    if (failures.length) throw new Error(failures.map(result => `${result.name}: ${result.errors.join("; ")}`).join("\n"));
    console.log(`frontend visual guard ok (${results.length} scenarios, screenshots: ${outputRoot})`);
  } finally {
    server.close();
    try { chrome.kill(); } catch {}
    await sleep(250);
    const tempRoot = path.resolve(os.tmpdir()) + path.sep;
    const resolvedUserData = path.resolve(userDataDir);
    if (resolvedUserData.startsWith(tempRoot)) {
      try { rmSync(resolvedUserData, { recursive: true, force: true }); } catch {}
    }
  }
}

await main();
