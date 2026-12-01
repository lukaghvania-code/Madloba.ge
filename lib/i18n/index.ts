import { normalizeLocale, type Locale } from "./config";
import { en, type Dictionary } from "./dictionaries/en";
import { ka } from "./dictionaries/ka";
import { ru } from "./dictionaries/ru";

const dictionaries: Record<Locale, Dictionary> = { ka, en, ru };

export function getDictionary(locale: string): Dictionary {
  return dictionaries[normalizeLocale(locale)];
}

export function fmt(template: string, vars: Record<string, string | number>) {
  return template.replace(/\{(\w+)\}/g, (_, key: string) =>
    vars[key] !== undefined ? String(vars[key]) : `{${key}}`,
  );
}

export type { Dictionary };
export * from "./config";
