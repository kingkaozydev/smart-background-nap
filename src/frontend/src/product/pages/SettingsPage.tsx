import { Bell, Clock3, Layers3, Moon, Power, RefreshCw, Sun } from "lucide-react";
import { useEffect, useState } from "react";
import { Button, Metric, SegmentedControl, StatusBadge, Surface, Switch } from "../../design-system/components";
import { useTheme, type ThemeMode } from "../../design-system/theme";
import { isStartupEnabled, type SmartNapCommand, type SmartNapState, type WindowMaterialMode } from "../../smart-nap";
import styles from "./Pages.module.css";

type SettingsPageProps = {
  state: SmartNapState;
  send: (command: SmartNapCommand) => void;
};

const themeOptions: Array<{ value: ThemeMode; label: string }> = [
  { value: "system", label: "Sistema" },
  { value: "light", label: "Claro" },
  { value: "dark", label: "Escuro" }
];

const materialOptions: Array<{ value: WindowMaterialMode; label: string }> = [
  { value: "system", label: "Sistema" },
  { value: "mica", label: "Mica" },
  { value: "acrylic", label: "Acrílico" },
  { value: "solid", label: "Sólido" }
];

function enabledLabel(value: boolean | undefined): string {
  if (value === true) return "Ativo";
  if (value === false) return "Desativado";
  return "Aguardando";
}

export function SettingsPage({ state, send }: SettingsPageProps) {
  const { mode, effectiveTheme, setMode } = useTheme();
  const startup = isStartupEnabled(state);
  const automaticUpdates = state.UpdateAutoChecks !== false;
  const motorPaused = Boolean(state.MotorPaused);
  const materialMode = state.WindowMaterialMode ?? "system";
  const effectiveMaterial = state.EffectiveWindowMaterial ?? "solid";
  const idleGuardEnabled = state.EnergyIdleGuardEnabled !== false;
  const backendIdleMinutes = typeof state.EnergyIdleGuardMinutes === "number" ? state.EnergyIdleGuardMinutes : 20;
  const [idleMinutes, setIdleMinutes] = useState(backendIdleMinutes);

  useEffect(() => setIdleMinutes(backendIdleMinutes), [backendIdleMinutes]);

  function setTheme(nextMode: ThemeMode) {
    setMode(nextMode);
    send({ action: "setThemeMode", themeMode: nextMode });
  }

  function setMaterial(nextMode: WindowMaterialMode) {
    send({ action: "setWindowMaterial", materialMode: nextMode });
  }

  return (
    <section className={styles.page} aria-labelledby="settings-page-title">
      <Surface className={styles.hero}>
        <div className={styles.heading}>
          <span>Configurações</span>
          <h2 id="settings-page-title">Preferências do Smart Nap</h2>
          <p>Aparência, inicialização e comportamento do launcher em um só lugar.</p>
        </div>
        <div className={styles.summaryGrid}>
          <Metric label="Tema" value={mode === "system" ? "Sistema" : mode === "light" ? "Claro" : "Escuro"} hint={`Aparência atual: ${effectiveTheme === "light" ? "clara" : "escura"}`} />
          <Metric label="Material" value={effectiveMaterial === "mica" ? "Mica" : effectiveMaterial === "acrylic" ? "Acrílico" : "Sólido"} />
          <Metric label="Inicialização" value={enabledLabel(startup)} />
          <Metric label="Motor" value={motorPaused ? "Pausado" : "Ativo"} />
        </div>
        <StatusBadge tone="success" dot>Preferências sincronizadas</StatusBadge>
      </Surface>

      <div className={styles.twoColumn}>
        <Surface className={styles.sectionCard}>
          <div className={styles.cardTitle}>
            <Sun size={20} aria-hidden="true" />
            <div>
              <h3>Aparência</h3>
              <p>O modo Sistema acompanha automaticamente o tema configurado no Windows.</p>
            </div>
          </div>
          <SegmentedControl label="Tema da interface" value={mode} options={themeOptions} onChange={setTheme} />
          <div className={styles.cardTitleCompact}>
            <Layers3 size={17} aria-hidden="true" />
            <strong>Material da janela</strong>
          </div>
          <SegmentedControl label="Material da janela" value={materialMode} options={materialOptions} onChange={setMaterial} />
        </Surface>

        <Surface className={styles.sectionCard}>
          <div className={styles.cardTitle}>
            <Power size={20} aria-hidden="true" />
            <div>
              <h3>Motor</h3>
              <p>Pause temporariamente ou restaure as alterações controladas pelo Smart Nap.</p>
            </div>
          </div>
          <div className={styles.actionList}>
            <Button variant="secondary" onClick={() => send({ action: "toggleMotor" })}>{motorPaused ? "Retomar motor" : "Pausar motor"}</Button>
            <Button variant="tertiary" onClick={() => send({ action: "restore" })}>Restaurar estado</Button>
          </div>
        </Surface>

        <Surface className={styles.sectionCard}>
          <div className={styles.cardTitle}>
            <Bell size={20} aria-hidden="true" />
            <div>
              <h3>Inicialização</h3>
              <p>Deixa o motor preparado automaticamente quando você entra no Windows.</p>
            </div>
          </div>
          <div className={styles.settingRow}>
            <div>
              <strong>Iniciar com o Windows</strong>
              <span>{startup ? "Ativo neste computador" : "O Smart Nap iniciará apenas quando você abrir"}</span>
            </div>
            <Switch checked={startup} label="Iniciar com o Windows" onClick={() => send({ action: "toggleStartup" })} />
          </div>
        </Surface>

        <Surface className={styles.sectionCard}>
          <div className={styles.cardTitle}>
            <RefreshCw size={20} aria-hidden="true" />
            <div>
              <h3>Atualizações</h3>
              <p>Procura novas versões em segundo plano e avisa antes de instalar.</p>
            </div>
          </div>
          <div className={styles.settingRow}>
            <div>
              <strong>Verificação automática</strong>
              <span>{automaticUpdates ? "O aviso aparece quando existe uma nova versão" : "Somente verificações manuais"}</span>
            </div>
            <Switch checked={automaticUpdates} label="Verificação automática de atualizações" onClick={() => send({ action: "setUpdateAuto", enabled: !automaticUpdates })} />
          </div>
          <Button variant="secondary" leadingIcon={<RefreshCw size={15} />} onClick={() => send({ action: "checkUpdate" })}>Procurar atualizações</Button>
        </Surface>

        <Surface className={styles.sectionCard}>
          <div className={styles.cardTitle}>
            <Clock3 size={20} aria-hidden="true" />
            <div>
              <h3>Proteção em inatividade</h3>
              <p>Aplica o modo de economia da sessão somente depois do período configurado sem atividade.</p>
            </div>
          </div>
          <div className={styles.settingRow}>
            <div>
              <strong>Detectar inatividade</strong>
              <span>{idleGuardEnabled ? `Após ${idleMinutes} minutos` : "Desativada"}</span>
            </div>
            <Switch checked={idleGuardEnabled} label="Proteção em inatividade" onClick={() => send({ action: "setEnergyIdleGuard", enabled: !idleGuardEnabled, minutes: idleMinutes })} />
          </div>
          <label className={styles.numberField}>
            <span>Tempo antes de ativar</span>
            <span className={styles.numberControl}>
              <input
                type="number"
                min={5}
                max={240}
                step={5}
                value={idleMinutes}
                disabled={!idleGuardEnabled}
                onChange={event => setIdleMinutes(Math.max(5, Math.min(240, Number(event.currentTarget.value) || 5)))}
                onBlur={() => send({ action: "setEnergyIdleGuard", enabled: idleGuardEnabled, minutes: idleMinutes })}
              />
              <em>min</em>
            </span>
          </label>
        </Surface>
      </div>

      <Surface className={styles.notice} tone="secondary">
        <Moon size={20} color="var(--info)" aria-hidden="true" />
        <div>
          <strong>Suas escolhas permanecem salvas</strong>
          <span>A aparência e as preferências continuam iguais depois de fechar, atualizar ou reiniciar o computador.</span>
        </div>
      </Surface>
    </section>
  );
}
