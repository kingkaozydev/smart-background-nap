import { useEffect, useRef, useState } from "react";
import type { ReactNode } from "react";
import type { SmartNapCommand, SmartNapState } from "../smart-nap";
import type { NavigationItemId } from "./navigation";
import { Sidebar } from "./Sidebar";
import { Topbar } from "./Topbar";
import { UpdateDialog } from "./UpdateDialog";
import { FirstRunLanguage } from "./LanguageMenu";
import styles from "./AppShell.module.css";

type AppShellProps = {
  activeItem: NavigationItemId;
  onNavigate: (item: NavigationItemId) => void;
  state: SmartNapState;
  hydrated: boolean;
  send: (command: SmartNapCommand) => void;
  children: ReactNode;
};

export function AppShell({ activeItem, onNavigate, state, hydrated, send, children }: AppShellProps) {
  const [updateDialogOpen, setUpdateDialogOpen] = useState(false);
  const updateAttention = Boolean(state.UpdateAvailable) || Boolean(state.PostUpdateNotice);
  const previousUpdateAttention = useRef(false);

  useEffect(() => {
    if (updateAttention && !previousUpdateAttention.current) setUpdateDialogOpen(true);
    previousUpdateAttention.current = updateAttention;
  }, [updateAttention]);

  useEffect(() => {
    const requested = state.WindowMaterialMode ?? "system";
    const effective = state.WindowMaterialSupported === false ? "solid" : state.EffectiveWindowMaterial ?? "solid";
    document.documentElement.dataset.windowMaterialMode = requested;
    document.documentElement.dataset.windowMaterial = effective;
  }, [state.EffectiveWindowMaterial, state.WindowMaterialMode, state.WindowMaterialSupported]);

  return (
    <div className={styles.shell}>
      <Sidebar activeItem={activeItem} onNavigate={onNavigate} version={String(state.AppVersion ?? "")} />
      <Topbar state={state} ready={hydrated} send={send} onOpenUpdates={() => { setUpdateDialogOpen(true); send({ action: "checkUpdate" }); }} />
      <main className={styles.main} id="smart-nap-content" tabIndex={-1}>{children}</main>
      <FirstRunLanguage language={state.Language} send={send} open={Boolean(state.FirstRun)} />
      <UpdateDialog state={state} send={send} open={updateDialogOpen} onClose={() => setUpdateDialogOpen(false)} />
    </div>
  );
}
