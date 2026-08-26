import { LoaderCircle } from "lucide-react";
import styles from "./ActivityIndicator.module.css";

type ActivityIndicatorProps = {
  title: string;
  description?: string;
  compact?: boolean;
};

export function ActivityIndicator({ title, description, compact = false }: ActivityIndicatorProps) {
  return (
    <div className={styles.root} data-compact={compact ? "true" : "false"} role="status" aria-live="polite">
      <span className={styles.icon} aria-hidden="true"><LoaderCircle size={18} /></span>
      <span className={styles.copy}>
        <strong>{title}</strong>
        {description ? <span>{description}</span> : null}
      </span>
      <span className={styles.track} aria-hidden="true"><span /></span>
    </div>
  );
}
