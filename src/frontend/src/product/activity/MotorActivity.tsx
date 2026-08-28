import { BarChart3 } from "lucide-react";
import { Button, Metric, Surface } from "../../design-system/components";
import type { SmartNapState } from "../../smart-nap";
import { buildMotorActivityViewModel } from "./activityViewModel";
import styles from "./MotorActivity.module.css";

type MotorActivityProps = {
  state: SmartNapState;
  onOpenAnalysis?: () => void;
  showTechnicalDetails?: boolean;
  density?: "compact" | "comfortable";
};

export function MotorActivity({ state, onOpenAnalysis, showTechnicalDetails = false, density = "comfortable" }: MotorActivityProps) {
  const view = buildMotorActivityViewModel(state);

  return (
    <Surface className={styles.panel} aria-labelledby="motor-activity-title" data-density={density}>
      <header className={styles.header}>
        <div>
          <h3 id="motor-activity-title">{view.title}</h3>
          <p>{view.subtitle}</p>
        </div>
        {onOpenAnalysis ? <Button variant="tertiary" leadingIcon={<BarChart3 size={14} />} onClick={onOpenAnalysis}>Ver análise</Button> : null}
      </header>

      <div className={styles.snapshot}>
        <section className={styles.impact} aria-label="Impacto atual">
          <span>Impacto atual</span>
          <strong>{view.impactTitle}</strong>
          <p>{view.impactSummary}</p>
        </section>

        <section className={styles.results} aria-label="Resultados da sessão">
          {view.resultCards.map(card => (
            <div key={card.label} className={styles.resultCard} data-tone={card.tone}>
              <Metric label={card.label} value={card.value} hint={card.hint} />
            </div>
          ))}
        </section>
      </div>

      <section className={styles.timelineSection} aria-label="Registro de atividade">
        <div className={styles.sectionLabel}>Últimos eventos</div>
        <ol className={styles.timeline}>
          {view.events.map(event => (
            <li key={event.id} className={styles.event} data-severity={event.severity} data-category={event.category} data-log-row={event.id}>
              <div className={styles.eventMeta}>
                <time>{event.timeLabel}</time>
                <span>{event.categoryLabel}</span>
              </div>
              <div className={styles.eventContent}>
                <strong>{event.title}</strong>
                <p>{event.summary}</p>
                {showTechnicalDetails && event.details.length ? (
                  <dl className={styles.details} data-ui="event-details">
                    {event.details.slice(0, 4).map(detail => (
                      <div key={`${event.id}-${detail.label}`}>
                        <dt>{detail.label}</dt>
                        <dd>{detail.value}</dd>
                      </div>
                    ))}
                  </dl>
                ) : null}
              </div>
            </li>
          ))}
        </ol>
      </section>
    </Surface>
  );
}
