import type { SmartNapCommand, SmartNapState } from "./types";

import { normalizeSmartNapPayload } from "./normalizeText";

type StateListener = (state: SmartNapState) => void;

declare global {
  interface Window {
    chrome?: {
      webview?: {
        postMessage: (message: SmartNapCommand) => void;
        addEventListener?: (type: "message", listener: (event: MessageEvent<SmartNapState>) => void) => void;
        removeEventListener?: (type: "message", listener: (event: MessageEvent<SmartNapState>) => void) => void;
      };
    };
    smartNapUpdate?: (state: SmartNapState) => void;
  }
}

const listeners = new Set<StateListener>();
let latestState: SmartNapState = {};
let installed = false;

function publishState(state: SmartNapState): void {
  latestState = state && typeof state === "object" ? normalizeSmartNapPayload(state) : {};
  listeners.forEach(listener => listener(latestState));
}

function handleWebViewMessage(event: MessageEvent<SmartNapState>): void {
  publishState(event.data);
}

export function installSmartNapBridge(): void {
  if (installed) return;
  installed = true;

  const previousUpdater = window.smartNapUpdate;
  window.smartNapUpdate = (state: SmartNapState) => {
    previousUpdater?.(state);
    publishState(state);
  };

  window.chrome?.webview?.addEventListener?.("message", handleWebViewMessage);
}

export function subscribeSmartNapState(listener: StateListener): () => void {
  installSmartNapBridge();
  listeners.add(listener);
  listener(latestState);
  return () => listeners.delete(listener);
}

export function getSmartNapSnapshot(): SmartNapState {
  return latestState;
}

export function sendSmartNapCommand(command: SmartNapCommand): void {
  if (window.chrome?.webview?.postMessage) {
    window.chrome.webview.postMessage(command);
    return;
  }

  if (import.meta.env.DEV) {
    console.info("Smart Nap command preview", command);
  }
}

export function notifySmartNapReady(): void {
  sendSmartNapCommand({ action: "ready" });
}
