import { Gauge } from "lucide-react";
import { Metric, StatusBadge } from "../../design-system/components";
import { useI18n } from "../../i18n";
import type { SmartNapState } from "../../smart-nap";
import { buildSessionSummaryViewModel } from "./sessionViewModel";
import styles from "./SessionSummary.module.css";

type SessionSummaryProps = {
  state: SmartNapState;
};

export function SessionSummary({ state }: SessionSummaryProps) {
  const { t } = useI18n();
  const view = buildSessionSummaryViewModel(state);

  return (
    <section className={styles.summary} aria-labelledby="session-summary-title" data-ui="session-summary" data-active={view.active ? "true" : "false"} data-notice={view.notice ? "true" : "false"}>
      <div className={styles.overview}>
        <header className={styles.header}>
          <div className={styles.heading}>
            <span>{view.eyebrow}</span>
            <h3 id="session-summary-title">{view.title}</h3>
            <p>{view.subtitle}</p>
          </div>
          <StatusBadge tone={view.badgeTone} dot>{view.badge}</StatusBadge>
        </header>

        <p className={styles.detail}>{view.detail}</p>
      </div>

      <div className={styles.stats}>
        {view.stats.map(stat => (
          <Metric key={stat.label} label={stat.label} value={stat.value} hint={stat.hint} />
        ))}
      </div>

      <div className={styles.features} aria-label={t("sessionResources", "Recursos da sessão")}>
        {view.features.map(feature => (
          <div key={feature.label} className={styles.feature} data-tone={feature.tone}>
            <span>{feature.label}</span>
            <strong>{feature.value}</strong>
            {feature.hint ? <em>{feature.hint}</em> : null}
          </div>
        ))}
      </div>

      {view.notice ? (
        <aside className={styles.notice} data-tone={view.notice.tone}>
          <Gauge size={16} aria-hidden="true" />
          <div>
            <strong>{view.notice.title}</strong>
            <span>{view.notice.summary}</span>
          </div>
        </aside>
      ) : null}
    </section>
  );
}
