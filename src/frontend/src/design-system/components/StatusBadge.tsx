import clsx from "clsx";
import styles from "./StatusBadge.module.css";

export type StatusTone = "neutral" | "info" | "success" | "warning" | "danger" | "indigo";

type StatusBadgeProps = {
  children: React.ReactNode;
  tone?: StatusTone;
  dot?: boolean;
};

export function StatusBadge({ children, tone = "neutral", dot = false }: StatusBadgeProps) {
  return (
    <span className={clsx(styles.badge, styles[tone])}>
      {dot ? <span className={styles.dot} aria-hidden="true" /> : null}
      {children}
    </span>
  );
}
