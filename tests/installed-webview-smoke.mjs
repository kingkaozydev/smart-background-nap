import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";

const options = Object.fromEntries(process.argv.slice(2).map(argument => {
  const [key, ...value] = argument.replace(/^--/, "").split("=");
  return [key, value.join("=")];
}));
const port = Number(options.port || 9333);
const output = options.output || path.join(process.cwd(), "build", "installed-webview-smoke.png");
const endpoint = `http://127.0.0.1:${port}`;

const sleep = milliseconds => new Promise(resolve => setTimeout(resolve, milliseconds));

async function getTargets() {
  let failure;
  for (let attempt = 0; attempt < 60; attempt += 1) {
    try {
      const response = await fetch(`${endpoint}/json/list`);
      if (response.ok) return response.json();
      failure = new Error(`DevTools endpoint returned HTTP ${response.status}`);
    } catch (error) {
      failure = error;
    }
    await sleep(150);
  }
  throw failure || new Error("WebView2 DevTools endpoint did not become available.");
}

class DevToolsClient {
  constructor(socket) {
    this.socket = socket;
    this.nextId = 1;
    this.pending = new Map();
    socket.addEventListener("message", event => {
      const message = JSON.parse(event.data);
      if (!message.id || !this.pending.has(message.id)) return;
      const pending = this.pending.get(message.id);
      this.pending.delete(message.id);
      if (message.error) pending.reject(new Error(message.error.message || JSON.stringify(message.error)));
      else pending.resolve(message.result || {});
    });
  }

  send(method, params = {}) {
    const id = this.nextId++;
    this.socket.send(JSON.stringify({ id, method, params }));
    return new Promise((resolve, reject) => {
      this.pending.set(id, { resolve, reject });
      setTimeout(() => {
        if (!this.pending.has(id)) return;
        this.pending.delete(id);
        reject(new Error(`DevTools timeout: ${method}`));
      }, 12000);
    });
  }
}

const targets = await getTargets();
const target = targets.find(candidate => /app\.smartnap\.local/i.test(candidate.url || ""));
if (!target?.webSocketDebuggerUrl) {
  throw new Error(`Installed Smart Nap target was not found. Targets: ${targets.map(item => item.url).join(", ")}`);
}

const socket = new WebSocket(target.webSocketDebuggerUrl);
await new Promise((resolve, reject) => {
  socket.addEventListener("open", resolve, { once: true });
  socket.addEventListener("error", reject, { once: true });
});
const client = new DevToolsClient(socket);
await client.send("Runtime.enable");
await client.send("Page.enable");

let snapshot;
for (let attempt = 0; attempt < 40; attempt += 1) {
  const evaluation = await client.send("Runtime.evaluate", {
    expression: `(() => ({
      readyState: document.readyState,
      title: document.title,
      text: (document.body?.innerText || "").replace(/\\s+/g, " ").trim(),
      rootChildren: document.getElementById("root")?.childElementCount || 0,
      theme: document.documentElement.dataset.theme || "",
      language: document.documentElement.lang || "",
      scripts: document.scripts.length,
      stylesheets: document.styleSheets.length
    }))()`,
    returnByValue: true
  });
  snapshot = evaluation.result?.value;
  if (snapshot?.readyState === "complete" && snapshot.rootChildren > 0 && snapshot.text.length > 120) break;
  await sleep(150);
}

if (!snapshot || snapshot.rootChildren < 1) throw new Error("Installed WebView2 root is empty.");
if (snapshot.text.length <= 120) throw new Error(`Installed WebView2 rendered too little text (${snapshot.text.length} characters).`);
if (!/Smart Nap/i.test(snapshot.text)) throw new Error("Installed WebView2 did not render the Smart Nap shell.");
if (/Falha ao carregar interface moderna|Modern frontend assets are missing/i.test(snapshot.text)) {
  throw new Error("Installed WebView2 rendered its missing-frontend error page.");
}
if (/[ÃÂâð]\S|\uFFFD|Ð[\u0080-\u00BF]|Ñ[\u0080-\u00BF]/u.test(snapshot.text)) {
  throw new Error("Installed WebView2 contains visible mojibake.");
}

const capture = await client.send("Page.captureScreenshot", { format: "png", fromSurface: true });
mkdirSync(path.dirname(output), { recursive: true });
writeFileSync(output, Buffer.from(capture.data, "base64"));
socket.close();

console.log(JSON.stringify({
  ok: true,
  url: target.url,
  title: snapshot.title,
  rootChildren: snapshot.rootChildren,
  textLength: snapshot.text.length,
  theme: snapshot.theme,
  language: snapshot.language,
  scripts: snapshot.scripts,
  stylesheets: snapshot.stylesheets,
  screenshot: output,
  textPreview: snapshot.text.slice(0, 220)
}, null, 2));
