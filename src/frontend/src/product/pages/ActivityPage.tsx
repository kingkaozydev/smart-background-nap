import { Activity } from "lucide-react";
import { Metric, StatusBadge, Surface } from "../../design-system/components";
import { MotorActivity } from "../activity";
import type { SmartNapState } from "../../smart-nap";
import styles from "./Pages.module.css";

type ActivityPageProps = {
  state: SmartNapState;
};

export function ActivityPage({ state }: ActivityPageProps) {
  const eventCount = Array.isArray(state.Logs) ? state.Logs.length : Array.isArray(state.Events) ? state.Events.length : 0;
  const lastEvent = typeof state.LastEventAge === "string" && state.LastEventAge.trim() ? state.LastEventAge : "agora";
  const nextPass = typeof state.NextPass === "string" && state.NextPass.trim() ? state.NextPass : "aguardando";

  return (
    <section className={styles.page} aria-labelledby="activity-page-title">
      <Surface className={styles.hero}>
        <div className={styles.heading}>
          <span>Atividade</span>
          <h2 id="activity-page-title">Registro do motor</h2>
          <p>Eventos recentes, impacto atual e sinais de sessão usando o mesmo modelo visual do aplicativo.</p>
        </div>
        <div className={styles.summaryGrid}>
          <Metric label="Eventos visíveis" value={eventCount || "--"} hint="Retenção recente" />
          <Metric label="Última atualização" value={lastEvent} />
          <Metric label="Próximo ciclo" value={nextPass} />
        </div>
        <StatusBadge tone="info"><Activity size={14} /> Leitura em tempo real</StatusBadge>
      </Surface>

      <MotorActivity state={state} showTechnicalDetails />
    </section>
  );
}
