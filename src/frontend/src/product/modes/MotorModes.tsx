import { BriefcaseBusiness, Crosshair, Gamepad2, Moon, Radio, Sparkles } from "lucide-react";
import { useMemo, useState } from "react";
import { Button, Modal, SegmentedControl, StatusBadge, Surface, Switch } from "../../design-system/components";
import type { SessionMode, SmartNapCommand, SmartNapState } from "../../smart-nap";
import styles from "./MotorModes.module.css";

type MotorModesProps = {
  state: SmartNapState;
  send: (command: SmartNapCommand) => void;
};

type ModeDefinition = {
  value: SessionMode;
  label: string;
  summary: string;
  detail: string;
  accent: string;
  icon: typeof Sparkles;
  benefits: string[];
};

type EnergyChoice = "keep" | "activate" | "restore" | "balanced";

const modes: ModeDefinition[] = [
  { value: "Auto", label: "Auto", summary: "Equilíbrio automático para uso diário.", detail: "O motor reconhece o contexto e ajusta a intensidade sem exigir uma escolha manual.", accent: "info", icon: Sparkles, benefits: ["Uso diário", "Adaptação automática", "Retorno rápido"] },
  { value: "Gaming", label: "Jogos", summary: "Prioriza o jogo ativo sem fechar o restante.", detail: "Coordena CPU, memória, I/O, rede e retorno ao primeiro plano durante partidas.", accent: "warning", icon: Gamepad2, benefits: ["Desempenho", "Sessão protegida", "Apps controlados"] },
  { value: "Competitive", label: "Competitivo", summary: "Aumenta a resposta em partidas online.", detail: "Usa a política mais responsiva disponível e preserva voz, anti-cheat e dependências do jogo.", accent: "info", icon: Crosshair, benefits: ["Resposta", "Zero Ping", "CPU-Bound Assist"] },
  { value: "Streamer", label: "Live", summary: "Protege jogo, captura, voz e encoder.", detail: "Mantém os processos da transmissão protegidos enquanto reduz auxiliares dispensáveis.", accent: "success", icon: Radio, benefits: ["Estabilidade", "Encoder protegido", "Live Guard"] },
  { value: "Work", label: "Trabalho", summary: "Mantém ferramentas e chamadas responsivas.", detail: "Favorece navegadores, reuniões, IDEs e multitarefa sem aplicar um plano de jogo.", accent: "indigo", icon: BriefcaseBusiness, benefits: ["Responsivo", "Chamadas", "Multitarefa"] },
  { value: "Focus", label: "Foco", summary: "Alivia aplicativos parados com mais firmeza.", detail: "Reduz distrações e pressão de fundo enquanto preserva a janela que você está usando.", accent: "danger", icon: Moon, benefits: ["Fundo leve", "Janela ativa", "Menos disputa"] }
];

function normalizeMode(value: unknown): SessionMode {
  const text = typeof value === "string" ? value.toLowerCase() : "auto";
  if (text.includes("compet")) return "Competitive";
  if (text.includes("stream") || text.includes("live")) return "Streamer";
  if (text.includes("gam") || text.includes("jogo")) return "Gaming";
  if (text.includes("work") || text.includes("trabalho")) return "Work";
  if (text.includes("focus") || text.includes("foco")) return "Focus";
  return "Auto";
}

function requiresEnergyChoice(mode: SessionMode): boolean {
  return mode === "Gaming" || mode === "Competitive" || mode === "Streamer" || mode === "Auto";
}

export function MotorModes({ state, send }: MotorModesProps) {
  const currentMode = normalizeMode(state.SessionMode);
  const [pendingMode, setPendingMode] = useState<SessionMode | null>(null);
  const [energy, setEnergy] = useState<EnergyChoice>("keep");
  const [idleEnabled, setIdleEnabled] = useState(Boolean(state.EnergyIdleGuardEnabled));
  const [idleMinutes, setIdleMinutes] = useState(Number(state.EnergyIdleGuardMinutes) || 10);
  const current = useMemo(() => modes.find(mode => mode.value === currentMode) ?? modes[0], [currentMode]);
  const PendingIcon = modes.find(mode => mode.value === pendingMode)?.icon ?? Sparkles;

  function chooseMode(mode: SessionMode) {
    if (mode === currentMode) return;
    if (requiresEnergyChoice(mode)) {
      setEnergy("keep");
      setPendingMode(mode);
      return;
    }
    send({ action: "setSessionMode", mode, energy: "keep" });
  }

  function applyPendingMode() {
    if (!pendingMode) return;
    send({ action: "setSessionMode", mode: pendingMode, energy, idleEnabled, idleMinutes });
    setPendingMode(null);
  }

  const energyOptions: Array<{ value: EnergyChoice; label: string }> = pendingMode === "Auto"
    ? [
        { value: "keep", label: "Manter atual" },
        { value: "restore", label: "Restaurar anterior" },
        { value: "balanced", label: "Equilibrado" }
      ]
    : [
        { value: "keep", label: "Manter atual" },
        { value: "activate", label: "Usar Smart Nap" }
      ];

  return (
    <Surface className={styles.section} aria-labelledby="motor-modes-title">
      <header className={styles.header}>
        <div>
          <span>Sessão</span>
          <h3 id="motor-modes-title">Modo do motor</h3>
          <p>Escolha como o Smart Nap deve coordenar os recursos deste PC.</p>
        </div>
        <div className={styles.currentPlan}>
          <span>Plano atual</span>
          <strong>{String(state.PowerPlanName ?? "Sem mudança")}</strong>
        </div>
      </header>

      <div className={styles.modeGrid} role="radiogroup" aria-label="Modo do motor">
        {modes.map(mode => {
          const Icon = mode.icon;
          const selected = mode.value === currentMode;
          return (
            <button
              key={mode.value}
              type="button"
              className={styles.mode}
              data-selected={selected ? "true" : "false"}
              data-tone={mode.accent}
              role="radio"
              aria-checked={selected}
              onClick={() => chooseMode(mode.value)}
            >
              <span className={styles.modeIcon}><Icon size={17} aria-hidden="true" /></span>
              {selected ? <StatusBadge tone="info" dot>Aplicado</StatusBadge> : null}
              <strong>{mode.label}</strong>
              <p>{mode.summary}</p>
              <small>{mode.benefits[0]}</small>
            </button>
          );
        })}
      </div>

      <div className={styles.detailGrid}>
        <section className={styles.explanation}>
          <span>Detalhes do modo</span>
          <h4>Como o modo {current.label} atua</h4>
          <p>{current.detail}</p>
          <div className={styles.benefits}>{current.benefits.map(benefit => <span key={benefit}>{benefit}</span>)}</div>
          <div className={styles.planRow}>
            <span>Plano recomendado</span>
            <strong>{currentMode === "Gaming" || currentMode === "Competitive" ? "Smart Nap MODO JOGO" : currentMode === "Streamer" ? "Smart Nap LIVE" : "Sem mudança necessária"}</strong>
          </div>
        </section>

        <div className={styles.statuses}>
          <div><span>Contexto detectado</span><strong>{String(state.IntentName ?? current.label)}</strong><small>{Number(state.IntentConfidence) || 0}% de confiança</small></div>
          <div><span>Regras manuais</span><strong>{Number(state.ManualPolicyCount) || 0} regras ativas</strong><small>Prioridade manual prevalece sobre a automação.</small></div>
          <div data-tone="success"><span>Permissões</span><strong>{Number(state.PermissionDeniedCount) ? "Revisão necessária" : "Sem bloqueios"}</strong><small>{Number(state.PermissionDeniedCount) ? `${state.PermissionDeniedCount} processos sem acesso` : "Permissões necessárias disponíveis."}</small></div>
        </div>
      </div>

      <Modal title="Aplicar modo do motor" open={Boolean(pendingMode)} onClose={() => setPendingMode(null)}>
        <div className={styles.modeDialog}>
          <div className={styles.dialogIntro}>
            <span className={styles.dialogIcon}><PendingIcon size={20} aria-hidden="true" /></span>
            <div>
              <strong>{modes.find(mode => mode.value === pendingMode)?.label}</strong>
              <p>O modo será aplicado agora. Escolha também como tratar o plano de energia do Windows.</p>
            </div>
          </div>
          <SegmentedControl label="Plano de energia" value={energy} options={energyOptions} onChange={setEnergy} />
          <div className={styles.idleRow}>
            <div>
              <strong>Retorno automático por inatividade</strong>
              <span>Restaura a política quando o PC fica sem uso pelo período definido.</span>
            </div>
            <Switch checked={idleEnabled} label="Retorno automático por inatividade" onClick={() => setIdleEnabled(value => !value)} />
          </div>
          {idleEnabled ? (
            <label className={styles.minutes}>
              <span>Minutos de inatividade</span>
              <input type="number" min={1} max={120} value={idleMinutes} onChange={event => setIdleMinutes(Math.max(1, Math.min(120, Number(event.currentTarget.value) || 1)))} />
            </label>
          ) : null}
          <div className={styles.dialogActions}>
            <Button variant="secondary" onClick={() => setPendingMode(null)}>Cancelar</Button>
            <Button variant="primary" onClick={applyPendingMode}>Aplicar modo</Button>
          </div>
        </div>
      </Modal>
    </Surface>
  );
}
