import type { SmartNapState } from "../../smart-nap";
import { buildOptimizationCenterViewModel } from "../optimization/optimizationViewModel";

export type SystemHealthTone = "neutral" | "info" | "success" | "warning" | "danger";
export type SystemHealthItemId = "engine" | "memory" | "runtime" | "recommendations";

export type SystemHealthItem = {
  id: SystemHealthItemId;
  label: string;
  value: string;
  detail: string;
  tone: SystemHealthTone;
};

export type SystemPageViewModel = {
  title: string;
  summary: string;
  badge: string;
  tone: SystemHealthTone;
  hasRecommendations: boolean;
  items: SystemHealthItem[];
};

function normalized(value: unknown): string {
  return typeof value === "string" ? value.trim().toLowerCase() : "";
}

function includesAny(value: string, candidates: string[]): boolean {
  return candidates.some(candidate => value.includes(candidate));
}

function engineItem(state: SmartNapState): SystemHealthItem {
  const health = normalized(state.CoreServiceHealth);

  if (state.CoreServiceRunning === false || includesAny(health, ["critical", "error", "fault", "stopped", "unavailable"])) {
    return {
      id: "engine",
      label: "Motor",
      value: "Precisa de atenção",
      detail: "O serviço de proteção não está respondendo.",
      tone: "danger"
    };
  }

  if (state.MotorPaused) {
    return {
      id: "engine",
      label: "Motor",
      value: "Pausado",
      detail: "As otimizações estão temporariamente suspensas.",
      tone: "warning"
    };
  }

  if (state.CoreServiceRunning === true || includesAny(health, ["healthy", "operational", "running", "ready"])) {
    return {
      id: "engine",
      label: "Motor",
      value: "Operacional",
      detail: "Proteção ativa em segundo plano.",
      tone: "success"
    };
  }

  return {
    id: "engine",
    label: "Motor",
    value: "Verificando",
    detail: "Confirmando o estado da proteção.",
    tone: "neutral"
  };
}

function memoryItem(state: SmartNapState): SystemHealthItem {
  const memory = `${normalized(state.MemoryStabilityState)} ${normalized(state.MemoryPressure)}`;

  if (includesAny(memory, ["critical", "critica", "crítica", "very low"])) {
    return {
      id: "memory",
      label: "Memória",
      value: "Proteção reforçada",
      detail: "A margem disponível está em nível crítico.",
      tone: "danger"
    };
  }

  if (includesAny(memory, ["warning", "attention", "elevated", "pressure", "high", "baixa"])) {
    return {
      id: "memory",
      label: "Memória",
      value: "Em observação",
      detail: "O Smart Nap está preservando uma margem segura.",
      tone: "warning"
    };
  }

  if (includesAny(memory, ["protected", "protegida", "recovering", "recuperando"])) {
    return {
      id: "memory",
      label: "Memória",
      value: "Protegida",
      detail: "A reserva da sessão está preservada.",
      tone: "info"
    };
  }

  return {
    id: "memory",
    label: "Memória",
    value: "Normal",
    detail: "Nenhuma pressão relevante detectada.",
    tone: "success"
  };
}

function runtimeItem(state: SmartNapState): SystemHealthItem {
  if (state.LowImpactRuntimeActive) {
    return {
      id: "runtime",
      label: "Impacto do Smart Nap",
      value: "Baixo",
      detail: "A interface reduziu sua atividade durante a sessão.",
      tone: "success"
    };
  }

  return {
    id: "runtime",
    label: "Impacto do Smart Nap",
    value: "Normal",
    detail: "Uso ajustado ao contexto atual.",
    tone: "neutral"
  };
}

function recommendationItem(count: number): SystemHealthItem {
  if (count > 0) {
    return {
      id: "recommendations",
      label: "Ajustes do sistema",
      value: `${count} para revisar`,
      detail: "Sugestões opcionais e reversíveis.",
      tone: "info"
    };
  }

  return {
    id: "recommendations",
    label: "Ajustes do sistema",
    value: "Em dia",
    detail: "Nenhuma ação necessária neste momento.",
    tone: "success"
  };
}

export function buildSystemPageViewModel(state: SmartNapState): SystemPageViewModel {
  const optimization = buildOptimizationCenterViewModel(state);
  const engine = engineItem(state);
  const memory = memoryItem(state);
  const runtime = runtimeItem(state);
  const recommendations = recommendationItem(optimization.counts.total);
  const deniedPermissions = typeof state.PermissionDeniedCount === "number" ? state.PermissionDeniedCount : 0;
  const items = [engine, memory, runtime, recommendations];

  if (engine.tone === "danger") {
    return {
      title: "O motor precisa de atenção",
      summary: "O serviço responsável pelas otimizações não está respondendo. Reinicie o Smart Nap antes de iniciar uma sessão.",
      badge: "Ação necessária",
      tone: "danger",
      hasRecommendations: optimization.visible,
      items
    };
  }

  if (state.MotorPaused) {
    return {
      title: "As otimizações estão pausadas",
      summary: "O Smart Nap continua acompanhando o sistema, mas não aplicará novas decisões até o motor ser retomado.",
      badge: "Motor pausado",
      tone: "warning",
      hasRecommendations: optimization.visible,
      items
    };
  }

  if (memory.tone === "danger" || deniedPermissions > 0) {
    return {
      title: "A proteção foi reforçada",
      summary: deniedPermissions > 0
        ? "Algumas ações precisam de permissão para funcionar por completo. O restante da proteção continua ativo."
        : "A memória disponível está baixa e o Smart Nap aumentou a proteção dos aplicativos em segundo plano.",
      badge: "Atenção",
      tone: "warning",
      hasRecommendations: optimization.visible,
      items
    };
  }

  if (optimization.visible) {
    const count = optimization.counts.total;
    return {
      title: "Seu PC está protegido",
      summary: `O Smart Nap está funcionando normalmente. ${count} ${count === 1 ? "ajuste opcional está disponível" : "ajustes opcionais estão disponíveis"} para revisão.`,
      badge: "Revisão disponível",
      tone: "info",
      hasRecommendations: true,
      items
    };
  }

  return {
    title: "Tudo funcionando normalmente",
    summary: "O motor, a memória e o próprio Smart Nap estão operando dentro do esperado.",
    badge: "Sistema pronto",
    tone: "success",
    hasRecommendations: false,
    items
  };
}
