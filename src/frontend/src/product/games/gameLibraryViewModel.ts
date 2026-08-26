import type { SmartNapGame, SmartNapState } from "../../smart-nap";

export type GameStatusTone = "neutral" | "info" | "success" | "warning";

export type GameStatusKey = "running" | "installed" | "applied" | "attention" | "available";

export type GamePresetView = {
  id: string;
  name: string;
  shortName: string;
  summary: string;
  tier: string;
  platform: string;
  statusKey: GameStatusKey;
  statusLabel: string;
  statusTone: GameStatusTone;
  ready: boolean;
  running: boolean;
  installed: boolean;
  applied: boolean;
  needsAttention: boolean;
  pathLabel: string;
  impact: string;
  safeOptions: string[];
  experimentalOptions: string[];
  cover?: string;
  accent: string;
  fallback: string;
  primaryLabel: string;
};

export type GameLibraryViewModel = {
  title: string;
  subtitle: string;
  summary: string;
  counts: {
    total: number;
    running: number;
    ready: number;
    applied: number;
    attention: number;
  };
  games: GamePresetView[];
  emptyTitle: string;
  emptySummary: string;
};

type GameRecord = SmartNapGame & Record<string, unknown>;

const defaultAccent = "var(--brand-orange)";

function clean(value: unknown): string | undefined {
  if (typeof value !== "string") return undefined;
  const trimmed = value.trim();
  if (!trimmed || trimmed === "--" || /^undefined|null$/i.test(trimmed)) return undefined;
  return trimmed.replace(/\s+/g, " ");
}

function bool(value: unknown): boolean {
  return value === true || value === "true" || value === 1;
}

function readString(game: GameRecord, keys: string[]): string | undefined {
  for (const key of keys) {
    const value = clean(game[key]);
    if (value) return value;
  }
  return undefined;
}

function readBool(game: GameRecord, keys: string[]): boolean {
  return keys.some(key => bool(game[key]));
}

function readList(game: GameRecord, keys: string[]): string[] {
  for (const key of keys) {
    const value = game[key];
    if (Array.isArray(value)) return value.map(item => clean(item)).filter((item): item is string => Boolean(item));
  }
  return [];
}

function gameId(game: GameRecord, index: number): string {
  return readString(game, ["Id", "id"]) ?? `game-${index}`;
}

function gameName(game: GameRecord): string {
  return readString(game, ["Name", "name", "ShortName", "shortName"]) ?? "Jogo";
}

function initials(name: string): string {
  const parts = name.split(/\s+/).filter(Boolean);
  const value = (parts[0]?.[0] ?? "J") + (parts[1]?.[0] ?? "");
  return value.toUpperCase();
}

function platform(game: GameRecord): string {
  const source = readString(game, ["DetectionSource", "detectionSource", "Platform", "platform", "Store", "store"]);
  if (source) return source;
  const path = readString(game, ["DetectedPath", "Path", "InstallPath", "path"]);
  if (!path) return "Plataforma não identificada";
  const lower = path.toLowerCase();
  if (lower.includes("steam")) return "Steam";
  if (lower.includes("epic")) return "Epic";
  if (lower.includes("electronic arts") || lower.includes("ea app")) return "EA App";
  if (lower.includes("riot")) return "Riot";
  return "Caminho local";
}

function hasAppliedPreset(game: GameRecord): boolean {
  const status = readString(game, ["PresetStatus", "presetStatus", "Status", "status"]);
  return readBool(game, ["PresetApplied", "presetApplied", "Applied", "applied"]) || /applied|aplicado|installed/i.test(status ?? "");
}

function statusFor(game: GameRecord, ready: boolean, running: boolean, installed: boolean, applied: boolean): Pick<GamePresetView, "statusKey" | "statusLabel" | "statusTone" | "needsAttention"> {
  if (running) return { statusKey: "running", statusLabel: "Em execução", statusTone: "success", needsAttention: false };
  if (applied) return { statusKey: "applied", statusLabel: "Preset aplicado", statusTone: "success", needsAttention: false };
  if (installed || ready) return { statusKey: "installed", statusLabel: "Detectado", statusTone: "info", needsAttention: false };
  return { statusKey: "attention", statusLabel: "Precisa da pasta", statusTone: "warning", needsAttention: true };
}

function gameSortValue(game: GamePresetView): number {
  if (game.running) return 0;
  if (game.applied) return 1;
  if (game.ready) return 2;
  if (game.needsAttention) return 4;
  return 3;
}

function normalizeGame(raw: SmartNapGame, index: number): GamePresetView {
  const game = raw as GameRecord;
  const id = gameId(game, index);
  const name = gameName(game);
  const safeOptions = readList(game, ["SafeOptimizations", "SafeOptions", "safeOptimizations", "safeOptions"]);
  const experimentalOptions = readList(game, ["ExperimentalOptimizations", "ExperimentalOptions", "experimentalOptimizations", "experimentalOptions"]);
  const running = readBool(game, ["Running", "running"]);
  const installed = readBool(game, ["Installed", "installed"]);
  const detectedPath = readString(game, ["DetectedPath", "Path", "InstallPath", "path"]);
  const ready = Boolean(running || installed || detectedPath);
  const applied = hasAppliedPreset(game);
  const status = statusFor(game, ready, running, installed, applied);
  const shortName = readString(game, ["ShortName", "shortName"]) ?? name;
  const tier = readString(game, ["Tier", "Genre", "tier", "genre", "ExpectedGain"]) ?? "Preset";
  const safeCount = safeOptions.length;
  const experimentalCount = experimentalOptions.length;

  return {
    id,
    name,
    shortName,
    summary: readString(game, ["Summary", "Description", "summary", "description"]) ?? "Ajustes por jogo com confirmação antes de aplicar.",
    tier,
    platform: platform(game),
    ...status,
    ready,
    running,
    installed,
    applied,
    pathLabel: detectedPath ? "Caminho detectado" : "Instalação não localizada",
    impact: `${safeCount} recomendados${experimentalCount ? ` - ${experimentalCount} avançados` : ""}`,
    safeOptions,
    experimentalOptions,
    cover: readString(game, ["CoverDataUrl", "Cover", "Image", "coverDataUrl", "cover"]),
    accent: readString(game, ["Accent", "accent"]) ?? defaultAccent,
    fallback: initials(name),
    primaryLabel: ready ? (applied ? "Reaplicar preset" : "Aplicar preset") : "Escolher pasta"
  };
}

function sourceGames(state: SmartNapState): SmartNapGame[] {
  if (Array.isArray(state.GamePresets) && state.GamePresets.length) return state.GamePresets;
  if (Array.isArray(state.Games)) return state.Games;
  return [];
}

export function buildGameLibraryViewModel(state: SmartNapState): GameLibraryViewModel {
  const games = sourceGames(state).map(normalizeGame).sort((a, b) => gameSortValue(a) - gameSortValue(b) || a.name.localeCompare(b.name, "pt-BR"));
  const running = games.filter(game => game.running).length;
  const ready = games.filter(game => game.ready).length;
  const applied = games.filter(game => game.applied).length;
  const attention = games.filter(game => game.needsAttention).length;

  return {
    title: "Biblioteca de jogos",
    subtitle: "Presets por jogo com ajustes seguros, backup e revisão clara antes de aplicar.",
    summary: `${games.length || "--"} presets · ${ready} detectados · ${applied} aplicados`,
    counts: { total: games.length, running, ready, applied, attention },
    games,
    emptyTitle: "Nenhum preset carregado ainda",
    emptySummary: "Escaneie as bibliotecas para localizar os jogos disponíveis neste PC."
  };
}
