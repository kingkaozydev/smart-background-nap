import { BrainCircuit, Network, ShieldCheck } from "lucide-react";
import { StatusBadge, Surface, Switch } from "../../design-system/components";
import type { SmartNapCommand, SmartNapState } from "../../smart-nap";
import styles from "./IntelligenceControls.module.css";

type IntelligenceControlsProps = {
  state: SmartNapState;
  send: (command: SmartNapCommand) => void;
};

export function IntelligenceControls({ state, send }: IntelligenceControlsProps) {
  const learning = Boolean(state.Learning);
  const zeroPing = Boolean(state.NetworkUdpGuard);
  const adaptive = Boolean(state.AdaptiveExclusions);

  return (
    <Surface className={styles.section} aria-labelledby="intelligence-title">
      <header className={styles.header}>
        <div>
          <span>Inteligência</span>
          <h3 id="intelligence-title">Decisões coordenadas pelo contexto</h3>
          <p>Recursos que aprendem o comportamento dos apps e protegem a sessão sem criar ajustes permanentes desnecessários.</p>
        </div>
        <StatusBadge tone="success" dot>{[learning, zeroPing, adaptive].filter(Boolean).length} recursos ativos</StatusBadge>
      </header>

      <div className={styles.rows}>
        <section className={styles.row}>
          <span className={styles.icon} data-tone="indigo"><BrainCircuit size={18} aria-hidden="true" /></span>
          <div className={styles.copy}>
            <strong>Smart Learning</strong>
            <p>Aprende padrões de retorno, atividade e uso para ajustar a intensidade com mais precisão.</p>
          </div>
          <div className={styles.meta}><strong>{Number(state.LearningProfiles) || 0} perfis</strong><span>{learning ? "Aprendendo" : "Pausado"}</span></div>
          <Switch checked={learning} label="Smart Learning" onClick={() => send({ action: "toggleLearning" })} />
        </section>

        <section className={styles.row}>
          <span className={styles.icon} data-tone="info"><Network size={18} aria-hidden="true" /></span>
          <div className={styles.copy}>
            <strong>Zero Ping</strong>
            <p>Reduz a disputa local de CPU, memória e I/O quando uma partida online é detectada.</p>
          </div>
          <div className={styles.meta}><strong>{Number(state.NetworkUdpGuardProcessCount) || 0} processos</strong><span>{state.NetworkUdpGuardActive ? "Proteção ativa" : zeroPing ? "Observando UDP" : "Desativado"}</span></div>
          <Switch checked={zeroPing} label="Zero Ping" onClick={() => send({ action: "toggleUdpGuard" })} />
        </section>

        <section className={styles.row}>
          <span className={styles.icon} data-tone="success"><ShieldCheck size={18} aria-hidden="true" /></span>
          <div className={styles.copy}>
            <strong>Exclusões adaptativas</strong>
            <p>Evita limitar componentes importantes, chamadas, áudio, captura e dependências reconhecidas.</p>
          </div>
          <div className={styles.meta}><strong>Proteção contextual</strong><span>{adaptive ? "Ativa" : "Manual"}</span></div>
          <Switch checked={adaptive} label="Exclusões adaptativas" onClick={() => send({ action: "toggleAdaptiveExclusions" })} />
        </section>
      </div>
    </Surface>
  );
}
