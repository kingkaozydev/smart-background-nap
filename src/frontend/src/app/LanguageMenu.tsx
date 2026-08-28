import clsx from "clsx";
import { Check, Languages } from "lucide-react";
import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { Modal } from "../design-system/components";
import { normalizeLanguage, useI18n } from "../i18n";
import type { SmartNapCommand } from "../smart-nap";
import styles from "./LanguageMenu.module.css";
import { useAnchoredPopover } from "./useAnchoredPopover";

const languages = [
  { code: "pt-BR", label: "Português BR", nativeLabel: "Português (Brasil)" },
  { code: "en-US", label: "English", nativeLabel: "English (United States)" },
  { code: "es-ES", label: "Español", nativeLabel: "Español" },
  { code: "fr-FR", label: "Français", nativeLabel: "Français" },
  { code: "de-DE", label: "Deutsch", nativeLabel: "Deutsch" },
  { code: "ru-RU", label: "Русский", nativeLabel: "Русский" }
] as const;

type LanguageMenuProps = {
  language?: unknown;
  send: (command: SmartNapCommand) => void;
};

function languageLabel(language: string): string {
  return languages.find(option => option.code === language)?.label ?? "Português BR";
}

export function LanguageMenu({ language, send }: LanguageMenuProps) {
  const { t } = useI18n();
  const selected = normalizeLanguage(language);
  const [open, setOpen] = useState(false);
  const { anchorRef, popoverRef, popoverStyle } = useAnchoredPopover(open, "start");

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

  function selectLanguage(code: string) {
    send({ action: "setLanguage", language: code });
    setOpen(false);
  }

  return (
    <div ref={anchorRef} className={styles.wrapper} data-no-window-drag>
      <button className={clsx(styles.button, open && styles.buttonActive)} type="button" aria-haspopup="menu" aria-expanded={open} onClick={() => setOpen(value => !value)}>
        <Languages size={15} aria-hidden="true" />
        <span>{languageLabel(selected)}</span>
      </button>
      {open ? createPortal(
        <div ref={popoverRef} className={styles.menu} style={popoverStyle} role="menu" aria-label={t("languageTitle", "Idioma")} data-floating-menu="language" data-no-window-drag>
          <span className={styles.menuTitle}>{t("languageTitle", "Idioma")}</span>
          {languages.map(option => (
            <button key={option.code} type="button" role="menuitemradio" aria-checked={option.code === selected} className={clsx(styles.option, option.code === selected && styles.selected)} data-menu-value={option.code} data-no-window-drag onClick={() => selectLanguage(option.code)}>
              <span>{option.nativeLabel}</span>
              {option.code === selected ? <Check size={15} aria-hidden="true" /> : null}
            </button>
          ))}
        </div>,
        document.body
      ) : null}
    </div>
  );
}

type FirstRunLanguageProps = LanguageMenuProps & { open: boolean };

export function FirstRunLanguage({ language, send, open }: FirstRunLanguageProps) {
  const { t } = useI18n();
  const selected = normalizeLanguage(language);
  return (
    <Modal title={t("languageTitle", "Escolha o idioma")} open={open} dismissible={false} onClose={() => undefined}>
      <div className={styles.firstRun}>
        <div className={styles.firstRunHeading}>
          <Languages size={22} aria-hidden="true" />
          <div>
            <strong>{t("languageTitle", "Escolha o idioma do Smart Nap")}</strong>
            <span>{t("languageSubtitle", "Choose the language used by the launcher.")}</span>
          </div>
        </div>
        <div className={styles.languageGrid} role="radiogroup" aria-label="Idioma do launcher">
          {languages.map(option => (
            <button key={option.code} type="button" role="radio" aria-checked={option.code === selected} onClick={() => send({ action: "setLanguage", language: option.code })}>
              <span>{option.nativeLabel}</span>
              <small>{option.code}</small>
            </button>
          ))}
        </div>
      </div>
    </Modal>
  );
}
