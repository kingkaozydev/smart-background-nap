import { CheckCircle2, LoaderCircle, RefreshCw } from "lucide-react";
import type { ThemeMode } from "../design-system/theme";
import { useI18n } from "../i18n";
import { isStartupEnabled, type SmartNapCommand, type SmartNapState, type WindowMaterialMode } from "../smart-nap";
import { ThemeMenu } from "./ThemeMenu";
import { LanguageMenu } from "./LanguageMenu";
import { useWindowDrag } from "./useWindowDrag";
import { WindowControls } from "./WindowControls";
import styles from "./Topbar.module.css";

type TopbarProps = {
  state: SmartNapState;
  ready: boolean;
  send: (command: SmartNapCommand) => void;
  onOpenUpdates: () => void;
};

export function Topbar({ state, ready, send, onOpenUpdates }: TopbarProps) {
  const { t } = useI18n();
  const startupOn = isStartupEnabled(state);
  const motorPaused = Boolean(state.MotorPaused);
  const logo = typeof state.Logo === "string" ? state.Logo : "";
  const dragHandlers = useWindowDrag(send);

  const setThemeMode = (themeMode: ThemeMode) => {
    send({ action: "setThemeMode", themeMode });
  };

  const setWindowMaterial = (materialMode: WindowMaterialMode) => {
    send({ action: "setWindowMaterial", materialMode });
  };

  return (
    <header className={styles.topbar} data-ui="topbar" {...dragHandlers}>
      <div className={styles.brand} data-ui="topbar-brand">
        {logo ? <img className={styles.logo} src={logo} alt="" draggable={false} /> : <span className={styles.logoFallback}>S</span>}
        <div>
          <h1>Smart Nap</h1>
          <p>{t("appSubtitle", "Desempenho coordenado para jogos e multitarefa.")}</p>
        </div>
      </div>

      <div className={styles.actions} data-ui="topbar-actions" data-no-window-drag>
        {ready ? (
          <>
            <LanguageMenu language={state.Language} send={send} />

            <button className={styles.stateButton} type="button" data-no-window-drag onClick={() => send({ action: "toggleStartup" })}>
              <CheckCircle2 className={styles.stateIcon} size={15} aria-hidden="true" />
              <span>{startupOn ? t("startupOn", "Inicialização automática") : t("startupOff", "Iniciar com Windows")}</span>
            </button>

            <button className={styles.updateButton} type="button" onClick={onOpenUpdates}>
              <RefreshCw size={15} aria-hidden="true" />
              <span>{t("updateCheckLong", "Procurar atualizações")}</span>
            </button>

            <ThemeMenu
              backendMode={state.ThemeMode}
              materialMode={state.WindowMaterialMode}
              materialSupported={state.WindowMaterialSupported}
              onThemeModeChange={setThemeMode}
              onWindowMaterialChange={setWindowMaterial}
            />

            <button className={motorPaused ? styles.motorPaused : styles.motorActive} type="button" onClick={() => send({ action: "toggleMotor" })}>
              <CheckCircle2 size={15} aria-hidden="true" />
              <span>{motorPaused ? t("motorPaused", "Motor pausado") : t("motorActive", "Motor ativo")}</span>
            </button>
          </>
        ) : (
          <span className={styles.connecting} role="status"><LoaderCircle size={15} aria-hidden="true" /><span>Conectando</span></span>
        )}

        <WindowControls send={send} />
      </div>
    </header>
  );
}
