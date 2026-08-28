import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";

const repoRoot = process.cwd();
const dashboardPath = path.join(repoRoot, "src", "launcher", "dashboard.html");
const baselinePath = path.join(repoRoot, "tests", "theme-color-guard.baseline.json");
const reportPath = path.join(repoRoot, "build", "theme-audit-report.txt");
const source = readFileSync(dashboardPath, "utf8");
const errors = [];

const contractMarker = "v0.9.4 color contract: primitive palette -> semantic tokens -> component tokens.";
const allowStartMarker = "theme-color-guard: allow literals start";
const allowEndMarker = "theme-color-guard: allow literals end";
const contractIndex = source.indexOf(contractMarker);
const styleEnd = contractIndex >= 0 ? source.indexOf("</style>", contractIndex) : -1;
const allowStart = source.indexOf(allowStartMarker, contractIndex);
const allowEnd = source.indexOf(allowEndMarker, allowStart);

function fail(message) {
  errors.push(message);
}

function assert(condition, message) {
  if (!condition) fail(message);
}

assert(contractIndex >= 0, "v0.9.4 contract marker missing");
assert(styleEnd > contractIndex, "style end after v0.9.4 contract marker is missing");
assert(allowStart >= 0 && allowEnd >= 0 && allowEnd > allowStart && allowEnd < styleEnd, "theme color literal allow-list markers are invalid");

function lineOf(text, index) {
  return text.slice(0, index).split(/\r?\n/).length;
}

const literalPattern = /#[0-9a-fA-F]{3,8}\b|rgba?\([^)]*\)|hsla?\([^)]*\)|(?<![\w.#-])(?:white|black|gray|grey|blue|green|orange|red)(?![\w-])/g;
const opacityPattern = /\bopacity\s*:/g;
const filterPattern = /\b(?:filter|backdrop-filter)\s*:|\b(?:brightness|contrast|invert)\s*\(/g;
const inlineStylePattern = /style\s*=\s*["'][^"']*(?:color\s*:|background(?:-color)?\s*:|border-color\s*:)/gi;
const jsInlineColorPattern = /\.style\.(?:color|background|backgroundColor|borderColor)\s*=/g;

function collect(text, pattern, offset = 0) {
  const matches = [];
  pattern.lastIndex = 0;
  for (const match of text.matchAll(pattern)) {
    const absoluteIndex = offset + match.index;
    const line = lineOf(source, absoluteIndex);
    const lineStart = text.lastIndexOf("\n", match.index) + 1;
    const nextBreak = text.indexOf("\n", match.index);
    const lineText = text.slice(lineStart, nextBreak < 0 ? text.length : nextBreak);
    const openBrace = source.lastIndexOf("{", absoluteIndex);
    const previousClose = source.lastIndexOf("}", openBrace);
    const previousOpen = source.lastIndexOf("{", openBrace - 1);
    const ruleStart = Math.max(previousClose, previousOpen) + 1;
    const rulePrelude = openBrace >= 0 ? source.slice(ruleStart, openBrace).trim() : "";
    const keyframesStart = source.lastIndexOf("@keyframes", absoluteIndex);
    const keyframesOpen = keyframesStart >= 0 ? source.indexOf("{", keyframesStart) : -1;
    let keyframesEnd = -1;
    if (keyframesOpen >= 0) {
      let depth = 0;
      for (let cursor = keyframesOpen; cursor < source.length; cursor += 1) {
        if (source[cursor] === "{") depth += 1;
        if (source[cursor] === "}") {
          depth -= 1;
          if (depth === 0) {
            keyframesEnd = cursor;
            break;
          }
        }
      }
    }
    const inKeyframes = keyframesStart >= 0 && keyframesStart < absoluteIndex && keyframesEnd >= absoluteIndex;
    const semicolon = source.indexOf(";", absoluteIndex);
    const closingBrace = source.indexOf("}", absoluteIndex);
    const lineBreak = source.indexOf("\n", absoluteIndex);
    const candidates = [semicolon, closingBrace, lineBreak].filter(index => index >= absoluteIndex);
    const declarationEnd = candidates.length ? Math.min(...candidates) : absoluteIndex + match[0].length;
    const declaration = source.slice(absoluteIndex, declarationEnd).trim();
    matches.push({ value: match[0], declaration, line, lineText, rulePrelude, inKeyframes });
  }
  return matches;
}

function isAllowedOpacity(item) {
  const value = item.declaration.replace(/\s|!important/gi, "").toLowerCase();
  if (/^opacity:1;?$/.test(value)) return true;
  if (item.inKeyframes || /@keyframes/i.test(item.lineText)) return true;
  const context = `${item.rulePrelude} ${item.lineText}`;
  return /(?:motion|navSelectionIndicator|gamesHero:before|activityDetails|activityInsightButton:after)/i.test(context);
}

function isAllowedFilter(item) {
  const context = `${item.rulePrelude} ${item.lineText}`;
  const value = item.declaration.toLowerCase();
  if (/\b(?:-webkit-)?(?:filter|backdrop-filter)\s*:\s*none\b/i.test(item.lineText)) return true;
  if (/\b(?:brightness|contrast|invert)\s*\(/i.test(value)) return false;
  return /(?:\.rail|\.topbar|themeQuickMenu|languagePanel|infoPanel|energyPanel|gamePresetPanel|gameModePanel|sessionPanel|#updateOverlay|windowControls|gamesToolbar|motionLabOverlay)/i.test(context);
}

function summarize(zone, text, offset) {
  return {
    zone,
    colorLiterals: collect(text, literalPattern, offset),
    opacity: collect(text, opacityPattern, offset),
    filters: collect(text, filterPattern, offset),
    inlineStyles: collect(text, inlineStylePattern, offset),
    jsInlineColors: collect(text, jsInlineColorPattern, offset)
  };
}

const legacyText = contractIndex >= 0 ? source.slice(0, contractIndex) : source;
const styleText = styleEnd > contractIndex ? source.slice(0, styleEnd) : source;
const allowedText = allowStart >= 0 && allowEnd >= 0 ? source.slice(allowStart, allowEnd + allowEndMarker.length) : "";
const guardedSegments = contractIndex >= 0 && allowStart >= 0 && allowEnd >= 0 && styleEnd > contractIndex
  ? [
      { text: source.slice(contractIndex, allowStart), offset: contractIndex },
      { text: source.slice(allowEnd + allowEndMarker.length, styleEnd), offset: allowEnd + allowEndMarker.length }
    ]
  : [];

const legacy = summarize("legacy", legacyText, 0);
const allowed = summarize("allowed-foundation", allowedText, allowStart);
const guardedParts = guardedSegments.map(segment => summarize("guarded-0.9.4", segment.text, segment.offset));
const guarded = {
  zone: "guarded-0.9.4",
  colorLiterals: guardedParts.flatMap(part => part.colorLiterals),
  opacity: guardedParts.flatMap(part => part.opacity),
  filters: guardedParts.flatMap(part => part.filters),
  inlineStyles: guardedParts.flatMap(part => part.inlineStyles),
  jsInlineColors: guardedParts.flatMap(part => part.jsInlineColors)
};
const whole = summarize("whole-file", source, 0);
const guardedOpacityViolations = guarded.opacity.filter(item => !isAllowedOpacity(item));
const guardedFilterViolations = guarded.filters.filter(item => !isAllowedFilter(item));

const currentLegacyCounts = {
  colorLiterals: legacy.colorLiterals.length,
  opacity: legacy.opacity.length,
  filters: legacy.filters.length,
  inlineStyles: legacy.inlineStyles.length,
  jsInlineColors: legacy.jsInlineColors.length
};

if (process.argv.includes("--write-baseline")) {
  writeFileSync(baselinePath, JSON.stringify({ legacyMax: currentLegacyCounts }, null, 2) + "\n", "utf8");
}

if (!existsSync(baselinePath)) {
  fail("theme color baseline is missing. Run tests/theme-color-guard.mjs --write-baseline after reviewing current legacy debt.");
} else {
  const baseline = JSON.parse(readFileSync(baselinePath, "utf8"));
  for (const [key, value] of Object.entries(currentLegacyCounts)) {
    const max = baseline.legacyMax?.[key];
    if (typeof max !== "number") {
      fail(`baseline is missing legacyMax.${key}`);
    } else if (value > max) {
      fail(`legacy ${key} increased from baseline ${max} to ${value}`);
    }
  }
}

for (const [label, matches] of [
  ["color literal", guarded.colorLiterals],
  ["opacity", guardedOpacityViolations],
  ["filter", guardedFilterViolations],
  ["inline style color", guarded.inlineStyles],
  ["JS style color", guarded.jsInlineColors]
]) {
  if (matches.length) {
    fail(`new guarded 0.9.4 zone has ${matches.length} ${label} violation(s): ${matches.slice(0, 8).map(item => `line ${item.line}: ${item.value}`).join("; ")}`);
  }
}

const report = [
  "Smart Nap Theme Audit Report",
  "Generated by tests/theme-color-guard.mjs",
  "",
  "Legacy debt before v0.9.4 contract:",
  `- color literals: ${legacy.colorLiterals.length}`,
  `- opacity properties: ${legacy.opacity.length}`,
  `- filter/brightness/contrast/invert usages: ${legacy.filters.length}`,
  `- inline style color/background attrs: ${legacy.inlineStyles.length}`,
  `- JS style color/background writes: ${legacy.jsInlineColors.length}`,
  "",
  "Allowed foundation/theme zone:",
  `- color literals: ${allowed.colorLiterals.length}`,
  `- opacity properties: ${allowed.opacity.length}`,
  `- filter/brightness/contrast/invert usages: ${allowed.filters.length}`,
  "",
  "Guarded v0.9.4+ zone outside allow-list:",
  `- color literals: ${guarded.colorLiterals.length}`,
  `- opacity properties: ${guarded.opacity.length} (${guardedOpacityViolations.length} violation(s))`,
  `- filter/brightness/contrast/invert usages: ${guarded.filters.length} (${guardedFilterViolations.length} violation(s))`,
  `- inline style color/background attrs: ${guarded.inlineStyles.length}`,
  `- JS style color/background writes: ${guarded.jsInlineColors.length}`,
  "",
  "Whole-file inline color writes:",
  `- inline style color/background attrs: ${whole.inlineStyles.length}`,
  `- JS style color/background writes: ${whole.jsInlineColors.length}`,
  "",
  "Notes:",
  "- Dynamic game cards may continue to set --game-accent / --game-fallback as semantic custom properties for ambient game color.",
  "- New UI colors must be added through primitives, semantic tokens and component tokens only."
].join("\n");
mkdirSync(path.dirname(reportPath), { recursive: true });
writeFileSync(reportPath, report + "\n", "utf8");

if (errors.length) {
  console.error(errors.join("\n"));
  console.error(`Theme audit report written to ${reportPath}`);
  process.exit(1);
}

console.log(`theme color guard ok (report: ${reportPath})`);
