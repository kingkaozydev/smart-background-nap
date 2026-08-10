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

const primitives = collectTokens(extractBlocks(":root"));
const shared = collectTokens(extractBlocks("html[data-theme]"));
const light = new Map([...primitives, ...collectTokens(extractBlocks('html[data-theme="light"]')), ...shared]);
const dark = new Map([...primitives, ...collectTokens(extractBlocks('html[data-theme="dark"]')), ...shared]);

function resolveToken(tokens, token, stack = []) {
  if (stack.includes(token)) throw new Error(`Circular token reference: ${[...stack, token].join(" -> ")}`);
  const value = tokens.get(token);
  assert(value, `Token ${token} is missing`);
  if (!value) return "#000000";
  const varMatch = value.match(/^var\((--sn-[a-z0-9-]+)\)$/i);
  if (varMatch) return resolveToken(tokens, varMatch[1], [...stack, token]);
  return value;
}

function parseAlpha(value) {
  if (value === undefined) return 1;
  const trimmed = value.trim();
  if (!trimmed) return 1;
  return Number(trimmed.startsWith(".") ? `0${trimmed}` : trimmed);
}

function parseColor(value) {
  const raw = value.trim().toLowerCase();
  if (raw.startsWith("#")) {
    const hex = raw.slice(1);
    if (hex.length === 3) {
      return {
        r: Number.parseInt(hex[0] + hex[0], 16),
        g: Number.parseInt(hex[1] + hex[1], 16),
        b: Number.parseInt(hex[2] + hex[2], 16),
        a: 1
      };
    }
    return {
      r: Number.parseInt(hex.slice(0, 2), 16),
      g: Number.parseInt(hex.slice(2, 4), 16),
      b: Number.parseInt(hex.slice(4, 6), 16),
      a: 1
    };
  }
  const rgb = raw.match(/^rgba?\(([^)]+)\)$/);
  if (rgb) {
    const parts = rgb[1].split(",").map(part => part.trim());
    return { r: Number(parts[0]), g: Number(parts[1]), b: Number(parts[2]), a: parseAlpha(parts[3]) };
  }
  throw new Error(`Unsupported color value: ${value}`);
}

function composite(foreground, background) {
  const alpha = foreground.a;
  return {
    r: foreground.r * alpha + background.r * (1 - alpha),
    g: foreground.g * alpha + background.g * (1 - alpha),
    b: foreground.b * alpha + background.b * (1 - alpha),
    a: 1
  };
}

function luminance(color) {
  const channel = value => {
    const normalized = value / 255;
    return normalized <= 0.03928 ? normalized / 12.92 : ((normalized + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * channel(color.r) + 0.7152 * channel(color.g) + 0.0722 * channel(color.b);
}

function contrast(foreground, background) {
  const fg = foreground.a < 1 ? composite(foreground, background) : foreground;
  const l1 = luminance(fg);
  const l2 = luminance(background);
  return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
}

function tokenColor(tokens, token, underToken = "--sn-surface") {
  const raw = resolveToken(tokens, token);
  const parsed = parseColor(raw);
  if (parsed.a >= 1) return parsed;
  const under = token === underToken ? parseColor(resolveToken(tokens, "--sn-surface")) : tokenColor(tokens, underToken);
  return composite(parsed, under);
}

function checkPair(theme, tokens, foregroundToken, backgroundToken, minimum, underToken = "--sn-surface") {
  let ratio = 0;
  try {
    const background = tokenColor(tokens, backgroundToken, underToken);
    const foreground = tokenColor(tokens, foregroundToken, backgroundToken);
    ratio = contrast(foreground, background);
  } catch (error) {
    fail(`${theme} ${foregroundToken} on ${backgroundToken}: ${error.message}`);
    return;
  }
  if (ratio + 0.005 < minimum) {
    fail(`${theme} ${foregroundToken} on ${backgroundToken} contrast ${ratio.toFixed(2)} is below ${minimum}`);
  }
}

for (const [theme, tokens] of [["light", light], ["dark", dark]]) {
  for (const background of ["--sn-canvas", "--sn-surface", "--sn-surface-secondary", "--sn-surface-tertiary", "--sn-card-bg"]) {
    checkPair(theme, tokens, "--sn-text-primary", background, 4.5);
  }
  for (const background of ["--sn-canvas", "--sn-surface", "--sn-surface-secondary", "--sn-card-bg"]) {
    checkPair(theme, tokens, "--sn-text-secondary", background, 4.5);
  }
  for (const background of ["--sn-surface", "--sn-surface-secondary", "--sn-card-bg-secondary"]) {
    checkPair(theme, tokens, "--sn-text-tertiary", background, 3.0);
  }
  checkPair(theme, tokens, "--sn-button-primary-text", "--sn-button-primary-bg", 4.5);
  checkPair(theme, tokens, "--sn-button-primary-text", "--sn-button-primary-hover-bg", 4.5);
  checkPair(theme, tokens, "--sn-button-primary-text", "--sn-button-primary-pressed-bg", 4.5);
  checkPair(theme, tokens, "--sn-button-secondary-text", "--sn-button-secondary-bg", 4.5);
  checkPair(theme, tokens, "--sn-button-secondary-text", "--sn-button-secondary-hover-bg", 4.5);
  checkPair(theme, tokens, "--sn-button-tertiary-text", "--sn-surface", 4.5);
  checkPair(theme, tokens, "--sn-button-disabled-text", "--sn-button-disabled-bg", 3.0);
  checkPair(theme, tokens, "--sn-input-text", "--sn-input-bg", 4.5);
  checkPair(theme, tokens, "--sn-popover-text", "--sn-popover-bg", 4.5);
  checkPair(theme, tokens, "--sn-tooltip-text", "--sn-tooltip-bg", 4.5);
  checkPair(theme, tokens, "--sn-badge-text", "--sn-badge-bg", 4.5);
  checkPair(theme, tokens, "--sn-success-text", "--sn-success-bg", 4.5);
  checkPair(theme, tokens, "--sn-info-text", "--sn-info-bg", 4.5);
  checkPair(theme, tokens, "--sn-warning-text", "--sn-warning-bg", 4.5);
  checkPair(theme, tokens, "--sn-danger-text", "--sn-danger-bg", 4.5);
}

if (errors.length) {
  console.error(errors.join("\n"));
  process.exit(1);
}

console.log("theme contrast guard ok");