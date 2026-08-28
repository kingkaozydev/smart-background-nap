import type { LiveManagerFact } from "./managerViewModel";
import styles from "./LiveManager.module.css";

type DecisionReasonProps = {
  title: string;
  summary: string;
  facts: LiveManagerFact[];
  protections: string[];
};

export function DecisionReason({ title, summary, facts, protections }: DecisionReasonProps) {
  return (
    <details className={styles.reason}>
      <summary>Por que?</summary>
      <div className={styles.reasonBody}>
        <strong>{title}</strong>
        <p>{summary}</p>
        <dl className={styles.facts}>
          {facts.map(fact => (
            <div key={fact.label}>
              <dt>{fact.label}</dt>
              <dd>{fact.value}</dd>
            </div>
          ))}
        </dl>
        <div className={styles.protections} aria-label="Proteções aplicadas">
          {protections.map(protection => <span key={protection}>{protection}</span>)}
        </div>
      </div>
    </details>
  );
}
