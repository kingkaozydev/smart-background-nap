import type { SmartNapApp, SmartNapState } from "../../smart-nap";

export type IntensityTone = "neutral" | "info" | "success" | "warning";

export type LiveManagerFact = {
  label: string;
  value: string;
};

export type LiveManagerItemView = {
  id: string;
  key: string;
  processName: string;
  path: string;
  name: string;
  subtitle: string;
  role: string;
  policy: string;
  intensity: string;
  intensityTone: IntensityTone;
  reasonTitle: string;
  reasonSummary: string;
  facts: LiveManagerFact[];
  protections: string[];
  score: string;
  cpu: string;
  bursts: string;
  instances: number;
};

export type LiveManagerViewModel = {
  title: string;
  subtitle: string;
  sessionLabel: string;
  items: LiveManagerItemView[];
  emptyTitle: string;
  emptySummary: string;
};

type AppRecord = SmartNapApp & Record<string, unknown>;

function clean(value: unknown): string | undefined {
  if (typeof value !== "string") return undefined;
  const trimmed = value.trim();
  if (!trimmed || trimmed === "--" || /^undefined|null$/i.test(trimmed)) return undefined;
  return trimmed.replace(/\s+/g, " ");
}

function numeric(value: unknown): number | undefined {
  return typeof value === "number" && Number.isFinite(value) ? value : undefined;
}

function readString(app: AppRecord, keys: string[]): string | undefined {
  for (const key of keys) {
    const value = clean(app[key]);
    if (value) return value;
  }
  return undefined;
}

function readNumber(app: AppRecord, keys: string[]): number | undefined {
  for (const key of keys) {
    const value = numeric(app[key]);
    if (typeof value === "number") return value;
  }
  return undefined;
}

function appId(app: AppRecord, index: number): string {
  return clean(app.Key) ?? clean(app.id) ?? clean(app.ProcessName) ?? clean(app.processName) ?? clean(app.Name) ?? clean(app.name) ?? `app-${index}`;
}

function appName(app: AppRecord): string {
  return clean(app.Name) ?? clean(app.name) ?? clean(app.ProcessName) ?? clean(app.processName) ?? "Aplicativo";
}

function appSubtitle(app: AppRecord): string {
  const processName = clean(app.ProcessName) ?? clean(app.processName);
  const role = clean(app.Role) ?? clean(app.role);
  const parts = [processName, role].filter(Boolean);
  return parts.length ? parts.join(" - ") : "Processo acompanhado pelo motor";
}

function sessionGame(state: SmartNapState): string | undefined {
  return clean(state.SessionOptimizationGame) ?? clean(state.CurrentGame) ?? clean(state.NetworkUdpGuardGame) ?? clean(state.ShaderBoostGame);
}

function policyLabel(value: unknown): string {
  const text = clean(value) ?? "Auto";
  const lower = text.toLowerCase();
  if (lower === "protect" || lower.includes("proteg")) return "Protegido";
  if (lower === "deep" || lower.includes("fort")) return "Forte";
  if (lower === "balanced" || lower.includes("equilibr")) return "Equilibrado";
  if (lower === "light" || lower.includes("leve")) return "Leve";
  if (lower === "auto" || lower.includes("automatic")) return "Automático";
  return text;
}

function intensityLabel(app: AppRecord, state: SmartNapState): string {
  const explicit = readString(app, ["adaptiveIntensity", "AdaptiveIntensity", "decisionIntensity", "DecisionIntensity", "currentIntensity", "CurrentIntensity", "PolicyLevel"]);
  if (explicit) return policyLabel(explicit);

  const appPolicy = policyLabel(app.Policy ?? app.policy);
  if (appPolicy !== "Automático") return appPolicy;

  const globalIntensity = clean(state.SessionOptimizationAdaptiveIntensity);
  if (globalIntensity) return `${policyLabel(globalIntensity)} agora`;

  return "Automático";
}

function intensityTone(intensity: string): IntensityTone {
  const lower = intensity.toLowerCase();
  if (lower.includes("fort") || lower.includes("alta")) return "warning";
  if (lower.includes("proteg")) return "success";
  if (lower.includes("equilibr") || lower.includes("leve")) return "info";
  return "neutral";
}

function memoryText(app: AppRecord): string | undefined {
  const direct = readString(app, ["memory", "Memory", "MemoryText", "Ram", "ram", "Delta"]);
  if (direct) return direct;
  const mb = readNumber(app, ["MemoryMB", "WorkingSetMB", "RamMB"]);
  if (!mb || mb <= 0) return undefined;
  if (mb >= 1024) return `${new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 1 }).format(mb / 1024)} GB`;
  return `${Math.round(mb)} MB`;
}

function cpuText(app: AppRecord): string | undefined {
  return readString(app, ["cpu", "Cpu", "CpuText", "CpuPercent", "RawCpu"]);
}

function ioText(app: AppRecord): string | undefined {
  return readString(app, ["io", "Io", "IoText", "Disk", "DiskText"]);
}

function reasonSummary(app: AppRecord, state: SmartNapState, game: string | undefined): string {
  const explicit = readString(app, ["reason", "Reason", "policyReason", "PolicyReason", "DecisionReason", "decisionReason"]);
  if (explicit) return explicit;

  const adaptiveReason = clean(state.SessionOptimizationAdaptiveReason);
  if (adaptiveReason) return adaptiveReason;

  if (game) return `${game} está em primeiro plano; o Smart Nap ajusta este app para preservar a sessão.`;
  return "O motor acompanha foco, uso de recursos e retorno ao foreground antes de escolher a intensidade.";
}

function protectionsFor(app: AppRecord, state: SmartNapState): string[] {
  const raw = readString(app, ["protections", "Protections", "appliedPolicies", "AppliedPolicies"]);
  if (raw) return raw.split(/[,+/|]/).map(part => part.trim()).filter(Boolean).slice(0, 4);

  const protections = ["CPU", "RAM", "I/O"];
  if (state.NetworkUdpGuardActive) protections.push("Rede");
  if (state.LowImpactRuntimeActive) protections.push("EcoQoS");
  return protections.slice(0, 4);
}

function buildItem(app: SmartNapApp, state: SmartNapState, index: number, game: string | undefined): LiveManagerItemView {
  const record = app as AppRecord;
  const intensity = intensityLabel(record, state);
  const memory = memoryText(record);
  const cpu = cpuText(record);
  const io = ioText(record);
  const role = clean(record.Role) ?? clean(record.role) ?? "App acompanhado";

  const facts: LiveManagerFact[] = [
    { label: "CPU", value: cpu ?? "monitorando" },
    { label: "RAM", value: memory ?? "monitorando" },
    { label: "I/O", value: io ?? "normal" }
  ];

  const backgroundAge = readString(record, ["BackgroundAge", "backgroundAge", "SecondsInBackground", "timeInBackground"]);
  if (backgroundAge) facts.push({ label: "Fundo", value: backgroundAge });

  return {
    id: appId(record, index),
    key: clean(record.Key) ?? appId(record, index),
    processName: clean(record.ProcessName) ?? clean(record.processName) ?? "",
    path: clean(record.Path) ?? "",
    name: appName(record),
    subtitle: appSubtitle(record),
    role,
    policy: policyLabel(record.Policy ?? record.policy),
    intensity,
    intensityTone: intensityTone(intensity),
    reasonTitle: `Por que ${intensity.replace(" agora", "")}?`,
    reasonSummary: reasonSummary(record, state, game),
    facts,
    protections: protectionsFor(record, state),
    score: readString(record, ["Score"]) ?? "--",
    cpu: readString(record, ["Cpu"]) ?? "0,0",
    bursts: readString(record, ["Bursts"]) ?? "0",
    instances: readNumber(record, ["InstanceCount"]) ?? 1
  };
}

export function buildLiveManagerViewModel(state: SmartNapState): LiveManagerViewModel {
  const game = sessionGame(state);
  const apps = Array.isArray(state.Rows) && state.Rows.length ? state.Rows : Array.isArray(state.Apps) ? state.Apps : [];
  const items = apps.slice(0, 40).map((app, index) => buildItem(app, state, index, game));
  const protectedCount = typeof state.ProtectedApps === "number" ? state.ProtectedApps : items.length;
  const sessionLabel = game ? `${game} em primeiro plano` : "Sessão pronta";

  return {
    title: "Gerenciador ao vivo",
    subtitle: `${protectedCount || items.length || "--"} apps acompanhados · intensidade adaptativa`,
    sessionLabel,
    items,
    emptyTitle: "Nenhum app em controle direto",
    emptySummary: "Quando uma sessão começar, os processos acompanhados aparecem aqui com papel, intensidade e motivo da decisão."
  };
}
