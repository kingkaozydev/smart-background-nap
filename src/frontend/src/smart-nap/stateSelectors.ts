import type { SmartNapState } from "./types";

export function isStartupEnabled(state: SmartNapState): boolean {
  return Boolean(state.StartupInstalled ?? state.Startup);
}
