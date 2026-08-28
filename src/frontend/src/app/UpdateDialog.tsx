import { CheckCircle2, Download, RefreshCw } from "lucide-react";
import { ActivityIndicator, Button, Modal, StatusBadge, Switch } from "../design-system/components";
import type { SmartNapCommand, SmartNapState } from "../smart-nap";
import styles from "./UpdateDialog.module.css";

type UpdateDialogProps = {
  state: SmartNapState;
  open: boolean;
  onClose: () => void;
  send: (command: SmartNapCommand) => void;
};

function stringValue(value: unknown): string {
  return typeof value === "string" ? value.trim() : "";
}

function stringList(value: unknown): string[] {
  return Array.isArray(value) ? value.filter((item): item is string => typeof item === "string" && Boolean(item.trim())) : [];
}

export function UpdateDialog({ state, open, onClose, send }: UpdateDialogProps) {
  const checking = Boolean(state.UpdateChecking);
  const available = Boolean(state.UpdateAvailable);
  const postUpdate = Boolean(state.PostUpdateNotice);
  const automatic = state.UpdateAutoChecks !== false;
  const latest = stringValue(state.UpdateLatestVersion) || stringValue(state.UpdateLatestTag);
  const current = stringValue(state.AppVersion);
  const error = stringValue(state.UpdateError);
  const releaseName = stringValue(state.UpdateReleaseName);
  const postBody = stringValue(state.PostUpdateBody);
  const postItems = stringList(state.PostUpdateItems);

  function close() {
    if (postUpdate) send({ action: "ackPostUpdate" });
    onClose();
  }

  return (
    <Modal title={postUpdate ? "Smart Nap atualizado" : "Atualizações"} open={open} onClose={close}>
      <div className={styles.content}>
        {postUpdate ? (
          <>
            <div className={styles.result} data-tone="success">
              <CheckCircle2 size={22} aria-hidden="true" />
              <div><strong>Atualização concluída</strong><span>{postBody || `A versão ${current || "mais recente"} foi instalada com sucesso.`}</span></div>
            </div>
            {postItems.length ? <ul className={styles.changeList}>{postItems.map(item => <li key={item}>{item}</li>)}</ul> : null}
            <div className={styles.actions}><Button variant="primary" onClick={close}>Continuar</Button></div>
          </>
        ) : (
          <>
            <div className={styles.settingRow}>
              <div><strong>Verificação automática</strong><span>O Smart Nap avisa quando uma nova versão está disponível.</span></div>
              <Switch checked={automatic} label="Verificação automática" onClick={() => send({ action: "setUpdateAuto", enabled: !automatic })} />
            </div>

            {checking ? (
              <ActivityIndicator compact title="Procurando atualizações" description="Consultando com segurança o canal oficial do Smart Nap." />
            ) : (
              <div className={styles.status}>
                {available ? (
                <><Download size={21} aria-hidden="true" /><div><strong>{releaseName || `Versão ${latest} disponível`}</strong><span>Versão instalada: {current || "não informada"}</span></div><StatusBadge tone="info">Nova versão</StatusBadge></>
                ) : error ? (
                <><RefreshCw size={21} aria-hidden="true" /><div><strong>Não foi possível verificar agora</strong><span>{error}</span></div></>
                ) : (
                <><CheckCircle2 size={21} aria-hidden="true" /><div><strong>Você está na versão mais recente</strong><span>Versão instalada: {current || "atual"}</span></div></>
                )}
              </div>
            )}

            <div className={styles.actions}>
              {available ? <Button variant="tertiary" onClick={() => { send({ action: "dismissUpdate" }); onClose(); }}>Lembrar depois</Button> : null}
              <Button variant="secondary" onClick={onClose}>Cancelar</Button>
              {available ? (
                <Button variant="primary" leadingIcon={<Download size={15} />} onClick={() => send({ action: "openUpdate" })}>Baixar e instalar</Button>
              ) : (
                <Button variant="primary" leadingIcon={<RefreshCw size={15} />} loading={checking} onClick={() => send({ action: "checkUpdate" })}>Verificar agora</Button>
              )}
            </div>
          </>
        )}
      </div>
    </Modal>
  );
}
