import { translate } from "../i18n";
import type { SmartNapState } from "./types";

type TelemetryRow = Record<string, unknown>;

function clean(value: unknown): string | undefined {
  if (typeof value !== "string") return undefined;
  const text = value.trim().replace(/\s+/g, " ");
  if (!text || text === "-" || text === "--" || /^(?:undefined|null)$/i.test(text)) return undefined;
  return text;
}

function positiveNumber(value: unknown): number | undefined {
  if (typeof value !== "number" || !Number.isFinite(value) || value <= 0) return undefined;
  return value;
}

function normalizeKey(value: string): string {
  return value.toLowerCase().replace(/[^a-z0-9]+/g, "");
}

export function localizeTelemetryText(language: unknown, value: unknown): string | undefined {
  const text = clean(value);
  if (!text) return undefined;

  const exact: Record<string, [string, string]> = {
    notanalyzed: ["telemetryAnalysisPending", "Aguardando análise"],
    waitingforgame: ["telemetryWaitingGame", "Aguardando jogo"],
    dashboardactive: ["telemetryDashboardActive", "Dashboard ativo"],
    wakeguardactive: ["telemetryWakeGuardActive", "Retorno rápido ativo"],
    wakeguardenabled: ["telemetryWakeGuardActive", "Retorno rápido ativo"],
    wakeguardinactive: ["telemetryWakeGuardInactive", "Retorno rápido inativo"],
    wakeguarddisabled: ["telemetryWakeGuardInactive", "Retorno rápido inativo"],
    fastwake: ["telemetryActive", "Ativo"],
    motoractive: ["telemetryActive", "Ativo"],
    startupoff: ["telemetryStartupDisabled", "Inicialização desativada"],
    startupon: ["telemetryStartupEnabled", "Inicialização ativada"],
    work: ["telemetryModeWork", "Trabalho"],
    moderate: ["telemetryPressureModerate", "Moderada"],
    elevated: ["telemetryPressureElevated", "Elevada"],
    balanced: ["telemetryBalanced", "Equilibrado"],
    deep: ["telemetryStrong", "Forte"],
    strong: ["telemetryStrong", "Forte"],
    light: ["telemetryLight", "Leve"],
    auto: ["telemetryAutomatic", "Automático"],
    healthy: ["telemetryHealthy", "Saudável"],
    protected: ["telemetryProtected", "Protegido"],
    ready: ["telemetryReady", "Pronto"],
    active: ["telemetryActive", "Ativo"],
    enabled: ["telemetryEnabled", "Ativado"],
    disabled: ["telemetryDisabled", "Desativado"],
    inactive: ["telemetryInactive", "Inativo"],
    off: ["telemetryDisabled", "Desativado"],
    on: ["telemetryActive", "Ativo"],
    normal: ["telemetryNormal", "Normal"]
  };

  const mapped = exact[normalizeKey(text)];
  if (mapped) return translate(language, mapped[0], mapped[1]);

  const freeMemory = text.match(/^RAM\s+([\d.,]+)\s*(GB|MB)\s+free$/i);
  if (freeMemory) {
    return translate(language, "telemetryMemoryFree", `${freeMemory[1]} ${freeMemory[2]} livres`, {
      value: freeMemory[1],
      unit: freeMemory[2].toUpperCase()
    });
  }

  return text
    .replace(/\bstartup\s+off\b/gi, translate(language, "telemetryStartupDisabled", "Inicialização desativada"))
    .replace(/\bstartup\s+on\b/gi, translate(language, "telemetryStartupEnabled", "Inicialização ativada"))
    .replace(/\bdashboard[-\s]+active\b/gi, translate(language, "telemetryDashboardActive", "Dashboard ativo"))
    .replace(/\bwake[-\s]+guard[-\s]+(?:active|enabled)\b/gi, translate(language, "telemetryWakeGuardActive", "Retorno rápido ativo"))
    .replace(/\bwake[-\s]+guard[-\s]+(?:inactive|disabled|off)\b/gi, translate(language, "telemetryWakeGuardInactive", "Retorno rápido inativo"));
}

export function deriveTelemetryCounts(state: SmartNapState): { appCount: number; processCount: number } {
  const rows = (Array.isArray(state.Rows) ? state.Rows : Array.isArray(state.Apps) ? state.Apps : []) as TelemetryRow[];
  const rowAppCount = rows.length || undefined;
  const rowProcessCount = rows.length
    ? rows.reduce((total, row) => {
        const instances = Number(row.InstanceCount ?? row.ProcessCount ?? 1);
        return total + (Number.isFinite(instances) && instances > 0 ? instances : 1);
      }, 0)
    : undefined;
  const managedNumber = clean(state.Managed)?.match(/\d+/)?.[0];

  const appCount = positiveNumber(state.SessionOptimizationAppCount)
    ?? positiveNumber(state.AppCount)
    ?? positiveNumber(state.ProtectedApps)
    ?? rowAppCount
    ?? (managedNumber ? Number(managedNumber) : 0);
  const processCount = positiveNumber(state.SessionOptimizationProcessCount)
    ?? positiveNumber(state.ProcessCount)
    ?? rowProcessCount
    ?? appCount;

  return { appCount, processCount };
}
