import { createContext, useContext, useEffect, useMemo } from "react";
import type { ReactNode } from "react";
import catalogueJson from "./translations.generated.json";
import { modernTranslations } from "./modernTranslations";

export const SUPPORTED_LANGUAGES = ["pt-BR", "en-US", "es-ES", "fr-FR", "de-DE", "ru-RU"] as const;
export type SupportedLanguage = (typeof SUPPORTED_LANGUAGES)[number];
export type TranslationParameters = Record<string, string | number>;
export type Translate = (key: string, fallback?: string, parameters?: TranslationParameters) => string;

type TranslationCatalogue = Record<string, Record<string, string>>;
type I18nValue = { language: SupportedLanguage; t: Translate };

const catalogue = catalogueJson as TranslationCatalogue;
const I18nContext = createContext<I18nValue | null>(null);

export function normalizeLanguage(value: unknown): SupportedLanguage {
  const candidate = typeof value === "string" ? value.trim() : "";
  return SUPPORTED_LANGUAGES.includes(candidate as SupportedLanguage) ? candidate as SupportedLanguage : "pt-BR";
}

function interpolate(template: string, parameters?: TranslationParameters): string {
  if (!parameters) return template;
  return template.replace(/\{([A-Za-z0-9_]+)\}/g, (match, key: string) => {
    const value = parameters[key];
    return value === undefined ? match : String(value);
  });
}

export function translate(languageValue: unknown, key: string, fallback = key, parameters?: TranslationParameters): string {
  const language = normalizeLanguage(languageValue);
  const translated = modernTranslations[language]?.[key]
    ?? catalogue[language]?.[key]
    ?? modernTranslations["en-US"]?.[key]
    ?? catalogue["en-US"]?.[key]
    ?? modernTranslations["pt-BR"]?.[key]
    ?? catalogue["pt-BR"]?.[key]
    ?? fallback;
  return interpolate(translated, parameters);
}

export function I18nProvider({ language: languageValue, children }: { language: unknown; children: ReactNode }) {
  const language = normalizeLanguage(languageValue);
  const value = useMemo<I18nValue>(() => ({
    language,
    t: (key, fallback = key, parameters) => translate(language, key, fallback, parameters)
  }), [language]);

  useEffect(() => {
    document.documentElement.lang = language;
  }, [language]);

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n(): I18nValue {
  const value = useContext(I18nContext);
  if (!value) throw new Error("useI18n must be used inside I18nProvider");
  return value;
}
