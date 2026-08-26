import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";

const root = process.cwd();
const legacyPath = path.join(root, "src", "launcher", "dashboard.html");
const outputPath = path.join(root, "src", "frontend", "src", "i18n", "translations.generated.json");
const source = fs.readFileSync(legacyPath, "utf8");
const start = source.indexOf("const LANGS = ");
const end = source.indexOf("const LANGUAGE_ORDER", start);

if (start < 0 || end < 0) throw new Error("Legacy translation catalogue was not found.");

const context = {};
const catalogueSource = source
  .slice(start, end)
  .replace("const LANGS = ", "globalThis.LANGS = ");

vm.runInNewContext(catalogueSource, context, { timeout: 1000 });

const catalogue = context.LANGS;
if (!catalogue || typeof catalogue !== "object") throw new Error("Translation catalogue could not be evaluated.");

const sorted = Object.fromEntries(
  Object.entries(catalogue).map(([language, entries]) => [
    language,
    Object.fromEntries(Object.entries(entries).sort(([left], [right]) => left.localeCompare(right)))
  ])
);

fs.mkdirSync(path.dirname(outputPath), { recursive: true });
fs.writeFileSync(outputPath, `${JSON.stringify(sorted, null, 2)}\n`, "utf8");
console.log(`frontend translations exported (${Object.keys(sorted).length} languages)`);
