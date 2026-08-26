import { Maximize2, Minus, X } from "lucide-react";
import type { SmartNapCommand } from "../smart-nap";
import styles from "./WindowControls.module.css";

type WindowControlsProps = {
  send: (command: SmartNapCommand) => void;
};

export function WindowControls({ send }: WindowControlsProps) {
  return (
    <div className={styles.controls} data-no-window-drag aria-label="Controles da janela">
      <button className={styles.close} type="button" aria-label="Fechar" title="Fechar" onClick={() => send({ action: "close" })}>
        <X aria-hidden="true" />
      </button>
      <button className={styles.minimize} type="button" aria-label="Minimizar" title="Minimizar" onClick={() => send({ action: "minimize" })}>
        <Minus aria-hidden="true" />
      </button>
      <button className={styles.maximize} type="button" aria-label="Maximizar ou restaurar" title="Maximizar ou restaurar" onClick={() => send({ action: "maximize" })}>
        <Maximize2 aria-hidden="true" />
      </button>
    </div>
  );
}
