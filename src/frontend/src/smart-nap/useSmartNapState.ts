import { useEffect, useState } from "react";
import { getSmartNapSnapshot, notifySmartNapReady, sendSmartNapCommand, subscribeSmartNapState } from "./bridge";
import type { SmartNapCommand, SmartNapState } from "./types";

export function useSmartNapState() {
  const initialState = getSmartNapSnapshot();
  const [state, setState] = useState<SmartNapState>(initialState);
  const [hydrated, setHydrated] = useState(() => Object.keys(initialState).length > 0);

  useEffect(() => subscribeSmartNapState(nextState => {
    setState(nextState);
    if (Object.keys(nextState).length > 0) setHydrated(true);
  }), []);

  useEffect(() => {
    notifySmartNapReady();
  }, []);

  return {
    state,
    hydrated,
    send: (command: SmartNapCommand) => sendSmartNapCommand(command)
  };
}
