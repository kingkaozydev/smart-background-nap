import type { SmartNapLogEvent, SmartNapState } from "../../smart-nap";
import { localizeTelemetryText } from "../../smart-nap/presentTelemetry";

export type MotorActivitySeverity = "neutral" | "info" | "success" | "warning" | "danger";

export type MotorActivityEventView = {
  id: string;
  timeLabel: string;
  category: "current" | "motor" | "event" | "pass" | "return" | "radar" | "network" | "permission" | "warning" | "error";
  categoryLabel: string;
  title: string;
  summary: string;
  details: Array<{ label: string; value: string }>;
  severity: MotorActivitySeverity;
  raw?: string;
};

export type MotorActivityViewModel = {
  title: string;
  subtitle: string;
  impactTitle: string;
  impactSummary: string;
  resultCards: Array<{ label: string; value: string; hint?: string; tone: MotorActivitySeverity }>;
  events: MotorActivityEventView[];
};

type EventDraft = {
  timeLabel?: string;
  kind?: string;
  badge?: string;
  title?: string;
  summary?: string;
  raw?: string;
  fields?: Record<string, string>;
};

function clean(value: unknown): string | undefined {
  if (typeof value !== "string") return undefined;
  const trimmed = value.trim();
  if (!trimmed || trimmed === "-" || trimmed === "--" || /^undefined|null$/i.test(trimmed)) return undefined;
  return trimmed.replace(/\s+/g, " ");
}

function readEventValue(data: unknown, names: string[]): string | undefined {
  if (!data || typeof data !== "object") return undefined;
  const record = data as Record<string, unknown>;
  for (const name of names) {
    const value = clean(record[name]);
    if (value) return value;
  }
  return undefined;
}

function rawEventText(source: unknown): string {
  if (typeof source === "string") return source;
  if (!source || typeof source !== "object") return "";
  const record = source as Record<string, unknown>;
  const direct = readEventValue(source, ["Text", "text", "Message", "message", "Body", "body", "Raw", "raw", "Line", "line"]);
  if (direct) return direct;
  return Object.entries(record)
    .filter(([, value]) => value !== undefined && value !== null && typeof value !== "object")
    .slice(0, 10)
    .map(([key, value]) => `${key}=${String(value)}`)
    .join(" ");
}

function parsePairs(value: string | undefined): Record<string, string> {
  const out: Record<string, string> = {};
  if (!value) return out;
  value.replace(/([A-Za-z][A-Za-z0-9_-]*)=([^\s]+)/g, (_match, key: string, pairValue: string) => {
    out[key.toLowerCase()] = pairValue;
    return _match;
  });
  return out;
}

function extractTime(raw: string): string | undefined {
  const iso = raw.match(/\d{4}-\d{2}-\d{2}T(\d{2}:\d{2}:\d{2})/);
  const clock = raw.match(/^(?:LIVE\s+)?(\d{2}:\d{2}:\d{2})\b/);
  return clock?.[1] ?? iso?.[1];
}

function withoutLeadingTime(raw: string): string {
  return raw
    .replace(/^LIVE\s*/i, "")
    .replace(/^\d{2}:\d{2}:\d{2}\s*/, "")
    .replace(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\s*/, "")
    .trim();
}

function hashStable(value: string): string {
  let hash = 2166136261;
  for (let index = 0; index < value.length; index += 1) {
    hash ^= value.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }
  return (hash >>> 0).toString(36);
}

function processName(value: string | undefined): string | undefined {
  const text = clean(value);
  if (!text) return undefined;
  return text.replace(/\.exe$/i, "");
}

function friendlyToken(value: string | undefined): string | undefined {
  const text = clean(value);
  if (!text) return undefined;
  if (/^(?:now|just now|live|agora)$/i.test(text)) return "agora";
  return text
    .replace(/[-_]+/g, " ")
    .replace(/\b(\d+)\s*(?:s|sec|secs|seconds?)\s+ago\b/gi, "$1s atrás")
    .replace(/\btrue\b/i, "sim")
    .replace(/\bfalse\b/i, "não");
}

function looksTechnical(value: string | undefined): boolean {
  const text = value ?? "";
  return /\b[A-Za-z][A-Za-z0-9_-]*=[^\s]+/.test(text) || /\b(?:fullscr|fullscreen|state|reason|mmcss|responsiveness|hybrid|core)\.\.\./i.test(text);
}

function normalizeKind(kind: string | undefined, raw: string): string {
  const text = (kind ?? "").toLowerCase().replace(/[^a-z0-9_-]+/g, "");
  if (["agora", "live", "now"].includes(text)) return "live";
  if (["motor", "status", "watch"].includes(text)) return "status";
  if (["passe", "pass", "apply"].includes(text)) return "pass";
  if (["retorno", "wake"].includes(text)) return "wake";
  if (["permissao", "permission", "admin", "ok"].includes(text)) return "ok";
  if (["erro", "error"].includes(text)) return "error";
  if (["warn", "warning"].includes(text)) return "warn";
  if (["radar", "reactive"].includes(text)) return "radar";
  if (["zero", "zeroping"].includes(text)) return "zero";
  if (["sessao", "session", "mode"].includes(text)) return "mode";

  if (/^LIVE\b/i.test(raw)) return "live";
  if (/^(?:Passe|APPLY)\b/i.test(raw)) return "pass";
  if (/^(?:Retorno|WAKE)\b/i.test(raw)) return "wake";
  if (/admin-setup|Permiss/i.test(raw)) return "ok";
  if (/reactive-boost|RADAR/i.test(raw)) return "radar";
  if (/Zero Ping/i.test(raw)) return "zero";
  if (/Session mode|session-mode/i.test(raw)) return "mode";
  if (/motor\s+automatico ativo|motor\s+autom/i.test(raw)) return "status";
  return text || "event";
}

function categoryFor(kind: string): MotorActivityEventView["category"] {
  if (kind === "live") return "current";
  if (kind === "status" || kind === "mode") return "motor";
  if (kind === "pass") return "pass";
  if (kind === "wake") return "return";
  if (kind === "radar") return "radar";
  if (kind === "zero") return "network";
  if (kind === "ok") return "permission";
  if (kind === "warn") return "warning";
  if (kind === "error") return "error";
  return "event";
}

function severityFor(kind: string): MotorActivitySeverity {
  if (kind === "error") return "danger";
  if (kind === "warn" || kind === "pass" || kind === "radar") return "warning";
  if (kind === "ok" || kind === "wake") return "success";
  if (kind === "live" || kind === "status" || kind === "mode" || kind === "zero") return "info";
  return "neutral";
}

function badgeFor(kind: string): string {
  const labels: Record<string, string> = {
    live: "Agora",
    status: "Motor",
    pass: "Passe",
    wake: "Retorno",
    ok: "Permissão",
    warn: "Atenção",
    error: "Erro",
    radar: "Radar",
    zero: "Zero Ping",
    mode: "Sessão",
    event: "Evento"
  };
  return labels[kind] ?? "Evento";
}

function fallbackTitle(kind: string, raw: string): string {
  const titles: Record<string, string> = {
    live: "Motor acompanhando a sessão",
    status: "Motor em guarda",
    pass: "Passe do motor aplicado",
    wake: "Retorno protegido",
    ok: "Permissão validada",
    warn: "Ajuste requer atenção",
    error: "Falha registrada",
    radar: "Reação rápida aplicada",
    zero: "Zero Ping atualizado",
    mode: "Modo atualizado",
    event: "Atividade registrada"
  };
  const compact = clean(withoutLeadingTime(raw));
  if (compact && compact.length <= 70 && !looksTechnical(compact)) return compact;
  return titles[kind] ?? "Atividade registrada";
}

function liveEvent(timeLabel: string, body: string, raw: string): EventDraft {
  const age = body.match(/\bevento\s+([^\s]+(?:\s+atras)?)/i)?.[1] ?? body.match(/\bevent\s+([^\s]+(?:\s+ago)?)/i)?.[1];
  const next = body.match(/\bprox\.?\s*([^\s]+)/i)?.[1] ?? body.match(/\bnext\s*([^\s]+)/i)?.[1];
    const parts = [next ? `Próximo passe em ${next}` : undefined, age ? `Última atualização ${friendlyToken(age)}` : undefined].filter(Boolean);
    return { timeLabel, kind: "live", badge: "Agora", title: "Motor acompanhando a sessão", summary: parts.join(" · ") || "Ciclos e foco protegidos.", raw };
}

function passEvent(timeLabel: string, body: string, raw: string, fields: Record<string, string>): EventDraft {
  const apps = fields.targets ?? body.match(/(?:Passe|APPLY)\s+(\d+)\s+apps?/i)?.[1];
  const memory = fields.deltamb ?? body.match(/apps?\s+([\d,.]+\s*MB)/i)?.[1];
  const levels = fields.levels ?? body.match(/L\/B\/D\s+([\d/]+)/i)?.[1] ?? body.match(/n\S*veis\s+([\d/]+)/i)?.[1];
  const top = processName(fields.top);
  const parts = [apps ? `${apps} apps tratados` : undefined, memory ? `${memory} aliviados` : undefined, levels ? `níveis ${levels}` : undefined].filter(Boolean);
  return { timeLabel, kind: "pass", badge: "Passe", title: "Passe do motor aplicado", summary: parts.join(" - ") || "Passe confirmado pelo motor.", raw, fields: top ? { top } : fields };
}

function wakeEvent(timeLabel: string, body: string, raw: string, fields: Record<string, string>): EventDraft {
  const name = processName(fields.process ?? body.match(/(?:Retorno|WAKE)\s+([^\s#]+)/i)?.[1]);
  return { timeLabel, kind: "wake", badge: "Retorno", title: "Retorno protegido", summary: name ? `${name} recuperou resposta rápida.` : "A janela ativa recebeu prioridade de volta.", raw, fields };
}

function structuredStateEvent(timeLabel: string, body: string, raw: string, fields: Record<string, string>): EventDraft | undefined {
  const state = (fields.state ?? "").toLowerCase();
  const reason = (fields.reason ?? "").toLowerCase();
  const fullscreen = fields.fullscreen ?? fields.fullscr;

  if (reason === "dashboard-active") return { timeLabel, kind: "status", badge: "Motor", title: "Proteção de jogo suspensa", summary: "Dashboard em primeiro plano.", raw, fields };
  if (reason === "game-foreground") return { timeLabel, kind: "status", badge: "Motor", title: "Proteção de jogo ativada", summary: "Jogo detectado em primeiro plano.", raw, fields };
  if (reason === "normal") return { timeLabel, kind: "status", badge: "Motor", title: "Motor em modo normal", summary: "Nenhuma proteção especial exigida agora.", raw, fields };

  if (fields.mmcss || fields.responsiveness || fields.hybrid) {
    const attention = state === "attention" || fields.responsiveness === "0";
    const parts = [fields.mmcss ? `MMCSS ${friendlyToken(fields.mmcss)}` : undefined, fields.responsiveness ? `SystemResponsiveness ${fields.responsiveness}` : undefined, fields.hybrid ? `CPU híbrida: ${friendlyToken(fields.hybrid)}` : undefined].filter(Boolean);
    return { timeLabel, kind: attention ? "warn" : "status", badge: "Sistema", title: attention ? "Configuração do sistema requer atenção" : "Integridade do Windows verificada", summary: parts.join(" · ") || "Auditoria do sistema concluída.", raw, fields };
  }

  if (fullscreen || /\bfullscr/i.test(body)) {
    const active = String(fullscreen ?? "").toLowerCase() === "true" || /\bfullscreen=true\b/i.test(body) || /\bfullscr(?:een)?\b/i.test(body);
    return { timeLabel, kind: "status", badge: "Tela", title: active ? "Tela cheia detectada" : "Modo de exibição atualizado", summary: active ? "O motor atualizou o contexto do jogo." : "A janela voltou ao modo normal.", raw, fields };
  }

  if (state === "disabled") return { timeLabel, kind: "status", badge: "Motor", title: "Proteção em espera", summary: friendlyToken(reason) ?? "Nenhuma ação aplicada agora.", raw, fields };
    if (state === "enabled") return { timeLabel, kind: "status", badge: "Motor", title: "Proteção ativada", summary: friendlyToken(reason) ?? "O motor confirmou o estado da sessão.", raw, fields };

  return undefined;
}

function describeEvent(source: unknown): EventDraft | undefined {
  const structured = source && typeof source === "object" ? (source as SmartNapLogEvent) : undefined;
  const raw = rawEventText(source);
  const title = readEventValue(source, ["Title", "title", "Name", "name"]);
  const summary = readEventValue(source, ["Summary", "summary", "Detail", "detail", "Details", "details", "Description", "description"]);
  const sourceTime = readEventValue(source, ["Time", "time", "Timestamp", "timestamp", "At", "at"]);
  const timeLabel = extractTime(sourceTime ?? "") ?? sourceTime ?? extractTime(raw) ?? "--:--";
  const kind = normalizeKind(readEventValue(source, ["Kind", "kind", "Category", "category", "Type", "type"]), raw);

  if (structured && (title || summary)) {
    return { timeLabel, kind, badge: readEventValue(source, ["Badge", "badge"]), title, summary, raw };
  }
  if (!raw) return undefined;

  const body = withoutLeadingTime(raw);
  const fields = parsePairs(body);
  const action = (fields.action ?? "").toLowerCase();

  if (/^LIVE\b/i.test(raw)) return liveEvent(timeLabel === "--:--" ? "Agora" : timeLabel, body, raw);
  if (/^OK\s+Zero Ping\s+is\s+off/i.test(body)) return { timeLabel, kind: "zero", badge: "Zero Ping", title: "Zero Ping desligado", summary: "Proteção UDP opcional ficou inativa.", raw, fields };
  if (/^OK\s+Zero Ping\s+is\s+on/i.test(body)) return { timeLabel, kind: "zero", badge: "Zero Ping", title: "Zero Ping pronto", summary: "Radar UDP armado para jogos online reais.", raw, fields };
  if (/^OK\s+Tray\s+startup\s+is\s+off/i.test(body)) return { timeLabel, kind: "status", badge: "Inicialização", title: "Inicialização automática desativada", summary: "O Smart Nap não inicia junto com o Windows.", raw, fields };
  if (/^OK\s+Tray\s+startup\s+is\s+on/i.test(body)) return { timeLabel, kind: "status", badge: "Inicialização", title: "Inicialização automática ativada", summary: "O Smart Nap inicia junto com o Windows.", raw, fields };
  if (/^OK\s+Session mode updated/i.test(body) || action === "session-mode") return { timeLabel, kind: "mode", badge: "Sessão", title: "Modo atualizado", summary: "Preferências da sessão foram salvas.", raw, fields };
  if (action === "reactive-boost") return { timeLabel, kind: "radar", badge: "Radar", title: "Reação rápida aplicada", summary: [fields.phase ? `Fase ${fields.phase}` : undefined, processName(fields.process), friendlyToken(fields.trigger)].filter(Boolean).join(" - ") || "Jogo/app detectado e motor reagiu.", raw, fields };
  if (action === "core-service") return { timeLabel, kind: fields.health === "Healthy" ? "status" : "warn", badge: "Serviço", title: "Estado do serviço atualizado", summary: friendlyToken(fields.health) ?? "Serviço atualizado.", raw, fields };
  if (action === "admin-setup") return { timeLabel, kind: "ok", badge: "Permissão", title: "Ajuste de permissão", summary: "Tarefas e inicialização verificadas de forma segura.", raw, fields };

  const semantic = structuredStateEvent(timeLabel, body, raw, fields);
  if (semantic) return semantic;
  if (/^(?:Passe|APPLY)\b/i.test(body) || action === "apply") return passEvent(timeLabel, body, raw, fields);
  if (/^(?:Retorno|WAKE)\b/i.test(body) || action === "foreground-restore") return wakeEvent(timeLabel, body, raw, fields);
  if (/^---/.test(body) || /Retorno rapido armado/i.test(body) || /motor\s+automatico ativo|motor\s+autom/i.test(body)) return { timeLabel, kind: "status", badge: "Motor", title: "Motor em guarda", summary: "Retorno rápido armado; apps em segundo plano são ajustados por nível.", raw, fields };

  return { timeLabel, kind, badge: badgeFor(kind), title: fallbackTitle(kind, raw), summary: looksTechnical(body) ? "Registro recebido com detalhes técnicos disponíveis." : body.slice(0, 150), raw, fields };
}

function buildDetails(raw: string | undefined, fields: Record<string, string> | undefined): Array<{ label: string; value: string }> {
  const pairs = fields ?? parsePairs(raw);
  const map: Array<[string, string]> = [
    ["process", "Processo"],
    ["pid", "PID"],
    ["context", "Contexto"],
    ["confidence", "Confiança"],
    ["state", "Estado"],
    ["reason", "Motivo"],
    ["fullscreen", "Tela cheia"],
    ["top", "Principal"],
    ["phase", "Fase"],
    ["trigger", "Gatilho"]
  ];
  return map.flatMap(([key, label]) => {
    const value = clean(pairs[key]);
    return value ? [{ label, value: friendlyToken(value) ?? value }] : [];
  });
}

function normalizeEvent(source: unknown, index: number): MotorActivityEventView | undefined {
  const draft = describeEvent(source);
  if (!draft) return undefined;
  const raw = draft.raw ?? rawEventText(source);
  const kind = normalizeKind(draft.kind, raw);
  const title = clean(draft.title) ?? fallbackTitle(kind, raw);
  let summary = clean(draft.summary);
  if (!summary || summary === title || looksTechnical(summary)) summary = "Registro recebido com detalhes técnicos disponíveis.";
  if (summary.length > 150) summary = `${summary.slice(0, 147).trim()}...`;
  const directId = readEventValue(source, ["Id", "id", "EventId", "eventId", "Guid", "guid"]);
  const idSeed = directId ?? raw ?? [draft.timeLabel, kind, title, summary, index].join("|");

  return {
    id: `activity-${hashStable(idSeed)}`,
    timeLabel: clean(draft.timeLabel) ?? extractTime(raw) ?? (kind === "live" ? "Agora" : "--:--"),
    category: categoryFor(kind),
    categoryLabel: clean(draft.badge) ?? badgeFor(kind),
    title,
    summary,
    details: buildDetails(raw, draft.fields),
    severity: severityFor(kind),
    raw
  };
}

function eventSignature(event: MotorActivityEventView): string {
  return `${event.category}|${event.title}|${event.summary}`.toLowerCase();
}

function collapseRepeated(events: MotorActivityEventView[]): MotorActivityEventView[] {
  const collapsed: MotorActivityEventView[] = [];
  for (const event of events) {
    const previous = collapsed[collapsed.length - 1];
    if (previous && eventSignature(previous) === eventSignature(event)) {
      const countDetail = previous.details.find(detail => detail.label === "Ocorrências");
      const count = countDetail ? Number(countDetail.value) + 1 : 2;
      const nextDetails = previous.details.filter(detail => detail.label !== "Ocorrências");
      collapsed[collapsed.length - 1] = { ...previous, details: [...nextDetails, { label: "Ocorrências", value: String(count) }], summary: `${event.summary} (${count} vezes recentes)` };
    } else {
      collapsed.push(event);
    }
  }
  return collapsed;
}

function sourceEvents(state: SmartNapState): unknown[] {
  const logs = Array.isArray(state.Logs) ? state.Logs : [];
  const events = Array.isArray(state.Events) ? state.Events : [];
  const seen = new Set<string>();
  return [...logs, ...events].filter(event => {
    const signature = typeof event === "string" ? event.trim() : JSON.stringify(event);
    if (!signature || seen.has(signature)) return false;
    seen.add(signature);
    return true;
  });
}

export function buildMotorActivityViewModel(state: SmartNapState): MotorActivityViewModel {
  const normalized = collapseRepeated(sourceEvents(state).slice(0, 80).map(normalizeEvent).filter((event): event is MotorActivityEventView => Boolean(event))).slice(0, 30);
  const fallbackEvents: MotorActivityEventView[] = [
    {
      id: "activity-empty",
      timeLabel: "--:--",
      category: "event",
      categoryLabel: "Status",
      title: "Aguardando atividade",
      summary: "O motor mostra aqui apenas ações importantes.",
      details: [],
      severity: "neutral"
    }
  ];
  const events = normalized.length ? normalized : fallbackEvents;

  const reclaimed = localizeTelemetryText(state.Language, state.ReclaimedMemory) ?? localizeTelemetryText(state.Language, state.Reclaimed);
  const memoryValue = reclaimed && /^[\d.,]+$/.test(reclaimed) ? `${reclaimed} MB` : reclaimed ?? "Nenhum trim";
  const profile = localizeTelemetryText(state.Language, state.SessionMode) ?? "Automático";
  const pressure = localizeTelemetryText(state.Language, state.MemoryPressure) ?? localizeTelemetryText(state.Language, state.SessionOptimizationMemoryPressure) ?? "Normal";
  const zero = state.NetworkUdpGuardActive ? "Proteção local ativa" : state.NetworkUdpGuard ? "Observando UDP" : "Inativo";

  return {
    title: "Atividade do motor",
    subtitle: `${events.length} registros recentes`,
    impactTitle: clean(state.TopApp) ?? "Sem impacto relevante",
    impactSummary: localizeTelemetryText(state.Language, state.Result) ?? localizeTelemetryText(state.Language, state.EngineHealthSummary) ?? "Sessão acompanhada pelo motor.",
    resultCards: [
      { label: "Memória aliviada", value: memoryValue, hint: localizeTelemetryText(state.Language, state.Managed), tone: "success" },
      { label: "Perfil dominante", value: profile, hint: localizeTelemetryText(state.Language, state.SessionOptimizationAdaptiveIntensity), tone: "info" },
      { label: "Pressão em segundo plano", value: pressure, hint: localizeTelemetryText(state.Language, state.SessionOptimizationAdaptiveReason), tone: pressure.toLowerCase().includes("normal") ? "neutral" : "warning" },
      { label: "Zero Ping", value: zero, hint: state.NetworkUdpGuardProcessCount ? `${state.NetworkUdpGuardProcessCount} processos monitorados` : undefined, tone: state.NetworkUdpGuardActive ? "info" : "neutral" }
    ],
    events
  };
}
