import { useEffect, useMemo, useState } from "react";
import { FileCheck2, ShieldCheck } from "lucide-react";
import { Button, Modal, StatusBadge, Surface } from "../../design-system/components";
import type { SmartNapCommand, SmartNapState } from "../../smart-nap";
import { buildOptimizationCenterViewModel, optimizationTierLabel } from "./optimizationViewModel";
import styles from "./OptimizationCenter.module.css";

type OptimizationCenterProps = {
  state: SmartNapState;
  send: (command: SmartNapCommand) => void;
};

export function OptimizationCenter({ state, send }: OptimizationCenterProps) {
  const view = buildOptimizationCenterViewModel(state);
  const recommendationKey = view.recommendations.map(item => `${item.id}:${item.selectedByDefault ? "1" : "0"}`).join("|");
  const defaults = useMemo(() => new Set(view.recommendations.filter(item => item.selectedByDefault).map(item => item.id)), [recommendationKey]);
  const [selected, setSelected] = useState<Set<string>>(() => defaults);
  const [reviewOpen, setReviewOpen] = useState(false);

  useEffect(() => {
    setSelected(defaults);
  }, [defaults]);

  if (!view.visible) return null;

  const selectedItems = view.recommendations.filter(item => selected.has(item.id));
  const restartCount = selectedItems.filter(item => item.requiresRestart).length;

  function setChecked(id: string, checked: boolean) {
    setSelected(current => {
      const next = new Set(current);
      if (checked) next.add(id);
      else next.delete(id);
      return next;
    });
  }

  function selectTier(tier: "safe" | "recommended" | "clear") {
    if (tier === "clear") {
      setSelected(new Set());
      return;
    }

    const next = new Set<string>();
    for (const item of view.recommendations) {
      if (tier === "safe" && item.tier === "safe") next.add(item.id);
      if (tier === "recommended" && item.tier !== "experimental") next.add(item.id);
    }
    setSelected(next);
  }

  return (
    <Surface className={styles.center} aria-labelledby="optimization-center-title">
      <header className={styles.header}>
        <div>
        <span>Integridade da otimização</span>
          <h3 id="optimization-center-title">{view.title}</h3>
          <p>{view.subtitle}</p>
        </div>
        <StatusBadge tone="warning" dot>{view.summary}</StatusBadge>
      </header>

      <div className={styles.tools} aria-label="Seleção de recomendações">
        <Button variant="secondary" onClick={() => selectTier("safe")}>Selecionar seguras</Button>
        <Button variant="tertiary" onClick={() => selectTier("recommended")}>Selecionar recomendadas</Button>
        <Button variant="tertiary" onClick={() => selectTier("clear")}>Limpar</Button>
      </div>

      <ol className={styles.list}>
        {view.recommendations.map(item => (
          <li key={item.id} className={styles.item} data-tier={item.tier}>
            <label className={styles.check}>
              <input type="checkbox" checked={selected.has(item.id)} onChange={event => setChecked(item.id, event.currentTarget.checked)} />
              <span aria-hidden="true" />
            </label>
            <div className={styles.body}>
              <div className={styles.rowTop}>
                <StatusBadge tone={item.tier === "safe" ? "success" : item.tier === "experimental" ? "warning" : "info"}>{optimizationTierLabel(item.tier)}</StatusBadge>
                <span>{item.category}</span>
              </div>
              <strong>{item.title}</strong>
              <p>{item.summary}</p>
              <details className={styles.details}>
        <summary>Detalhes técnicos</summary>
                <dl>
                  {item.reason ? <div><dt>Motivo</dt><dd>{item.reason}</dd></div> : null}
                  {item.compatibility ? <div><dt>Compatibilidade</dt><dd>{item.compatibility}</dd></div> : null}
                  {item.impact ? <div><dt>Impacto esperado</dt><dd>{item.impact}</dd></div> : null}
                  {item.risk ? <div><dt>Risco</dt><dd>{item.risk}</dd></div> : null}
                  {item.restart ? <div><dt>Reinício</dt><dd>{item.restart}</dd></div> : null}
                  {item.backup ? <div><dt>Backup</dt><dd>{item.backup}</dd></div> : null}
                  {item.currentValue ? <div><dt>Valor atual</dt><dd>{item.currentValue}</dd></div> : null}
                  {item.recommendedValue ? <div><dt>Valor sugerido</dt><dd>{item.recommendedValue}</dd></div> : null}
                  {item.safetyGate ? <div><dt>Trava de segurança</dt><dd>{item.safetyGate}</dd></div> : null}
                </dl>
              </details>
            </div>
          </li>
        ))}
      </ol>

      <footer className={styles.footer}>
        <span>{selectedItems.length} selecionadas · {restartCount} exigem reinício · backup preservado</span>
        <Button variant="primary" disabled={!selectedItems.length} leadingIcon={<FileCheck2 size={15} />} onClick={() => setReviewOpen(true)}>Revisar aplicação</Button>
      </footer>

      <Modal title="Revisar alterações" open={reviewOpen} onClose={() => setReviewOpen(false)}>
        <div className={styles.review}>
          <div className={styles.reviewIntro}>
            <ShieldCheck size={21} aria-hidden="true" />
            <div>
              <strong>{selectedItems.length} {selectedItems.length === 1 ? "alteração selecionada" : "alterações selecionadas"}</strong>
              <span>{restartCount ? `${restartCount} ${restartCount === 1 ? "pode exigir reinício" : "podem exigir reinício"}.` : "Nenhuma exige reinício neste momento."}</span>
            </div>
          </div>
          <ol className={styles.reviewList}>
            {selectedItems.map(item => <li key={item.id}><strong>{item.title}</strong><span>{item.backup || "Backup e reversão serão validados antes da alteração."}</span></li>)}
          </ol>
          <p className={styles.safetyNote}>O Smart Nap não executa uma alteração global do Windows enquanto o serviço não confirmar snapshot, journal e rollback para cada item.</p>
          <div className={styles.reviewActions}>
            <Button variant="secondary" onClick={() => setReviewOpen(false)}>Voltar</Button>
            <Button variant="primary" leadingIcon={<ShieldCheck size={15} />} onClick={() => send({ action: "safety" })}>Abrir relatório de segurança</Button>
          </div>
        </div>
      </Modal>
    </Surface>
  );
}
