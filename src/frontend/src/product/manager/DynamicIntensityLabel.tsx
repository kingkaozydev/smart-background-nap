import { StatusBadge } from "../../design-system/components";
import type { IntensityTone } from "./managerViewModel";
import styles from "./LiveManager.module.css";

type DynamicIntensityLabelProps = {
  policy: string;
  intensity: string;
  tone: IntensityTone;
};

export function DynamicIntensityLabel({ policy, intensity, tone }: DynamicIntensityLabelProps) {
  return (
    <div className={styles.intensity} aria-label={`Política ${policy}. Intensidade ${intensity}.`}>
      <span>{policy}</span>
      <StatusBadge tone={tone} dot>{intensity}</StatusBadge>
    </div>
  );
}
