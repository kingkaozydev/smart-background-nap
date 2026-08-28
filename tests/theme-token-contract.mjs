import { readFileSync } from "node:fs";
import path from "node:path";

const repoRoot = process.cwd();
const dashboardPath = path.join(repoRoot, "src", "launcher", "dashboard.html");
const source = readFileSync(dashboardPath, "utf8");
const marker = "v0.9.4 color contract: primitive palette -> semantic tokens -> component tokens.";
const start = source.indexOf(marker);
const errors = [];

function fail(message) {
  errors.push(message);
}

function assert(condition, message) {
  if (!condition) fail(message);
}

assert(start >= 0, "v0.9.4 color contract marker is missing");
const css = start >= 0 ? source.slice(start) : source;

function extractBlocks(selector) {
  const blocks = [];
  let index = 0;
  while (index < css.length) {
    const selectorIndex = css.indexOf(selector, index);
    if (selectorIndex < 0) break;
    const open = css.indexOf("{", selectorIndex + selector.length);
    if (open < 0) break;
    let depth = 0;
    let close = -1;
    for (let cursor = open; cursor < css.length; cursor += 1) {
      const char = css[cursor];
      if (char === "{") depth += 1;
      if (char === "}") {
        depth -= 1;
        if (depth === 0) {
          close = cursor;
          break;
        }
      }
    }
    if (close < 0) break;
    blocks.push(css.slice(open + 1, close));
    index = close + 1;
  }
  return blocks;
}

function collectTokens(blocks) {
  const tokens = new Map();
  for (const block of blocks) {
    for (const match of block.matchAll(/(--sn-[a-z0-9-]+)\s*:\s*([^;]+);/gi)) {
      tokens.set(match[1], match[2].trim());
    }
  }
  return tokens;
}

const primitiveTokens = collectTokens(extractBlocks(":root"));
const lightTokens = collectTokens(extractBlocks('html[data-theme="light"]'));
const darkTokens = collectTokens(extractBlocks('html[data-theme="dark"]'));
const sharedTokens = collectTokens(extractBlocks("html[data-theme]"));

for (const token of [
  "--sn-neutral-0",
  "--sn-neutral-50",
  "--sn-neutral-900",
  "--sn-neutral-1000",
  "--sn-blue-light",
  "--sn-blue-dark",
  "--sn-green-light",
  "--sn-green-dark",
  "--sn-orange-light",
  "--sn-orange-dark",
  "--sn-red-light",
  "--sn-red-dark",
  "--sn-yellow-light",
  "--sn-yellow-dark"
]) {
  assert(primitiveTokens.has(token), `primitive token ${token} is missing`);
}

const requiredSemanticTokens = [
  "--sn-canvas",
  "--sn-sidebar",
  "--sn-surface",
  "--sn-surface-secondary",
  "--sn-surface-tertiary",
  "--sn-surface-raised",
  "--sn-surface-hover",
  "--sn-surface-pressed",
  "--sn-text-primary",
  "--sn-text-secondary",
  "--sn-text-tertiary",
  "--sn-text-disabled",
  "--sn-text-inverse",
  "--sn-border-subtle",
  "--sn-border-default",
  "--sn-border-strong",
  "--sn-action-primary",
  "--sn-action-primary-hover",
  "--sn-action-primary-pressed",
  "--sn-action-primary-text",
  "--sn-status-success",
  "--sn-status-info",
  "--sn-status-warning",
  "--sn-status-danger",
  "--sn-status-purple",
  "--sn-status-indigo",
  "--sn-surface-info-soft",
  "--sn-surface-success-soft",
  "--sn-surface-warning-soft",
  "--sn-surface-danger-soft",
  "--sn-surface-indigo-soft",
  "--sn-shadow-sm",
  "--sn-shadow-md",
  "--sn-shadow-lg",
  "--sn-material-topbar",
  "--sn-material-modal",
  "--sn-material-overlay",
  "--sn-focus-ring"
];

for (const token of requiredSemanticTokens) {
  assert(lightTokens.has(token), `light semantic token ${token} is missing`);
  assert(darkTokens.has(token), `dark semantic token ${token} is missing`);
}

const lightSet = requiredSemanticTokens.filter(token => lightTokens.has(token)).sort().join("\n");
const darkSet = requiredSemanticTokens.filter(token => darkTokens.has(token)).sort().join("\n");
assert(lightSet === darkSet, "light/dark semantic token contract is not symmetrical");

for (const token of [
  "--sn-button-primary-bg",
  "--sn-button-primary-hover-bg",
  "--sn-button-primary-pressed-bg",
  "--sn-button-primary-text",
  "--sn-button-secondary-bg",
  "--sn-button-secondary-hover-bg",
  "--sn-button-secondary-pressed-bg",
  "--sn-button-secondary-text",
  "--sn-button-tertiary-bg",
  "--sn-button-tertiary-text",
  "--sn-button-disabled-bg",
  "--sn-button-disabled-text",
  "--sn-button-disabled-border",
  "--sn-card-bg",
  "--sn-card-text",
  "--sn-label-text",
  "--sn-input-bg",
  "--sn-input-text",
  "--sn-popover-bg",
  "--sn-popover-text",
  "--sn-tooltip-bg",
  "--sn-tooltip-text",
  "--sn-badge-bg",
  "--sn-badge-text",
  "--sn-success-bg",
  "--sn-success-text",
  "--sn-info-bg",
  "--sn-info-text",
  "--sn-warning-bg",
  "--sn-warning-text",
  "--sn-danger-bg",
  "--sn-danger-text"
]) {
  assert(sharedTokens.has(token), `component token ${token} is missing`);
}

assert(css.includes("@layer reset, foundation, theme, base, components, utilities, overrides"), "CSS cascade layer declaration is missing");
assert(css.includes("theme-color-guard: allow literals start"), "theme color allow-list start marker is missing");
assert(css.includes("theme-color-guard: allow literals end"), "theme color allow-list end marker is missing");
assert(source.includes("document.documentElement.dataset.theme=resolved"), "theme must have a single effective owner on documentElement.dataset.theme");
assert(source.includes("document.documentElement.dataset.themePreference=preference"), "theme preference must be stored separately from effective light/dark theme");
assert(!/var\(\s*--sn-[^)]+,/i.test(css), "required Smart Nap tokens must not use silent var() fallbacks");

if (errors.length) {
  console.error(errors.join("\n"));
  process.exit(1);
}

console.log("theme token contract guard ok");