import clsx from "clsx";
import { Check, Monitor, Moon, Sun } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { IconButton } from "../design-system/components";
import { useTheme, type ThemeMode } from "../design-system/theme";
import { useI18n } from "../i18n";
import type { WindowMaterialMode } from "../smart-nap";
import styles from "./ThemeMenu.module.css";
import { useAnchoredPopover } from "./useAnchoredPopover";

type ThemeMenuProps = {
  backendMode?: ThemeMode;
  materialMode?: WindowMaterialMode;
  materialSupported?: boolean;
  onThemeModeChange?: (mode: ThemeMode) => void;
  onWindowMaterialChange?: (mode: WindowMaterialMode) => void;
};

export function ThemeMenu({ backendMode, materialMode = "system", materialSupported = true, onThemeModeChange, onWindowMaterialChange }: ThemeMenuProps) {
  const { t } = useI18n();
  const { mode, effectiveTheme, setMode } = useTheme();
  const [open, setOpen] = useState(false);
  const { anchorRef, popoverRef, popoverStyle } = useAnchoredPopover(open, "end");
  const pendingMode = useRef<ThemeMode | null>(null);
  const Icon = mode === "system" ? Monitor : effectiveTheme === "light" ? Sun : Moon;
  const options: Array<{ value: ThemeMode; label: string }> = [
    { value: "system", label: t("themeSystem", "Sistema") },
    { value: "light", label: t("themeLight", "Claro") },
    { value: "dark", label: t("themeDark", "Escuro") }
  ];
  const materialOptions: Array<{ value: WindowMaterialMode; label: string }> = [
    { value: "system", label: t("materialSystem", "Sistema") },
    { value: "mica", label: "Mica" },
    { value: "acrylic", label: t("materialAcrylic", "Acrílico") },
    { value: "solid", label: t("materialSolid", "Sólido") }
  ];
  const appearanceLabel = t("appearanceTitle", "Aparência");

  useEffect(() => {
    if (!backendMode) return;
    if (pendingMode.current === backendMode) pendingMode.current = null;
    if (pendingMode.current === null && backendMode !== mode) setMode(backendMode);
  }, [backendMode, mode, setMode]);

  useEffect(() => {
    if (!open) return;
    const closeOnPointer = (event: PointerEvent) => {
      const target = event.target as Node;
      if (!anchorRef.current?.contains(target) && !popoverRef.current?.contains(target)) setOpen(false);
    };
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    document.addEventListener("pointerdown", closeOnPointer);
    window.addEventListener("keydown", closeOnEscape);
    return () => {
      document.removeEventListener("pointerdown", closeOnPointer);
      window.removeEventListener("keydown", closeOnEscape);
    };
  }, [anchorRef, open, popoverRef]);

  const selectMode = (nextMode: ThemeMode) => {
    pendingMode.current = nextMode;
    setMode(nextMode);
    onThemeModeChange?.(nextMode);
    setOpen(false);
  };

  const selectMaterial = (nextMode: WindowMaterialMode) => {
    onWindowMaterialChange?.(nextMode);
    setOpen(false);
  };

  return (
    <div ref={anchorRef} className={styles.wrapper} data-no-window-drag>
      <IconButton
        icon={Icon}
        label={appearanceLabel}
        className={clsx(open && styles.buttonActive)}
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen(value => !value)}
      />
      {open ? createPortal(
        <div ref={popoverRef} className={styles.menu} style={popoverStyle} role="menu" aria-label={appearanceLabel} data-floating-menu="theme" data-no-window-drag>
          <span className={styles.menuTitle}>{appearanceLabel}</span>
          {options.map(option => (
            <button
              key={option.value}
              type="button"
              role="menuitemradio"
              aria-checked={option.value === mode}
              className={clsx(styles.option, option.value === mode && styles.selected)}
              data-menu-value={option.value}
              data-no-window-drag
              onClick={() => selectMode(option.value)}
            >
              {option.label}
              {option.value === mode ? <Check size={15} aria-hidden="true" /> : null}
            </button>
          ))}
          <span className={styles.divider} aria-hidden="true" />
          <span className={styles.menuTitle}>{t("windowMaterial", "Material da janela")}</span>
          <div className={styles.materialGrid} role="group" aria-label={t("windowMaterial", "Material da janela")}>
            {materialOptions.map(option => {
              const unavailable = !materialSupported && option.value !== "solid";
              return (
                <button
                  key={option.value}
                  type="button"
                  className={clsx(styles.materialOption, option.value === materialMode && styles.materialSelected)}
                  aria-pressed={option.value === materialMode}
                  disabled={unavailable}
                  data-menu-value={`material-${option.value}`}
                  data-no-window-drag
                  onClick={() => selectMaterial(option.value)}
                >
                  {option.label}
                </button>
              );
            })}
          </div>
        </div>,
        document.body
      ) : null}
    </div>
  );
}
