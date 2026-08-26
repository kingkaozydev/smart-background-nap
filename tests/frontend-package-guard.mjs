import fs from "node:fs";
import path from "node:path";

const root = process.cwd();
const artifactRoot = path.join(root, "build", "frontend");
const artifactPath = path.join(artifactRoot, "index.html");
const errors = [];
const strictUtf8 = new TextDecoder("utf-8", { fatal: true });
const textExtensions = new Set([".css", ".html", ".js", ".json"]);
const mojibakePattern = /(?:Ã§|Ã£|Ã¡|Ã¢|Ã©|Ãª|Ã­|Ã³|Ã´|Ãµ|Ãº|â€|â€™|â€œ|â€|â€“|â€”|â€¢|Â\u00a0|\uFFFD)/u;
const encodedTextPattern = /&(?:amp|apos|gt|lt|nbsp|quot|#\d{1,7}|#x[\da-f]{1,6});/iu;

function assert(condition, message) {
  if (!condition) errors.push(message);
}

function collectTextAssets(directory) {
  if (!fs.existsSync(directory)) return [];
  return fs.readdirSync(directory, { withFileTypes: true }).flatMap(entry => {
    const target = path.join(directory, entry.name);
    if (entry.isDirectory()) return collectTextAssets(target);
    return textExtensions.has(path.extname(entry.name).toLowerCase()) ? [target] : [];
  });
}

assert(fs.existsSync(artifactPath), "generated Vite entrypoint is missing; run frontend:package");

if (fs.existsSync(artifactPath)) {
  const html = fs.readFileSync(artifactPath, "utf8");
  assert(html.includes('<html lang="pt-BR">'), "generated Vite entrypoint must declare pt-BR");
  assert(html.includes('<meta charset="UTF-8"'), "generated Vite entrypoint must declare UTF-8");
  assert(/<script[^>]+type="module"[^>]+src="\.\/assets\/[^"]+\.js"/.test(html), "generated Vite entrypoint must reference its local module bundle");
  assert(/<link[^>]+href="\.\/assets\/[^"]+\.css"/.test(html), "generated Vite entrypoint must reference its local stylesheet bundle");
  assert(!/https?:\/\/(?!app\.smartnap\.local)/i.test(html), "generated Vite entrypoint must not reference remote assets");
  for (const reference of html.matchAll(/(?:src|href)="\.\/([^"]+)"/g)) {
    assert(fs.existsSync(path.join(artifactRoot, reference[1])), `generated asset is missing: ${reference[1]}`);
  }
  assert(!html.includes("Fundacao paralela"), "generated React dashboard must not include preview copy");
  assert(!html.includes("sem substituir"), "generated React dashboard must not point back to legacy screens");
}

for (const filePath of collectTextAssets(artifactRoot)) {
  const relativePath = path.relative(artifactRoot, filePath);
  let text = "";
  try {
    text = strictUtf8.decode(fs.readFileSync(filePath));
  } catch {
    errors.push(`generated asset is not valid UTF-8: ${relativePath}`);
    continue;
  }
  assert(!text.includes("\0"), `generated asset contains NUL bytes: ${relativePath}`);
  assert(!mojibakePattern.test(text), `generated asset contains mojibake: ${relativePath}`);
  assert(!encodedTextPattern.test(text), `generated asset contains encoded visible text: ${relativePath}`);
}

if (errors.length) {
  console.error(errors.join("\n"));
  process.exit(1);
}

console.log("frontend package guard ok (embedded Vite assets)");
