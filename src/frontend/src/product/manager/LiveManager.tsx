import { Search, SlidersHorizontal, Sparkles } from "lucide-react";
import { useMemo, useState } from "react";
import { Button, SegmentedControl, StatusBadge, Surface } from "../../design-system/components";
import type { AppPolicy, SmartNapCommand, SmartNapState } from "../../smart-nap";
import { buildLiveManagerViewModel, type LiveManagerItemView } from "./managerViewModel";
import { DecisionReason } from "./DecisionReason";
import styles from "./LiveManager.module.css";

type LiveManagerProps = {
  state: SmartNapState;
  send: (command: SmartNapCommand) => void;
};

const policyOptions: Array<{ value: AppPolicy; label: string }> = [
  { value: "Auto", label: "Auto" },
  { value: "Protect", label: "Proteger" },
  { value: "Light", label: "Leve" },
  { value: "Balanced", label: "Médio" },
  { value: "Deep", label: "Forte" }
];

function policyValue(label: string): AppPolicy {
  const value = label.toLowerCase();
  if (value.includes("proteg")) return "Protect";
  if (value.includes("leve")) return "Light";
  if (value.includes("equilibr") || value.includes("médio") || value.includes("medio")) return "Balanced";
  if (value.includes("fort")) return "Deep";
  return "Auto";
}

function initials(name: string): string {
  const words = name.split(/\s+/).filter(Boolean);
  return `${words[0]?.[0] ?? "A"}${words[1]?.[0] ?? ""}`.toUpperCase();
}

function AppRow({ item, busy, send }: { item: LiveManagerItemView; busy: boolean; send: (command: SmartNapCommand) => void }) {
  const selectedPolicy = policyValue(item.policy);

  function setPolicy(policy: AppPolicy) {
    send({
      action: "setAppPolicy",
      policy,
      key: item.key,
      processName: item.processName,
      path: item.path
    });
  }

  return (
    <li className={styles.item}>
      <div className={styles.identity}>
        <span className={styles.avatar} aria-hidden="true">{initials(item.name)}</span>
        <div className={styles.appInfo}>
          <strong>{item.name}</strong>
          <span>{item.instances > 1 ? `${item.instances} instâncias` : item.subtitle}</span>
          <em>{item.role}</em>
        </div>
      </div>

      <dl className={styles.metrics}>
        <div><dt>Impacto</dt><dd>{item.score}</dd></div>
        <div><dt>CPU</dt><dd>{item.cpu}</dd></div>
        <div><dt>Picos</dt><dd>{item.bursts}</dd></div>
      </dl>

      <div className={styles.decision}>
        <span>Decisão atual</span>
        <strong>{item.intensity}</strong>
        <small>{item.reasonSummary}</small>
      </div>

      <div className={styles.control}>
        <span>Controle</span>
        <SegmentedControl
          label={`Controle de ${item.name}`}
          value={selectedPolicy}
          options={policyOptions}
          onChange={setPolicy}
          disabled={busy}
        />
      </div>

      <div className={styles.rowFooter}>
        <span><b>Contexto</b> {item.role}</span>
        <span><b>Ajustes ativos</b> {item.protections.join(" · ")}</span>
        <DecisionReason title={item.reasonTitle} summary={item.reasonSummary} facts={item.facts} protections={item.protections} />
      </div>
    </li>
  );
}

export function LiveManager({ state, send }: LiveManagerProps) {
  const view = useMemo(() => buildLiveManagerViewModel(state), [state]);
  const [query, setQuery] = useState("");
  const normalizedQuery = query.trim().toLocaleLowerCase("pt-BR");
  const items = useMemo(() => {
    if (!normalizedQuery) return view.items;
    return view.items.filter(item => `${item.name} ${item.processName} ${item.role}`.toLocaleLowerCase("pt-BR").includes(normalizedQuery));
  }, [normalizedQuery, view.items]);

  return (
    <Surface className={styles.manager} aria-labelledby="live-manager-title">
      <header className={styles.header}>
        <div>
          <span>{view.sessionLabel}</span>
          <h3 id="live-manager-title">{view.title}</h3>
          <p>{view.subtitle}</p>
        </div>
        <div className={styles.headerActions}>
          <Button variant="tertiary" leadingIcon={<SlidersHorizontal size={15} />} onClick={() => send({ action: "preview" })}>Prévia</Button>
          <Button variant="primary" leadingIcon={<Sparkles size={15} />} loading={Boolean(state.Busy)} onClick={() => send({ action: "apply" })}>Otimizar</Button>
        </div>
      </header>

      <div className={styles.toolbar}>
        <label className={styles.search}>
          <Search size={16} aria-hidden="true" />
          <input value={query} onChange={event => setQuery(event.currentTarget.value)} placeholder="Buscar aplicativo" />
        </label>
        <StatusBadge tone="neutral">{items.length} visíveis</StatusBadge>
        <Button variant="tertiary" onClick={() => send({ action: "clearPolicies" })}>Limpar regras manuais</Button>
      </div>

      {items.length ? (
        <ol className={styles.list}>
          {items.map(item => <AppRow key={item.id} item={item} busy={Boolean(state.Busy)} send={send} />)}
        </ol>
      ) : (
        <div className={styles.empty}>
          <strong>{normalizedQuery ? "Nenhum aplicativo encontrado" : view.emptyTitle}</strong>
          <span>{normalizedQuery ? "Tente outro nome ou limpe a busca." : view.emptySummary}</span>
        </div>
      )}
    </Surface>
  );
}
