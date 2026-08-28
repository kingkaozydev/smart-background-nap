import { Gauge, MemoryStick, ShieldCheck, SlidersHorizontal } from "lucide-react";
import { StatusBadge, Surface } from "../../design-system/components";
import type { SmartNapCommand, SmartNapState } from "../../smart-nap";
import { OptimizationCenter } from "../optimization";
import styles from "./SystemPage.module.css";
import { buildSystemPageViewModel, type SystemHealthItemId } from "./systemPageViewModel";

type SystemPageProps = {
  state: SmartNapState;
  send: (command: SmartNapCommand) => void;
};

function HealthIcon({ id }: { id: SystemHealthItemId }) {
  if (id === "memory") return <MemoryStick size={18} aria-hidden="true" />;
  if (id === "runtime") return <Gauge size={18} aria-hidden="true" />;
  if (id === "recommendations") return <SlidersHorizontal size={18} aria-hidden="true" />;
  return <ShieldCheck size={18} aria-hidden="true" />;
}

export function SystemPage({ state, send }: SystemPageProps) {
  const view = buildSystemPageViewModel(state);

  return (
    <section className={styles.page} aria-labelledby="system-page-title" data-ui="system-consumer-view">
      <Surface className={styles.overview} flat>
        <header className={styles.header}>
          <div className={styles.heading}>
            <span>Sistema</span>
            <h2 id="system-page-title">Saúde do Smart Nap</h2>
            <p>Um resumo claro da proteção atual e do que realmente precisa da sua atenção.</p>
          </div>
          <StatusBadge tone={view.tone} dot>{view.badge}</StatusBadge>
        </header>

        <div className={styles.healthSummary} data-tone={view.tone}>
          <div className={styles.summaryIcon} aria-hidden="true"><ShieldCheck size={21} /></div>
          <div>
            <strong>{view.title}</strong>
            <span>{view.summary}</span>
          </div>
        </div>

        <dl className={styles.healthGrid}>
          {view.items.map(item => (
            <div key={item.id} className={styles.healthItem} data-tone={item.tone}>
              <dt>
                <span className={styles.itemIcon}><HealthIcon id={item.id} /></span>
                <span className={styles.itemCopy}>
                  <strong>{item.label}</strong>
                  <small>{item.detail}</small>
                </span>
              </dt>
              <dd>{item.value}</dd>
            </div>
          ))}
        </dl>
      </Surface>

      {view.hasRecommendations ? (
        <OptimizationCenter state={state} send={send} />
      ) : (
        <Surface className={styles.upToDate} tone="secondary" flat>
          <ShieldCheck size={20} aria-hidden="true" />
          <div>
            <strong>Nenhuma recomendação pendente</strong>
            <span>Quando houver um ajuste compatível e reversível para este PC, ele aparecerá aqui para sua aprovação.</span>
          </div>
        </Surface>
      )}
    </section>
  );
}
