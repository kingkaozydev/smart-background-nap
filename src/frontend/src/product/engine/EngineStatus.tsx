import type { CSSProperties } from "react";
import { Pause, Play, RotateCcw, ShieldCheck, Zap } from "lucide-react";
import { Button, Metric, StatusBadge, Surface } from "../../design-system/components";
import { useI18n } from "../../i18n";
import type { SmartNapCommand, SmartNapState } from "../../smart-nap";
import { buildEngineStatusViewModel } from "./engineViewModel";
import styles from "./EngineStatus.module.css";

type EngineStatusProps = {
  state: SmartNapState;
  send: (command: SmartNapCommand) => void;
};

type RingStyle = CSSProperties & {
  "--ring-progress": string;
};

export function EngineStatus({ state, send }: EngineStatusProps) {
  const { t } = useI18n();
  const view = buildEngineStatusViewModel(state);
  const ringStyle: RingStyle = { "--ring-progress": `${view.ringProgress}%` };
  const pauseLabel = view.isPaused ? t("resumeMotor", "Retomar motor") : t("pauseMotor", "Pausar motor");
  const needsElevation = Number(state.PermissionDeniedCount ?? 0) > 0 && state.IsElevated !== true;

  return (
    <Surface className={styles.panel} aria-labelledby="engine-status-title">
      <header className={styles.header}>
        <div className={styles.heading}>
          {view.eyebrow ? <span className={styles.eyebrow}>{view.eyebrow}</span> : null}
          <h3 id="engine-status-title">{view.title}</h3>
          <strong>{view.subtitle}</strong>
          <p>{view.detail}</p>
        </div>
        {view.statusBadge ? <StatusBadge tone={view.statusBadge.tone} dot>{view.statusBadge.label}</StatusBadge> : null}
      </header>

      <section className={styles.group} aria-label={t("engineProcessingK", "Processamento da sessão")}>
        <div className={styles.groupHeader}>
          <span />
          <strong>{t("engineProcessingK", "Processamento da sessão")}</strong>
        </div>
        <div className={styles.metricsGrid}>
          {view.processingMetrics.map(metric => (
            <Metric key={metric.label} label={metric.label} value={metric.value} hint={metric.hint} />
          ))}
        </div>
      </section>

      <section className={styles.group} aria-label={t("engineRhythmK", "Resumo do ciclo")}>
        <div className={styles.groupHeader}>
          <span />
          <strong>{t("engineRhythmK", "Resumo do ciclo")}</strong>
        </div>
        <div className={styles.cycleLayout}>
          <div className={styles.ringBlock}>
            <div className={styles.ring} style={ringStyle} aria-label={`${view.ringValue} ${view.ringLabel}`}>
              <div className={styles.ringInner}>
                <strong>{view.ringValue}</strong>
                <span>{view.ringLabel}</span>
              </div>
            </div>
            <p>{view.ringHint}</p>
          </div>

          <div className={styles.cycleGrid}>
            {view.cycleMetrics.map(metric => (
              <Metric key={metric.label} label={metric.label} value={metric.value} hint={metric.hint} />
            ))}
          </div>
        </div>
        <div className={styles.nextPass}>{view.nextPass}</div>
      </section>

      <div className={styles.actions}>
        <Button variant="primary" leadingIcon={<Zap size={16} />} loading={view.isBusy} onClick={() => send({ action: "apply" })}>
          {t("apply", "Otimizar agora")}
        </Button>
        <Button variant="secondary" leadingIcon={view.isPaused ? <Play size={16} /> : <Pause size={16} />} onClick={() => send({ action: "toggleMotor" })}>
          {pauseLabel}
        </Button>
        <Button variant="tertiary" leadingIcon={<RotateCcw size={16} />} onClick={() => send({ action: "restore" })}>
          {t("restore", "Restaurar")}
        </Button>
        {needsElevation ? (
          <Button variant="secondary" leadingIcon={<ShieldCheck size={16} />} onClick={() => send({ action: "runElevatedApply" })}>
            {t("requestAdmin", "Liberar com administrador")}
          </Button>
        ) : null}
      </div>
    </Surface>
  );
}
