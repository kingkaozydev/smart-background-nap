import styles from "./Metric.module.css";

type MetricProps = {
  label: string;
  value: React.ReactNode;
  hint?: React.ReactNode;
};

export function Metric({ label, value, hint }: MetricProps) {
  return (
    <div className={styles.metric}>
      <span className={styles.label}>{label}</span>
      <strong className={styles.value}>{value}</strong>
      {hint ? <span className={styles.hint}>{hint}</span> : null}
    </div>
  );
}
