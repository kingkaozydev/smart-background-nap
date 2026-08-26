import fs from "node:fs";
import path from "node:path";

const root = process.cwd();
const tokenPath = path.join(root, "src", "frontend", "src", "design-system", "tokens.css");
const css = fs.readFileSync(tokenPath, "utf8");
const errors = [];

function fail(message) {
  errors.push(message);
}

function assert(condition, message) {
  if (!condition) fail(message);
}

function blockFor(theme) {
  const match = css.match(new RegExp(`\\[data-theme="${theme}"\\]\\s*\\{([\\s\\S]*?)\\n\\}`));
  assert(Boolean(match), `${theme} token block is missing`);
  return match?.[1] ?? "";
}

function readTokens(theme) {
  const block = blockFor(theme);
  const tokens = new Map();
  for (const match of block.matchAll(/--([a-z0-9-]+):\s*([^;]+);/gi)) {
    tokens.set(`--${match[1]}`, match[2].trim());
  }
  return tokens;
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
    return {
      r: Number(parts[0]),
      g: Number(parts[1]),
      b: Number(parts[2]),
      a: parseAlpha(parts[3])
    };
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
  const high = Math.max(l1, l2);
  const low = Math.min(l1, l2);
  return (high + 0.05) / (low + 0.05);
}

function tokenColor(tokens, token, underToken = "--color-surface") {
  const raw = tokens.get(token);
  assert(Boolean(raw), `Token ${token} is missing`);
  const parsed = parseColor(raw ?? "#000000");
  if (parsed.a >= 1) return parsed;
  if (token === underToken) return composite(parsed, { r: 0, g: 0, b: 0, a: 1 });
  return composite(parsed, tokenColor(tokens, underToken));
}

function checkPair(theme, tokens, foregroundToken, backgroundToken, minimum, underToken = "--color-surface") {
  const background = tokenColor(tokens, backgroundToken, underToken);
  const foreground = tokenColor(tokens, foregroundToken, backgroundToken);
  const ratio = contrast(foreground, background);
  if (ratio + 0.005 < minimum) {
    fail(`${theme} ${foregroundToken} on ${backgroundToken} contrast ${ratio.toFixed(2)} is below ${minimum}`);
  }
}

for (const theme of ["light", "dark"]) {
  const tokens = readTokens(theme);

  for (const required of [
    "--color-canvas",
    "--color-surface",
    "--color-surface-secondary",
    "--color-surface-tertiary",
    "--text-primary",
    "--text-secondary",
    "--text-tertiary",
    "--text-meta",
    "--text-disabled",
    "--accent-primary",
    "--accent-primary-hover",
    "--accent-primary-pressed",
    "--accent-primary-text",
    "--surface-info-soft",
    "--surface-success-soft",
    "--surface-warning-soft",
    "--surface-danger-soft",
    "--surface-indigo-soft",
    "--info-text",
    "--success-text",
    "--warning-text",
    "--danger-text",
    "--indigo-text"
  ]) {
    assert(tokens.has(required), `${theme} token ${required} is missing`);
  }

  for (const background of ["--color-canvas", "--color-surface", "--color-surface-secondary", "--color-surface-tertiary"]) {
    checkPair(theme, tokens, "--text-primary", background, 4.5);
  }

  for (const background of ["--color-canvas", "--color-surface", "--color-surface-secondary"]) {
    checkPair(theme, tokens, "--text-secondary", background, 4.5);
  }

  for (const background of ["--color-surface", "--color-surface-secondary"]) {
    checkPair(theme, tokens, "--text-meta", background, 4.5);
    checkPair(theme, tokens, "--text-tertiary", background, 3.0);
  }

  for (const background of ["--accent-primary", "--accent-primary-hover", "--accent-primary-pressed"]) {
    checkPair(theme, tokens, "--accent-primary-text", background, 4.5);
  }

  checkPair(theme, tokens, "--info-text", "--surface-info-soft", 4.5);
  checkPair(theme, tokens, "--success-text", "--surface-success-soft", 4.5);
  checkPair(theme, tokens, "--warning-text", "--surface-warning-soft", 4.5);
  checkPair(theme, tokens, "--danger-text", "--surface-danger-soft", 4.5);
  checkPair(theme, tokens, "--indigo-text", "--surface-indigo-soft", 4.5);
}

if (errors.length) {
  console.error(errors.join("\n"));
  process.exit(1);
}

console.log("frontend theme contrast guard ok");