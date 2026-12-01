"use server";

import crypto from "node:crypto";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { get, getDb, newId, nowIso, run } from "@/lib/db";
import {
  createSession,
  destroySession,
  getCurrentUser,
  hashPassword,
  safeNextPath,
  touchLastLogin,
  verifyPassword,
} from "@/lib/auth";
import { rateLimit } from "@/lib/rate-limit";
import { localePath, normalizeLocale } from "@/lib/i18n/config";
import {
  fieldErrors,
  loginSchema,
  passwordChangeSchema,
  profileSchema,
  registerSchema,
  resetPasswordSchema,
  resetRequestSchema,
  type ActionState,
} from "@/lib/validation";
import { isSafeHttpUrl, normalizeUrl } from "@/lib/utils";
import { getDictionary } from "@/lib/i18n";
import { CART_COOKIE } from "@/lib/commerce";
import { mergeGuestCart } from "@/lib/data/commerce";

function formObject(formData: FormData) {
  const entries: Record<string, string> = {};
  for (const [key, value] of formData.entries()) {
    if (typeof value === "string") entries[key] = value;
  }
  return entries;
}

async function clientKey(prefix: string) {
  const { headers } = await import("next/headers");
  const h = await headers();
  const ip = h.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "local";
  return `${prefix}:${ip}`;
}

export async function loginAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const raw = formObject(formData);
  const locale = normalizeLocale(raw.locale);
  const t = getDictionary(locale);
  const parsed = loginSchema.safeParse(raw);
  if (!parsed.success) {
    return { ok: false, error: t.errors.validation, fieldErrors: fieldErrors(parsed.error) };
  }

  const limit = rateLimit(await clientKey("login"), 10, 10 * 60 * 1000);
  if (!limit.ok) return { ok: false, error: t.errors.rateLimited };

  const user = get<{
    id: string;
    password_hash: string;
    status: string;
    role: string;
  }>(`SELECT id, password_hash, status, role FROM users WHERE email = ?`, parsed.data.email);

  if (!user || !verifyPassword(parsed.data.password, user.password_hash)) {
    run(
      `INSERT INTO login_attempts (id, email, ip_hash, success, created_at) VALUES (?, ?, ?, 0, ?)`,
      newId(),
      parsed.data.email,
      null,
      nowIso(),
    );
    return { ok: false, error: t.auth.invalidCredentials };
  }
  if (user.status !== "active") {
    return { ok: false, error: t.auth.accountSuspended };
  }

  await createSession(user.id, parsed.data.remember === "on");
  touchLastLogin(user.id);

  // Carry a guest cart into the signed-in account.
  const cookieStore = await cookies();
  const guestCart = cookieStore.get(CART_COOKIE)?.value;
  if (guestCart) {
    mergeGuestCart(user.id, guestCart);
    cookieStore.delete(CART_COOKIE);
  }

  const target =
    parsed.data.next && parsed.data.next.startsWith("/")
      ? parsed.data.next
      : user.role === "admin"
        ? localePath(locale, "/admin")
        : user.role === "seller"
          ? localePath(locale, "/dashboard")
          : localePath(locale, "/account");

  redirect(target);
}

export async function registerAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const raw = formObject(formData);
  const locale = normalizeLocale(raw.locale);
  const t = getDictionary(locale);
  const parsed = registerSchema.safeParse(raw);
  if (!parsed.success) {
    return { ok: false, error: t.errors.validation, fieldErrors: fieldErrors(parsed.error) };
  }
  const data = parsed.data;

  if (data.password !== data.confirm_password) {
    return { ok: false, error: t.auth.passwordMismatch };
  }

  const limit = rateLimit(await clientKey("register"), 6, 60 * 60 * 1000);
  if (!limit.ok) return { ok: false, error: t.errors.rateLimited };

  const existing = get<{ id: string }>(`SELECT id FROM users WHERE email = ?`, data.email);
  if (existing) return { ok: false, error: t.auth.emailTaken };

  const userId = newId();

  getDb().exec("BEGIN");
  try {
    run(
      `INSERT INTO users (id, email, password_hash, full_name, phone, role, status, locale, contact_prefs, created_at)
       VALUES (?, ?, ?, ?, ?, 'customer', 'active', ?, ?, ?)`,
      userId,
      data.email,
      hashPassword(data.password),
      data.full_name,
      data.phone,
      locale,
      JSON.stringify({ email: true, phone: Boolean(data.phone) }),
      nowIso(),
    );
    getDb().exec("COMMIT");
  } catch {
    getDb().exec("ROLLBACK");
    return { ok: false, error: t.errors.generic };
  }

  await createSession(userId, true);

  const cookieStore = await cookies();
  const guestCart = cookieStore.get(CART_COOKIE)?.value;
  if (guestCart) {
    mergeGuestCart(userId, guestCart);
    cookieStore.delete(CART_COOKIE);
  }

  redirect(localePath(locale, "/account"));
}

export async function logoutAction(formData: FormData) {
  const locale = normalizeLocale(formData.get("locale"));
  await destroySession();
  redirect(localePath(locale, "/"));
}

export async function requestPasswordResetAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const raw = formObject(formData);
  const locale = normalizeLocale(raw.locale);
  const t = getDictionary(locale);
  const parsed = resetRequestSchema.safeParse(raw);
  if (!parsed.success) {
    return { ok: false, error: t.errors.validation, fieldErrors: fieldErrors(parsed.error) };
  }
  const limit = rateLimit(await clientKey("reset"), 5, 30 * 60 * 1000);
  if (!limit.ok) return { ok: false, error: t.errors.rateLimited };

  const user = get<{ id: string }>(`SELECT id FROM users WHERE email = ?`, parsed.data.email);
  if (!user) {
    return { ok: true, message: t.auth.resetSent };
  }

  const token = crypto.randomBytes(32).toString("hex");
  const tokenHash = crypto.createHash("sha256").update(token).digest("hex");
  run(
    `INSERT INTO password_reset_tokens (id, user_id, token_hash, expires_at, created_at)
     VALUES (?, ?, ?, ?, ?)`,
    newId(),
    user.id,
    tokenHash,
    new Date(Date.now() + 60 * 60 * 1000).toISOString(),
    nowIso(),
  );

  const resetUrl = `${process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000"}${localePath(locale, "/reset-password")}?token=${token}`;

  // No email provider is configured in this deployment. The link is returned so
  // the flow can be completed and tested; connect a provider (e.g. Resend) to
  // deliver it by email instead.
  return {
    ok: true,
    message: t.auth.resetSent,
    data: { resetUrl, devNotice: t.auth.resetDevNotice },
  };
}

export async function resetPasswordAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const raw = formObject(formData);
  const locale = normalizeLocale(raw.locale);
  const t = getDictionary(locale);
  const parsed = resetPasswordSchema.safeParse(raw);
  if (!parsed.success) {
    return { ok: false, error: t.errors.validation, fieldErrors: fieldErrors(parsed.error) };
  }

  const tokenHash = crypto.createHash("sha256").update(parsed.data.token).digest("hex");
  const row = get<{ id: string; user_id: string; expires_at: string; used_at: string | null }>(
    `SELECT id, user_id, expires_at, used_at FROM password_reset_tokens WHERE token_hash = ?`,
    tokenHash,
  );
  if (!row || row.used_at || new Date(row.expires_at).getTime() < Date.now()) {
    return { ok: false, error: t.errors.generic };
  }

  run(`UPDATE users SET password_hash = ? WHERE id = ?`, hashPassword(parsed.data.password), row.user_id);
  run(`UPDATE password_reset_tokens SET used_at = ? WHERE id = ?`, nowIso(), row.id);
  run(`DELETE FROM sessions WHERE user_id = ?`, row.user_id);

  redirect(`${localePath(locale, "/login")}?reset=1`);
}

export async function updateProfileAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const raw = formObject(formData);
  const locale = normalizeLocale(raw.locale);
  const t = getDictionary(locale);
  const user = await getCurrentUser();
  if (!user) return { ok: false, error: t.auth.sessionExpired };

  const parsed = profileSchema.safeParse(raw);
  if (!parsed.success) {
    return { ok: false, error: t.errors.validation, fieldErrors: fieldErrors(parsed.error) };
  }

  const prefs = {
    email: raw.contact_email === "on",
    phone: raw.contact_phone === "on",
  };

  run(
    `UPDATE users SET full_name = ?, phone = ?, contact_prefs = ? WHERE id = ?`,
    parsed.data.full_name,
    parsed.data.phone,
    JSON.stringify(prefs),
    user.id,
  );
  return { ok: true, message: t.account.profileUpdated };
}

export async function changePasswordAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const raw = formObject(formData);
  const locale = normalizeLocale(raw.locale);
  const t = getDictionary(locale);
  const user = await getCurrentUser();
  if (!user) return { ok: false, error: t.auth.sessionExpired };

  const parsed = passwordChangeSchema.safeParse(raw);
  if (!parsed.success) {
    return { ok: false, error: t.errors.validation, fieldErrors: fieldErrors(parsed.error) };
  }

  const row = get<{ password_hash: string }>(`SELECT password_hash FROM users WHERE id = ?`, user.id);
  if (!row || !verifyPassword(parsed.data.current_password, row.password_hash)) {
    return { ok: false, error: t.account.wrongPassword };
  }
  run(`UPDATE users SET password_hash = ? WHERE id = ?`, hashPassword(parsed.data.new_password), user.id);
  return { ok: true, message: t.account.passwordChanged };
}

/** Used by the seller profile form to validate an entered website URL. */
export async function normalizeSellerWebsite(raw: string | null) {
  if (!raw) return null;
  const value = normalizeUrl(raw);
  return isSafeHttpUrl(value) ? value : null;
}

export async function deleteAccountSessions() {
  const user = await getCurrentUser();
  if (user) run(`DELETE FROM sessions WHERE user_id = ?`, user.id);
}
