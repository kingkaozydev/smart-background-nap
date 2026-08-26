import type { SmartNapState } from "../../smart-nap";
import { normalizeLanguage, translate, type Translate } from "../../i18n";
import { deriveTelemetryCounts, localizeTelemetryText } from "../../smart-nap/presentTelemetry";

export type SessionFeatureTone = "neutral" | "info" | "success" | "warning" | "indigo";

export type SessionFeatureView = {
  label: string;
  value: string;
  hint?: string;
  tone: SessionFeatureTone;
};

export type SessionSummaryViewModel = {
  active: boolean;
  title: string;
  eyebrow: string;
  subtitle: string;
  detail: string;
  badge: string;
  badgeTone: "neutral" | "info" | "success" | "warning";
  stats: Array<{ label: string; value: string; hint?: string }>;
  features: SessionFeatureView[];
  notice?: {
    title: string;
    summary: string;
    tone: "info" | "warning" | "success";
  };
};

function clean(value: unknown): string | undefined {
  if (typeof value !== "string") return undefined;
  const trimmed = value.trim();
  if (!trimmed || trimmed === "-" || trimmed === "--" || /^undefined|null$/i.test(trimmed)) return undefined;
  return trimmed.replace(/\s+/g, " ");
}

function numeric(value: unknown): number | undefined {
  return typeof value === "number" && Number.isFinite(value) ? value : undefined;
}

function formatMemory(mb: number | undefined, language: unknown): string | undefined {
  if (typeof mb !== "number" || mb <= 0) return undefined;
  const numberFormatter = new Intl.NumberFormat(normalizeLanguage(language), { maximumFractionDigits: 1 });
  if (mb >= 1024) return `${numberFormatter.format(mb / 1024)} GB`;
  return `${Math.round(mb)} MB`;
}

function countLabel(count: number | undefined, singular: string, plural: string): string {
  if (typeof count !== "number" || count < 0) return `0 ${plural}`;
  return `${count} ${count === 1 ? singular : plural}`;
}

function stateLabel(value: unknown, t: Translate, language: unknown): string | undefined {
  const text = localizeTelemetryText(language, value) ?? clean(value);
  if (!text) return undefined;
  const lower = text.toLowerCase();
  if (lower.includes("protected") || lower.includes("proteg")) return t("protected", "Protegida");
  if (lower.includes("ready") || lower.includes("pronto")) return t("ready", "Pronto");
  if (lower.includes("active") || lower.includes("ativo")) return t("on", "Ativo");
  if (lower.includes("high") || lower.includes("performance")) return t("modeGamingPill", "Alta resposta");
  if (lower.includes("balanced") || lower.includes("equilibr")) return t("modeAutoPill", "Equilibrado");
  if (lower.includes("normal")) return "Normal";
  if (lower.includes("waiting") || lower.includes("aguard")) return t("waiting", "Aguardando");
  if (lower.includes("pressure") || lower.includes("press")) return t("underPressure", "Sob pressão");
  return text;
}

function activeFeatureCount(state: SmartNapState, fallbackFeatures: SessionFeatureView[]): number {
  const explicit = numeric(state.SessionOptimizationFeatureCount);
  if (explicit && explicit > 0) return explicit;
  return fallbackFeatures.filter(feature => feature.tone !== "neutral" && feature.value !== "Normal").length;
}

function sessionGame(state: SmartNapState): string | undefined {
  return clean(state.SessionOptimizationGame) ?? clean(state.CurrentGame) ?? clean(state.NetworkUdpGuardGame) ?? clean(state.ShaderBoostGame);
}

export function buildSessionSummaryViewModel(state: SmartNapState): SessionSummaryViewModel {
  const t: Translate = (key, fallback, parameters) => translate(state.Language, key, fallback, parameters);
  const game = sessionGame(state);
  const active = Boolean(state.SessionOptimizationActive && game);
  const { appCount, processCount } = deriveTelemetryCounts(state);
  const reserve = formatMemory(numeric(state.SessionOptimizationMemoryReserveMB), state.Language);
  const freeMemory = formatMemory(numeric(state.FreeMemoryMB), state.Language)
    ?? localizeTelemetryText(state.Language, state.AvailableMemoryText)
    ?? localizeTelemetryText(state.Language, state.FreeRam);
  const adaptive = stateLabel(state.SessionOptimizationAdaptiveIntensity, t, state.Language);
  const adaptiveReason = localizeTelemetryText(state.Language, state.SessionOptimizationAdaptiveReason);

  const features: SessionFeatureView[] = [
    {
      label: "CPU",
      value: stateLabel(state.SessionOptimizationCpuState, t, state.Language) ?? (active ? t("protected", "Protegida") : t("monitoring", "Monitorando")),
      hint: adaptiveReason,
      tone: active ? "info" : "neutral"
    },
    {
      label: "RAM",
      value: reserve ? `${reserve} ${t("reserved", "reservados")}` : stateLabel(state.SessionOptimizationMemoryState, t, state.Language) ?? freeMemory ?? "Normal",
      hint: localizeTelemetryText(state.Language, state.MemoryStabilitySummary),
      tone: reserve || state.MemoryStabilityRelevant ? "success" : "neutral"
    },
    {
      label: t("network", "Rede"),
      value: state.NetworkUdpGuardActive ? t("zeroPingReady", "Zero Ping pronto") : state.NetworkUdpGuard ? t("observingUdp", "Observando UDP") : "Normal",
      hint: state.NetworkUdpGuardProcessCount ? countLabel(Number(state.NetworkUdpGuardProcessCount), t("processOne", "processo"), t("processMany", "processos")) : localizeTelemetryText(state.Language, state.NetworkUdpGuardQosStatus),
      tone: state.NetworkUdpGuardActive ? "info" : "neutral"
    },
    {
      label: t("shaders", "Shaders"),
      value: stateLabel(state.ShaderBoostState, t, state.Language) ?? (typeof state.ShaderBoostReadiness === "number" ? `${t("readiness", "Prontidão")} ${Math.round(state.ShaderBoostReadiness)}%` : state.ShaderBoostEnabled ? t("monitoring", "Acompanhando") : "Normal"),
      hint: localizeTelemetryText(state.Language, state.ShaderBoostCacheState),
      tone: state.ShaderBoostEnabled ? "indigo" : "neutral"
    },
    {
      label: "I/O",
      value: state.SessionOptimizationLoadShieldActive ? t("loadShieldActive", "Load Shield ativo") : stateLabel(state.SessionOptimizationStorageState, t, state.Language) ?? "Normal",
      hint: localizeTelemetryText(state.Language, state.SessionOptimizationLoadShieldReason),
      tone: state.SessionOptimizationLoadShieldActive ? "warning" : "neutral"
    },
    {
      label: "UI",
      value: state.LowImpactRuntimeActive ? t("lowImpact", "Baixo impacto") : "Normal",
      hint: state.LowImpactRuntimeActive && state.LowImpactRuntimeCadenceSeconds ? t("cadenceSeconds", `${state.LowImpactRuntimeCadenceSeconds}s de cadência`, { value: Number(state.LowImpactRuntimeCadenceSeconds) }) : localizeTelemetryText(state.Language, state.LowImpactRuntimeReason),
      tone: state.LowImpactRuntimeActive ? "success" : "neutral"
    }
  ];

  const featureCount = activeFeatureCount(state, features);
  const resourceCount = active ? featureCount : features.length;
  const title = active ? game ?? t("sessionOptimized", "Sessão otimizada") : t("sessionReady", "Sessão pronta");
  const subtitle = active
    ? `${countLabel(appCount, t("protectedAppOne", "app protegido"), t("protectedAppMany", "apps protegidos"))} - ${countLabel(processCount, t("processOne", "processo"), t("processMany", "processos"))}`
    : t("waitingForGame", "Aguardando jogo em primeiro plano.");
  const detail = active
      ? t("coordinatedSession", `${featureCount || "--"} recursos coordenados para a sessão atual.`, { count: featureCount || "--" })
      : t("preparedSessionDetail", "O motor fica pronto para coordenar CPU, RAM, rede, shaders e I/O quando uma sessão de jogo começar.");

  let notice: SessionSummaryViewModel["notice"];
  if (state.SessionOptimizationLoadShieldActive) {
    notice = {
      title: t("loadingProtected", "Proteção de carregamento ativa"),
      summary: localizeTelemetryText(state.Language, state.SessionOptimizationLoadShieldReason) ?? "Atividades secundárias são adiadas enquanto o jogo carrega dados.",
      tone: "warning"
    };
  } else if (state.MemoryStabilityRelevant) {
    notice = {
      title: t("memoryProtectionWatching", "Proteção de memória em observação"),
      summary: localizeTelemetryText(state.Language, state.MemoryStabilitySummary) ?? "O motor acompanha a margem de memória da sessão.",
      tone: "info"
    };
  } else if (state.LowImpactRuntimeActive) {
    notice = {
      title: t("lowImpactLauncher", "Launcher em baixo impacto"),
      summary: "A interface reduz a própria atividade enquanto o jogo fica protegido.",
      tone: "success"
    };
  }

  return {
    active,
    title,
    eyebrow: active ? t("sessionOptimized", "Sessão otimizada") : t("enginePrepared", "Motor preparado"),
    subtitle,
    detail,
    badge: active ? adaptive ?? t("on", "Ativa") : t("monitoring", "Monitorando"),
    badgeTone: active ? "success" : "info",
    stats: [
      { label: t("resources", "Recursos"), value: String(resourceCount), hint: active ? t("coordinated", "coordenados") : t("prepared", "preparados") },
      { label: t("reserve", "Reserva"), value: active ? reserve ?? t("calculating", "Calculando") : t("standby", "Em espera"), hint: active ? t("sessionMemory", "memória da sessão") : t("startsWithGame", "ativa com o jogo") },
      { label: t("appsLabel", "Apps"), value: countLabel(appCount, t("protectedOne", "protegido"), t("protectedMany", "protegidos")) },
      { label: t("processes", "Processos"), value: countLabel(processCount, t("monitoredOne", "monitorado"), t("monitoredMany", "monitorados")) }
    ],
    features,
    notice
  };
}
