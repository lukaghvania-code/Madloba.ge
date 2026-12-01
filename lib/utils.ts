import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export const CURRENCY_SYMBOLS: Record<string, string> = {
  GEL: "₾",
  USD: "$",
  EUR: "€",
};

/** Marketplace default currency. Other currencies are supported by the data model. */
export const DEFAULT_CURRENCY = "GEL";

const localeMap: Record<string, string> = {
  ka: "ka-GE",
  en: "en-US",
  ru: "ru-RU",
};

export function formatPrice(
  amount: number | null | undefined,
  currency = DEFAULT_CURRENCY,
  locale = "ka",
  opts: { max?: number | null; suffix?: string | null } = {},
) {
  if (amount === null || amount === undefined) return null;
  const fmt = new Intl.NumberFormat(localeMap[locale] ?? "en-US", {
    style: "currency",
    currency,
    maximumFractionDigits: 0,
  });
  const base = fmt.format(amount);
  if (opts.max && opts.max > amount) {
    return `${base} – ${fmt.format(opts.max)}`;
  }
  if (opts.suffix) return `${base} ${opts.suffix}`;
  return base;
}

export function formatNumber(value: number, locale = "ka") {
  return new Intl.NumberFormat(localeMap[locale] ?? "en-US").format(value);
}

export function formatDate(value: string | Date, locale = "ka") {
  const d = typeof value === "string" ? new Date(value) : value;
  return new Intl.DateTimeFormat(localeMap[locale] ?? "en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
  }).format(d);
}

export function slugify(input: string) {
  const map: Record<string, string> = {
    а: "a", б: "b", в: "v", г: "g", д: "d", е: "e", ё: "e", ж: "zh", з: "z",
    и: "i", й: "y", к: "k", л: "l", м: "m", н: "n", о: "o", п: "p", р: "r",
    с: "s", т: "t", у: "u", ф: "f", х: "h", ц: "ts", ч: "ch", ш: "sh",
    щ: "sch", ъ: "", ы: "y", ь: "", э: "e", ю: "yu", я: "ya",
  };
  const base = input
    .toLowerCase()
    .split("")
    .map((c) => map[c] ?? c)
    .join("")
    .replace(/[^a-z0-9\s-]/g, " ")
    .trim()
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .slice(0, 70)
    .replace(/^-|-$/g, "");
  return base || "item";
}

export function truncate(text: string, max = 140) {
  if (text.length <= max) return text;
  return `${text.slice(0, max).trimEnd()}…`;
}

export function initials(name: string) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() ?? "")
    .join("");
}

export function absoluteUrl(path: string, base: string) {
  const clean = path.startsWith("/") ? path : `/${path}`;
  return `${base.replace(/\/$/, "")}${clean}`;
}

/** Accept only http(s) URLs; used for seller website validation and safe redirects. */
export function isSafeHttpUrl(value: string) {
  try {
    const url = new URL(value);
    return url.protocol === "http:" || url.protocol === "https:";
  } catch {
    return false;
  }
}

export function normalizeUrl(value: string) {
  const trimmed = value.trim();
  if (!trimmed) return "";
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  return `https://${trimmed}`;
}

export function relativeTime(value: string | Date, locale = "ka") {
  const d = typeof value === "string" ? new Date(value) : value;
  const diff = Date.now() - d.getTime();
  const rtf = new Intl.RelativeTimeFormat(localeMap[locale] ?? "en-US", {
    numeric: "auto",
  });
  const minutes = Math.round(diff / 60000);
  if (Math.abs(minutes) < 60) return rtf.format(-minutes, "minute");
  const hours = Math.round(minutes / 60);
  if (Math.abs(hours) < 24) return rtf.format(-hours, "hour");
  const days = Math.round(hours / 24);
  if (Math.abs(days) < 30) return rtf.format(-days, "day");
  const months = Math.round(days / 30);
  if (Math.abs(months) < 12) return rtf.format(-months, "month");
  return rtf.format(-Math.round(months / 12), "year");
}
