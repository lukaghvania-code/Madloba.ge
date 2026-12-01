import "server-only";
import { all, get, run, nowIso } from "@/lib/db";
import { DEFAULT_SETTINGS } from "@/lib/constants";

export function getSettings(): Record<string, string> {
  const rows = all<{ key: string; value: string }>(`SELECT key, value FROM site_settings`);
  const map: Record<string, string> = { ...DEFAULT_SETTINGS };
  for (const row of rows) map[row.key] = row.value;
  return map;
}

export function getSetting(key: string, fallback = "") {
  const row = get<{ value: string }>(`SELECT value FROM site_settings WHERE key = ?`, key);
  return row?.value ?? DEFAULT_SETTINGS[key] ?? fallback;
}

export function setSetting(key: string, value: string) {
  run(
    `INSERT INTO site_settings (key, value, updated_at) VALUES (?, ?, ?)
     ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at`,
    key,
    value,
    nowIso(),
  );
}

export function isEnabled(key: string) {
  return getSetting(key) === "1";
}
