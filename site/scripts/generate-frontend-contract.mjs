import fs from "node:fs";
import path from "node:path";
import process from "node:process";

const root = process.cwd();
const sourcePath = path.join(root, "src", "SmartBackgroundNap.cs");
const outputPath = path.join(root, "src", "frontend", "src", "smart-nap", "backendContract.generated.ts");
const checkOnly = process.argv.includes("--check");
const source = fs.readFileSync(sourcePath, "utf8");

const stateMarker = "private sealed class WebDashboardState";
const stateStart = source.indexOf(stateMarker);
if (stateStart < 0) throw new Error("WebDashboardState was not found in SmartBackgroundNap.cs");

const stateEnd = source.indexOf("private sealed class", stateStart + stateMarker.length);
if (stateEnd < 0) throw new Error("WebDashboardState closing boundary was not found");

const stateBlock = source.slice(stateStart, stateEnd);
const stateFields = [...stateBlock.matchAll(/public\s+[\w<>\[\],.?]+\s+([A-Za-z_][A-Za-z0-9_]*)\s*\{\s*get;\s*set;\s*\}/g)]
  .map(match => match[1])
  .filter((value, index, values) => values.indexOf(value) === index)
  .sort((left, right) => left.localeCompare(right));

const backendActions = [...source.matchAll(/String\.Equals\(action,\s*"([^"]+)"/g)]
  .map(match => match[1])
  .filter((value, index, values) => values.indexOf(value) === index)
  .sort((left, right) => left.localeCompare(right));

if (stateFields.length < 250) throw new Error(`Unexpectedly small backend state contract: ${stateFields.length}`);
if (backendActions.length < 40) throw new Error(`Unexpectedly small backend command contract: ${backendActions.length}`);

const quoted = values => values.map(value => `  ${JSON.stringify(value)},`).join("\n");
const generated = `// Generated from src/SmartBackgroundNap.cs. Do not edit manually.\n` +
  `export const BACKEND_STATE_FIELDS = [\n${quoted(stateFields)}\n] as const;\n\n` +
  `export type BackendStateField = (typeof BACKEND_STATE_FIELDS)[number];\n` +
  `export type BackendStateEnvelope = Partial<Record<BackendStateField, unknown>>;\n\n` +
  `export const BACKEND_ACTIONS = [\n${quoted(backendActions)}\n] as const;\n\n` +
  `export type BackendAction = (typeof BACKEND_ACTIONS)[number];\n`;

if (checkOnly) {
  if (!fs.existsSync(outputPath) || fs.readFileSync(outputPath, "utf8") !== generated) {
    throw new Error("Frontend backend contract is stale. Run npm run frontend:contract:generate.");
  }
  console.log(`frontend backend contract current (${stateFields.length} fields, ${backendActions.length} actions)`);
} else {
  fs.mkdirSync(path.dirname(outputPath), { recursive: true });
  fs.writeFileSync(outputPath, generated, "utf8");
  console.log(`frontend backend contract generated (${stateFields.length} fields, ${backendActions.length} actions)`);
}
