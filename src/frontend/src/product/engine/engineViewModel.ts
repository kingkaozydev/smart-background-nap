import type { SmartNapState } from "../../smart-nap";
import type { StatusTone } from "../../design-system/components";
import { normalizeLanguage, translate, type Translate } from "../../i18n";
import { deriveTelemetryCounts, localizeTelemetryText } from "../../smart-nap/presentTelemetry";

export type EngineMetricView = {
  label: string;
  value: string;
  hint?: string;
};

export type EngineFeatureView = {
  label: string;
  value: string;
  tone: "neutral" | "info" | "success" | "warning" | "indigo";
};

export type EngineNoticeView = {
  title: string;
  summary: string;
  tone: "info" | "warning" | "success";
};

export type EngineStatusViewModel = {
  title: string;
  eyebrow?: string;
  subtitle: string;
  detail: string;
  statusBadge?: {
    label: string;
    tone: StatusTone;
  };
  processingMetrics: EngineMetricView[];
  sessionFeatures: EngineFeatureView[];
  cycleMetrics: EngineMetricView[];
  ringValue: string;
  ringLabel: string;
  ringHint: string;
  ringProgress: number;
  nextPass: string;
  notice?: EngineNoticeView;
  isBusy: boolean;
  isPaused: boolean;
};

function clean(value: unknown): string | undefined {
  if (typeof value !== "string") return undefined;
  const trimmed = value.trim();
  if (!trimmed || trimmed === "-" || trimmed === "--" || trimmed.toLowerCase() === "undefined" || trimmed.toLowerCase() === "null") return undefined;
  return trimmed;
}

function numeric(value: unknown): number | undefined {
  return typeof value === "number" && Number.isFinite(value) ? value : undefined;
}

function leadingNumber(value: unknown): number | undefined {
  const text = clean(value);
  if (!text) return undefined;
  const match = text.match(/\d+/);
  return match ? Number(match[0]) : undefined;
}

function plural(count: number | undefined, singular: string, pluralLabel: string): string {
  if (typeof count !== "number" || count < 0) return `0 ${pluralLabel}`;
  return `${count} ${count === 1 ? singular : pluralLabel}`;
}

function formatMemory(mb: number | undefined, language: unknown): string | undefined {
  if (typeof mb !== "number" || mb <= 0) return undefined;
  const numberFormatter = new Intl.NumberFormat(normalizeLanguage(language), { maximumFractionDigits: 1 });
  if (mb >= 1024) return `${numberFormatter.format(mb / 1024)} GB`;
  return `${Math.round(mb)} MB`;
}

function humanizeState(value: unknown, t: Translate, language: unknown): string | undefined {
  const text = localizeTelemetryText(language, value) ?? clean(value);
  if (!text) return undefined;

  const lower = text.toLowerCase();
  if (lower.includes("critical") || lower.includes("critico")) return t("critical", "Crítico");
  if (lower.includes("attention") || lower.includes("warning") || lower.includes("press")) return t("attention", "Atenção");
  if (lower.includes("protected") || lower.includes("proteg")) return t("protected", "Protegida");
  if (lower.includes("ready") || lower.includes("pronto")) return t("ready", "Pronto");
  if (lower.includes("active") || lower.includes("ativo")) return t("on", "Ativa");
  if (lower.includes("high") || lower.includes("performance")) return t("modeGamingPill", "Alta resposta");
  if (lower.includes("balanced") || lower.includes("equilibr")) return t("modeAutoPill", "Equilibrada");
  if (lower.includes("normal")) return "Normal";
  if (lower.includes("waiting") || lower.includes("aguard")) return t("waiting", "Aguardando");

  return text;
}

function confidenceText(confidence: number | undefined, t: Translate): string | undefined {
  if (typeof confidence !== "number" || confidence <= 0) return undefined;
  const normalized = confidence <= 1 ? confidence * 100 : confidence;
  return t("confidence", `${Math.round(normalized)}% de confiança`, { value: Math.round(normalized) });
}

function computeRingProgress(appCount: number | undefined, processCount: number | undefined): number {
  if (!appCount || !processCount) return 0;
  return Math.max(8, Math.min(100, Math.round((appCount / processCount) * 100)));
}

export function buildEngineStatusViewModel(state: SmartNapState): EngineStatusViewModel {
  const t: Translate = (key, fallback, parameters) => translate(state.Language, key, fallback, parameters);
  const sessionGame = clean(state.SessionOptimizationGame) ?? clean(state.CurrentGame) ?? clean(state.NetworkUdpGuardGame) ?? clean(state.ShaderBoostGame);
  const hasOptimizedSession = Boolean(state.SessionOptimizationActive && sessionGame);
  const derivedCounts = deriveTelemetryCounts(state);
  const appCount = derivedCounts.appCount || leadingNumber(state.Managed) || 0;
  const processCount = derivedCounts.processCount || appCount;
  const freeMemory = formatMemory(numeric(state.FreeMemoryMB), state.Language)
    ?? localizeTelemetryText(state.Language, state.AvailableMemoryText)
    ?? localizeTelemetryText(state.Language, state.FreeRam);
  const reserveMemory = formatMemory(numeric(state.SessionOptimizationMemoryReserveMB), state.Language);
  const contextName = clean(state.IntentName) ?? (hasOptimizedSession ? sessionGame : clean(state.CurrentGame));
  const contextConfidence = confidenceText(numeric(state.IntentConfidence), t);
  const permissionDenied = numeric(state.PermissionDeniedCount) ?? 0;
  const isPaused = Boolean(state.MotorPaused || state.AutoMode === false);
  const isBusy = Boolean(state.Busy);

  let statusBadge: EngineStatusViewModel["statusBadge"];
  if (state.CoreServiceRunning === false) {
    statusBadge = { label: t("serviceOffline", "Serviço offline"), tone: "danger" };
  } else if (isBusy) {
    statusBadge = { label: t("processing", "Processando"), tone: "warning" };
  } else if (isPaused) {
    statusBadge = { label: t("paused", "Pausado"), tone: "warning" };
  } else if (hasOptimizedSession) {
    statusBadge = { label: t("sessionActive", "Sessão ativa"), tone: "success" };
  }

  const title = t("engineTitle", "Estado do motor");
  const eyebrow = undefined;
  const subtitle = plural(appCount, t("protectedAppOne", "app protegido"), t("protectedAppMany", "apps protegidos"));
  const detail = localizeTelemetryText(state.Language, state.Detail)
    ?? localizeTelemetryText(state.Language, state.EngineHealthSummary)
    ?? localizeTelemetryText(state.Language, state.CoreServiceSummary)
    ?? t("monitoringNormally", "Monitorando normalmente.");

  const managedText = localizeTelemetryText(state.Language, state.Managed) ?? plural(appCount, t("treatedAppOne", "app tratado"), t("treatedAppMany", "apps tratados"));
  const reclaimedRaw = localizeTelemetryText(state.Language, state.ReclaimedMemory)
    ?? localizeTelemetryText(state.Language, state.Reclaimed)
    ?? localizeTelemetryText(state.Language, state.Result);
  const reclaimedText = reclaimedRaw && /^[\d.,]+$/.test(reclaimedRaw) ? `${reclaimedRaw} MB` : reclaimedRaw;
  const processingMetrics: EngineMetricView[] = [
    { label: t("engineProcessesK", "Processos analisados"), value: plural(processCount, t("processOne", "processo"), t("processMany", "processos")) },
    { label: t("engineActionsK", "Ações aplicadas"), value: managedText, hint: reclaimedText },
    { label: t("engineAccessK", "Permissões"), value: permissionDenied > 0 ? plural(permissionDenied, t("blockOne", "bloqueio"), t("blockMany", "bloqueios")) : t("accessClear", t("noBlocks", "Sem bloqueios")) },
    { label: t("engineIntentK", "Contexto atual"), value: contextName ?? t("monitoring", "Monitorando"), hint: contextConfidence },
    { label: t("engineMemoryK", "RAM disponível"), value: freeMemory ?? t("telemetryWaitingData", "Aguardando dados") }
  ];

  const sessionFeatures: EngineFeatureView[] = [
    { label: "CPU", value: humanizeState(state.SessionOptimizationCpuState, t, state.Language) ?? t("monitoring", "Monitorando"), tone: "info" },
    { label: t("memory", "Memória"), value: reserveMemory ? `${reserveMemory} ${t("reserved", "reservados")}` : humanizeState(state.MemoryStabilityState, t, state.Language) ?? freeMemory ?? "Normal", tone: reserveMemory ? "success" : "neutral" },
    { label: t("network", "Rede"), value: state.NetworkUdpGuardActive ? t("zeroPingReady", "Zero Ping pronto") : state.NetworkUdpGuard ? t("observingUdp", "Observando UDP") : "Normal", tone: state.NetworkUdpGuardActive ? "info" : "neutral" },
    { label: t("shaders", "Shaders"), value: humanizeState(state.ShaderBoostState, t, state.Language) ?? (typeof state.ShaderBoostReadiness === "number" ? `${t("readiness", "Prontidão")} ${Math.round(state.ShaderBoostReadiness)}%` : state.ShaderBoostEnabled ? t("monitoring", "Acompanhando") : "Normal"), tone: state.ShaderBoostEnabled ? "indigo" : "neutral" },
    { label: t("storageIo", "I/O"), value: state.SessionOptimizationLoadShieldActive ? t("loadingProtected", "Carregamento protegido") : humanizeState(state.SessionOptimizationStorageState, t, state.Language) ?? "Normal", tone: state.SessionOptimizationLoadShieldActive ? "warning" : "neutral" }
  ];

  const runState = humanizeState(state.RunState, t, state.Language) ?? humanizeState(state.SessionOptimizationAdaptiveIntensity, t, state.Language) ?? t("monitoring", "Monitorando");
  const adaptiveReason = localizeTelemetryText(state.Language, state.SessionOptimizationAdaptiveReason);
  const cycleMetrics: EngineMetricView[] = [
    { label: t("cycleStateK", "Estado do ciclo"), value: runState, hint: adaptiveReason },
    { label: t("lastIntervention", "Última intervenção"), value: localizeTelemetryText(state.Language, state.LastRun) ?? localizeTelemetryText(state.Language, state.LastEventAge) ?? t("telemetryWaitingData", "Aguardando dados") },
    { label: t("fastReturn", "Retorno rápido"), value: localizeTelemetryText(state.Language, state.Wake) ?? t("on", "Ativo") },
    { label: t("engineHeartbeat", "Pulso do motor"), value: localizeTelemetryText(state.Language, state.Heartbeat) ?? t("telemetryWaitingData", "Aguardando dados") }
  ];

  let notice: EngineNoticeView | undefined;
  if (state.SessionOptimizationLoadShieldActive) {
    notice = {
      title: "Proteção de carregamento ativa",
      summary: localizeTelemetryText(state.Language, state.SessionOptimizationLoadShieldReason) ?? "Tarefas secundárias são reduzidas enquanto o jogo carrega dados.",
      tone: "warning"
    };
  } else if (state.MemoryStabilityRelevant || clean(state.SessionOptimizationMemoryPressure)) {
    notice = {
      title: "Proteção de memória",
      summary: localizeTelemetryText(state.Language, state.MemoryStabilitySummary) ?? localizeTelemetryText(state.Language, state.SessionOptimizationMemoryPressure) ?? "O motor mantém margem para a sessão atual.",
      tone: "info"
    };
  }

  return {
    title,
    eyebrow,
    subtitle: subtitle || "Monitorando",
    detail,
    statusBadge,
    processingMetrics,
    sessionFeatures,
    cycleMetrics,
    ringValue: String(appCount),
    ringLabel: appCount === 1 ? t("protectedOne", "protegido") : t("protectedMany", "protegidos"),
    ringHint: plural(processCount, t("processOne", "processo"), t("processMany", "processos")),
    ringProgress: computeRingProgress(appCount, processCount),
    nextPass: clean(state.NextPass) ? t("nextCycleIn", `Próximo ciclo em ${state.NextPass}`, { value: String(state.NextPass) }) : t("nextCycleWaiting", "Próximo ciclo aguardando dados"),
    notice,
    isBusy,
    isPaused
  };
}
