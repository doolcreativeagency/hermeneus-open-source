import { es } from "@/lib/i18n/es";

export const SUPPORTED_TARGET_LANGUAGES = [
  { code: "es", label: es.languages.es },
  { code: "fr", label: es.languages.fr },
  { code: "de", label: es.languages.de },
  { code: "it", label: es.languages.it },
  { code: "pt", label: es.languages.pt },
  { code: "ja", label: es.languages.ja },
  { code: "ko", label: es.languages.ko },
  { code: "zh", label: es.languages.zh },
  { code: "en", label: es.languages.en },
  { code: "ar", label: es.languages.ar },
  { code: "hi", label: es.languages.hi },
  { code: "ru", label: es.languages.ru },
] as const;

export type TargetLanguageCode = (typeof SUPPORTED_TARGET_LANGUAGES)[number]["code"];

const LANGUAGE_CODES = new Set(
  SUPPORTED_TARGET_LANGUAGES.map((language) => language.code),
);

export function getLanguageLabel(code: string): string {
  const key = code as keyof typeof es.languages;
  if (key in es.languages) {
    return es.languages[key];
  }
  return code.toUpperCase();
}

export function isValidTargetLanguage(code: string, allowed: string[]): boolean {
  return LANGUAGE_CODES.has(code as TargetLanguageCode) && allowed.includes(code);
}

export function sanitizeAllowedLanguages(languages: string[]): string[] {
  return [...new Set(languages.filter((code) => LANGUAGE_CODES.has(code as TargetLanguageCode)))];
}
