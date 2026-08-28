export type UiFeatureFlag =
  | "ui.reactShell"
  | "ui.reactSidebar"
  | "ui.reactTopbar"
  | "ui.reactThemeMenu"
  | "ui.reactStatusBadges"
  | "ui.reactEngineStatus"
  | "ui.reactMotorActivity"
  | "ui.reactSessionSummary"
  | "ui.reactLiveManager"
  | "ui.reactOptimizationCenter"
  | "ui.reactGameLibrary"
  | "ui.reactActivityPage"
  | "ui.reactSystemPage"
  | "ui.reactSettingsPage"
  | "ui.reactThemeGallery";

const DEFAULT_FLAGS: Record<UiFeatureFlag, boolean> = {
  "ui.reactShell": true,
  "ui.reactSidebar": true,
  "ui.reactTopbar": true,
  "ui.reactThemeMenu": true,
  "ui.reactStatusBadges": true,
  "ui.reactEngineStatus": true,
  "ui.reactMotorActivity": true,
  "ui.reactSessionSummary": true,
  "ui.reactLiveManager": true,
  "ui.reactOptimizationCenter": true,
  "ui.reactGameLibrary": true,
  "ui.reactActivityPage": true,
  "ui.reactSystemPage": true,
  "ui.reactSettingsPage": true,
  "ui.reactThemeGallery": true
};

export function isUiFeatureEnabled(flag: UiFeatureFlag): boolean {
  return DEFAULT_FLAGS[flag];
}

export function getUiFeatureFlags(): Record<UiFeatureFlag, boolean> {
  return { ...DEFAULT_FLAGS };
}