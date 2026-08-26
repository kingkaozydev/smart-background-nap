import type { CSSProperties } from "react";
import { useState } from "react";
import { ActivityIndicator, StatusBadge } from "../design-system/components";
import { I18nProvider, useI18n } from "../i18n";
import { MotorActivity } from "../product/activity";
import { EngineStatus } from "../product/engine";
import { IntelligenceControls } from "../product/features";
import { GameLibrary } from "../product/games";
import { LiveManager } from "../product/manager";
import { MotorModes } from "../product/modes";
import { OptimizationCenter } from "../product/optimization";
import { ActivityPage, SettingsPage, SystemPage } from "../product/pages";
import { SessionSummary } from "../product/session";
import { useSmartNapState } from "../smart-nap";
import { AppShell } from "./AppShell";
import type { NavigationItemId } from "./navigation";
import styles from "./App.module.css";

export function App() {
  const { state, hydrated, send } = useSmartNapState();

  return (
    <I18nProvider language={state.Language}>
      <AppContent state={state} hydrated={hydrated} send={send} />
    </I18nProvider>
  );
}

type AppContentProps = ReturnType<typeof useSmartNapState>;

function AppContent({ state, hydrated, send }: AppContentProps) {
  const { t } = useI18n();
  const [activeItem, setActiveItem] = useState<NavigationItemId>("dashboard");
  const currentGame = typeof state.CurrentGame === "string" && state.CurrentGame.trim() ? state.CurrentGame : "Sessão pronta";
  const sessionAccentStyle = buildSessionAccentStyle(currentGame);

  const dashboardContent = (
    <>
      <section className={styles.intro} style={sessionAccentStyle} aria-labelledby="dashboard-title">
        <StatusBadge tone="info">Smart Nap</StatusBadge>
        <h2 id="dashboard-title">{t("headline", "Apps em segundo plano sob controle")}</h2>
        <p>{t("subline", "Seu PC fica preparado para jogar enquanto o motor coordena CPU, memória, I/O, rede e segundo plano.")}</p>
      </section>

      <SessionSummary state={state} />

      <div className={styles.operationsGrid} data-ui="dashboard-operations">
        <EngineStatus state={state} send={send} />
        <MotorActivity state={state} density="compact" onOpenAnalysis={() => setActiveItem("activity")} />
      </div>

      <MotorModes state={state} send={send} />
      <IntelligenceControls state={state} send={send} />
      <LiveManager state={state} send={send} />
      <OptimizationCenter state={state} send={send} />
    </>
  );

  const gamesContent = (
    <>
      <GameLibrary state={state} send={send} />
    </>
  );

  const activityContent = (
    <>
      <ActivityPage state={state} />
    </>
  );

  const systemContent = (
    <>
      <SystemPage state={state} send={send} />
    </>
  );

  const settingsContent = (
    <>
      <SettingsPage state={state} send={send} />
    </>
  );

  let content = dashboardContent;
  if (!hydrated) {
    content = (
      <section className={styles.startup} data-ui="startup-loading" aria-label="Inicializando Smart Nap">
        <ActivityIndicator title="Preparando o Smart Nap" description="Conectando a interface ao motor e carregando o estado desta sessão." />
        <div className={styles.startupSkeleton} aria-hidden="true">
          <span /><span /><span /><span />
        </div>
      </section>
    );
  }
  if (hydrated && activeItem === "games") content = gamesContent;
  if (hydrated && activeItem === "activity") content = activityContent;
  if (hydrated && activeItem === "system") content = systemContent;
  if (hydrated && activeItem === "settings") content = settingsContent;

  return (
    <AppShell activeItem={activeItem} onNavigate={setActiveItem} state={state} hydrated={hydrated} send={send}>
      <div key={activeItem} className={styles.page} data-route={activeItem}>
        {content}
      </div>
    </AppShell>
  );
}
function buildSessionAccentStyle(label: string): CSSProperties {
  const palette: Array<[number, number, number]> = [
    [0, 122, 255],
    [255, 149, 0],
    [88, 86, 214],
    [52, 199, 89],
    [175, 82, 222]
  ];
  const source = label.trim().toLowerCase() || "smart-nap";
  let hash = 0;

  for (let index = 0; index < source.length; index += 1) {
    hash = (hash * 31 + source.charCodeAt(index)) >>> 0;
  }

  const [red, green, blue] = palette[hash % palette.length];
  return { "--session-accent-rgb": `${red} ${green} ${blue}` } as CSSProperties;
}
