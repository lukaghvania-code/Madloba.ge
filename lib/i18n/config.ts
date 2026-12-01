export const locales = ["ka", "en", "ru"] as const;
export type Locale = (typeof locales)[number];

export const defaultLocale: Locale = "ka";

export const localeNames: Record<Locale, string> = {
  ka: "ქართული",
  en: "English",
  ru: "Русский",
};

export const localeShort: Record<Locale, string> = {
  ka: "KA",
  en: "EN",
  ru: "RU",
};

export const localeHtmlLang: Record<Locale, string> = {
  ka: "ka",
  en: "en",
  ru: "ru",
};

export function isLocale(value: unknown): value is Locale {
  return typeof value === "string" && (locales as readonly string[]).includes(value);
}

export function normalizeLocale(value: unknown): Locale {
  return isLocale(value) ? value : defaultLocale;
}

/** Build a locale-prefixed path: localePath("en", "/search?q=x") */
export function localePath(locale: string, path = "/") {
  const clean = path.startsWith("/") ? path : `/${path}`;
  return `/${normalizeLocale(locale)}${clean === "/" ? "" : clean}`;
}

/** Replace the locale segment of a pathname. */
export function swapLocale(pathname: string, next: Locale) {
  const parts = pathname.split("/").filter(Boolean);
  if (parts.length && isLocale(parts[0])) {
    parts[0] = next;
  } else {
    parts.unshift(next);
  }
  return `/${parts.join("/")}`;
}
