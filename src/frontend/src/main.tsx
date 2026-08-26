import React from "react";
import ReactDOM from "react-dom/client";
import "./design-system/tokens.css";
import "./startup-error.css";
import { App } from "./app/App";
import { bootstrapTheme, ThemeProvider } from "./design-system/theme";
import { installSmartNapBridge } from "./smart-nap";

function renderStartupError(error: unknown): void {
  const root = document.getElementById("root");
  if (!root) return;

  const message = error instanceof Error ? error.message : "Erro desconhecido";
  root.replaceChildren();
  root.className = "smart-nap-startup-error";

  const panel = document.createElement("section");
  panel.className = "smart-nap-startup-error__panel";

  const title = document.createElement("h1");
  title.textContent = "O Smart Nap não conseguiu iniciar a interface";
  title.className = "smart-nap-startup-error__title";

  const body = document.createElement("p");
  body.textContent = message;
  body.className = "smart-nap-startup-error__message";

  panel.append(title, body);
  root.append(panel);
}

try {
  bootstrapTheme();
  installSmartNapBridge();

  const root = document.getElementById("root");
  if (!root) throw new Error("O elemento raiz da interface não foi encontrado.");

  ReactDOM.createRoot(root).render(
    <React.StrictMode>
      <ThemeProvider>
        <App />
      </ThemeProvider>
    </React.StrictMode>
  );
} catch (error) {
  console.error("Smart Nap React startup failed", error);
  renderStartupError(error);
}
