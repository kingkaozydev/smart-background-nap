import type { SmartNapState, SystemOptimizationRecommendation } from "../../smart-nap";

export type OptimizationTier = "safe" | "optional" | "experimental";

export type OptimizationRecommendationView = {
  id: string;
  tier: OptimizationTier;
  title: string;
  summary: string;
  category: string;
  reason?: string;
  compatibility?: string;
  impact?: string;
  risk?: string;
  restart?: string;
  backup?: string;
  currentValue?: string;
  recommendedValue?: string;
  safetyGate?: string;
  selectedByDefault: boolean;
  requiresRestart: boolean;
  requiresAdmin: boolean;
  backupRequired: boolean;
  reversible: boolean;
};

export type OptimizationCenterViewModel = {
  visible: boolean;
  title: string;
  subtitle: string;
  summary: string;
  counts: {
    total: number;
    safe: number;
    optional: number;
    experimental: number;
    restart: number;
  };
  recommendations: OptimizationRecommendationView[];
};

type RecommendationRecord = SystemOptimizationRecommendation & Record<string, unknown>;

type IntegrityRecord = {
  Recommendations?: SystemOptimizationRecommendation[];
  RecommendationCount?: number;
  SafeRecommendationCount?: number;
  OptionalRecommendationCount?: number;
  ExperimentalRecommendationCount?: number;
  RestartRecommendationCount?: number;
};

function clean(value: unknown): string | undefined {
  if (typeof value !== "string") return undefined;
  const trimmed = value.trim();
  if (!trimmed || trimmed === "--" || /^undefined|null$/i.test(trimmed)) return undefined;
  return trimmed.replace(/\s+/g, " ");
}

function bool(value: unknown): boolean {
  return value === true || value === "true" || value === 1;
}

function numberValue(value: unknown): number | undefined {
  return typeof value === "number" && Number.isFinite(value) ? value : undefined;
}

function field(record: RecommendationRecord, key: keyof SystemOptimizationRecommendation): unknown {
  return record[key];
}

function tier(value: unknown): OptimizationTier {
  const lower = (clean(value) ?? "optional").toLowerCase();
  if (lower === "safe") return "safe";
  if (lower === "experimental") return "experimental";
  return "optional";
}

function tierLabel(value: OptimizationTier): string {
  if (value === "safe") return "Segura";
  if (value === "experimental") return "Experimental";
  return "Opcional";
}

function recommendationArray(state: SmartNapState): SystemOptimizationRecommendation[] {
  const nested = state.SystemIntegrity as IntegrityRecord | undefined;
  if (nested && Array.isArray(nested.Recommendations) && nested.Recommendations.length) return nested.Recommendations;
  if (Array.isArray(state.SystemIntegrityRecommendations)) return state.SystemIntegrityRecommendations;
  return [];
}

function canSurface(record: RecommendationRecord): boolean {
  return bool(field(record, "CanApply")) && Boolean(clean(field(record, "Id"))) && Boolean(clean(field(record, "Title")));
}

function normalizeRecommendation(raw: SystemOptimizationRecommendation): OptimizationRecommendationView | undefined {
  const record = raw as RecommendationRecord;
  if (!canSurface(record)) return undefined;
  const normalizedTier = tier(field(record, "Tier"));

  return {
    id: clean(field(record, "Id")) ?? "recommendation",
    tier: normalizedTier,
    title: clean(field(record, "Title")) ?? "Recomendação do sistema",
    summary: clean(field(record, "Summary")) ?? "Sugestão baseada no estado atual do Windows.",
    category: clean(field(record, "Category")) ?? "Sistema",
    reason: clean(field(record, "Reason")),
    compatibility: clean(field(record, "Compatibility")),
    impact: clean(field(record, "Impact")),
    risk: clean(field(record, "Risk")),
    restart: clean(field(record, "Restart")),
    backup: clean(field(record, "Backup")),
    currentValue: clean(field(record, "CurrentValue")),
    recommendedValue: clean(field(record, "RecommendedValue")),
    safetyGate: clean(field(record, "SafetyGate")),
    selectedByDefault: bool(field(record, "SelectedByDefault")),
    requiresRestart: bool(field(record, "RequiresRestart")) || bool(field(record, "RequiresSignOut")),
    requiresAdmin: bool(field(record, "RequiresAdmin")),
    backupRequired: bool(field(record, "BackupRequired")),
    reversible: bool(field(record, "Reversible")) || normalizedTier === "safe"
  };
}

function countByTier(recommendations: OptimizationRecommendationView[], value: OptimizationTier): number {
  return recommendations.filter(item => item.tier === value).length;
}

function countText(count: number, singular: string, plural: string): string {
  return `${count} ${count === 1 ? singular : plural}`;
}

export function optimizationTierLabel(value: OptimizationTier): string {
  return tierLabel(value);
}

export function buildOptimizationCenterViewModel(state: SmartNapState): OptimizationCenterViewModel {
  const recommendations = recommendationArray(state).map(normalizeRecommendation).filter((item): item is OptimizationRecommendationView => Boolean(item));
  const nested = state.SystemIntegrity as IntegrityRecord | undefined;
  const safe = numberValue(state.SystemIntegritySafeRecommendationCount) ?? numberValue(nested?.SafeRecommendationCount) ?? countByTier(recommendations, "safe");
  const optional = numberValue(state.SystemIntegrityOptionalRecommendationCount) ?? numberValue(nested?.OptionalRecommendationCount) ?? countByTier(recommendations, "optional");
  const experimental = numberValue(state.SystemIntegrityExperimentalRecommendationCount) ?? numberValue(nested?.ExperimentalRecommendationCount) ?? countByTier(recommendations, "experimental");
  const restart = numberValue(state.SystemIntegrityRestartRecommendationCount) ?? numberValue(nested?.RestartRecommendationCount) ?? recommendations.filter(item => item.requiresRestart).length;
  const total = recommendations.length;

  return {
    visible: total > 0,
    title: "Recomendações para este PC",
    subtitle: "Sugestões baseadas no Windows, no hardware e em regras validadas do Smart Nap.",
    summary: [countText(total, "sugestão", "sugestões"), safe ? `${safe} seguras` : undefined, optional ? `${optional} opcionais` : undefined, experimental ? `${experimental} experimentais` : undefined, restart ? `${restart} exigem reinício` : undefined].filter(Boolean).join(" · "),
    counts: { total, safe, optional, experimental, restart },
    recommendations
  };
}
