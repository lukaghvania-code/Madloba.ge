import "server-only";
import crypto from "node:crypto";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { get, run, newId, nowIso } from "@/lib/db";
import { SESSION_COOKIE, SESSION_TTL_DAYS } from "@/lib/constants";
import { localePath, normalizeLocale, type Locale } from "@/lib/i18n/config";

export type Role = "customer" | "seller" | "admin";

export type SessionUser = {
  id: string;
  email: string;
  full_name: string;
  phone: string | null;
  role: Role;
  status: "active" | "suspended";
  locale: Locale;
  contact_prefs: string;
  created_at: string;
};

export type SellerProfileRow = {
  id: string;
  user_id: string;
  slug: string;
  business_name: string;
  seller_type: string;
  description: string | null;
  legal_name: string | null;
  tax_id: string | null;
  logo_image_id: string | null;
  cover_image_id: string | null;
  phone: string | null;
  whatsapp: string | null;
  email: string | null;
  website: string | null;
  facebook: string | null;
  instagram: string | null;
  region: string | null;
  city: string | null;
  address: string | null;
  service_areas: string | null;
  hours_json: string | null;
  verification_status: "unverified" | "pending" | "verified" | "rejected";
  approval_status: "pending" | "approved" | "rejected";
  verified_at: string | null;
  status: "active" | "suspended";
  is_demo: number;
  profile_views: number;
  created_at: string;
  updated_at: string;
};

/* ------------------------------------------------------------------ */
/* Password hashing                                                    */
/* ------------------------------------------------------------------ */

const SCRYPT_N = 16384;
const SCRYPT_R = 8;
const SCRYPT_KEYLEN = 64;

export function hashPassword(password: string) {
  const salt = crypto.randomBytes(16).toString("hex");
  const hash = crypto
    .scryptSync(password, salt, SCRYPT_KEYLEN, { N: SCRYPT_N, r: SCRYPT_R, p: 1 })
    .toString("hex");
  return `scrypt$${salt}$${hash}`;
}

export function verifyPassword(password: string, stored: string) {
  const [scheme, salt, hash] = stored.split("$");
  if (scheme !== "scrypt" || !salt || !hash) return false;
  try {
    const candidate = crypto.scryptSync(password, salt, SCRYPT_KEYLEN, {
      N: SCRYPT_N,
      r: SCRYPT_R,
      p: 1,
    });
    const expected = Buffer.from(hash, "hex");
    return (
      candidate.length === expected.length && crypto.timingSafeEqual(candidate, expected)
    );
  } catch {
    return false;
  }
}

/* ------------------------------------------------------------------ */
/* Sessions                                                            */
/* ------------------------------------------------------------------ */

function sha256(value: string) {
  return crypto.createHash("sha256").update(value).digest("hex");
}

export async function requestFingerprint() {
  const h = await headers();
  const ip =
    h.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    h.get("x-real-ip") ||
    "0.0.0.0";
  const ua = h.get("user-agent") ?? "";
  return { ip, ua, ipHash: sha256(`${ip}:${process.env.APP_SALT ?? "bazari"}`) };
}

/** Creates a session row and writes the httpOnly cookie. Server actions only. */
export async function createSession(userId: string, remember = false) {
  const token = crypto.randomBytes(32).toString("base64url");
  const { ua, ipHash } = await requestFingerprint();
  const days = remember ? Math.max(SESSION_TTL_DAYS, 30) : 1;
  const expires = new Date(Date.now() + days * 24 * 60 * 60 * 1000);

  run(
    `INSERT INTO sessions (token_hash, user_id, user_agent, ip_hash, expires_at, created_at)
     VALUES (?, ?, ?, ?, ?, ?)`,
    sha256(token),
    userId,
    ua.slice(0, 250),
    ipHash,
    expires.toISOString(),
    nowIso(),
  );

  const store = await cookies();
  store.set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    // Without "remember me" the cookie ends with the browser session.
    ...(remember ? { expires } : {}),
  });
}

export async function destroySession() {
  const store = await cookies();
  const token = store.get(SESSION_COOKIE)?.value;
  if (token) {
    run(`DELETE FROM sessions WHERE token_hash = ?`, sha256(token));
  }
  store.delete(SESSION_COOKIE);
}

export async function getCurrentUser(): Promise<SessionUser | null> {
  const store = await cookies();
  const token = store.get(SESSION_COOKIE)?.value;
  if (!token) return null;

  const row = get<SessionUser & { expires_at: string }>(
    `SELECT u.id, u.email, u.full_name, u.phone, u.role, u.status, u.locale,
            u.contact_prefs, u.created_at, s.expires_at
     FROM sessions s
     JOIN users u ON u.id = s.user_id
     WHERE s.token_hash = ?`,
    sha256(token),
  );
  if (!row) return null;

  if (new Date(row.expires_at).getTime() < Date.now()) {
    run(`DELETE FROM sessions WHERE token_hash = ?`, sha256(token));
    return null;
  }
  if (row.status !== "active") return null;

  return {
    id: row.id,
    email: row.email,
    full_name: row.full_name,
    phone: row.phone,
    role: row.role,
    status: row.status,
    locale: row.locale,
    contact_prefs: row.contact_prefs,
    created_at: row.created_at,
  };
}

export async function requireUser(locale: string, nextPath = "/account") {
  const user = await getCurrentUser();
  if (!user) {
    redirect(`${localePath(locale, "/login")}?next=${encodeURIComponent(nextPath)}`);
  }
  return user;
}

export async function requireAdmin(locale: string) {
  const user = await getCurrentUser();
  if (!user || user.role !== "admin") {
    redirect(localePath(locale, "/login") + `?next=${encodeURIComponent("/admin")}`);
  }
  return user;
}

export function getSellerForUser(userId: string): SellerProfileRow | undefined {
  return get<SellerProfileRow>(
    `SELECT * FROM seller_profiles WHERE user_id = ?`,
    userId,
  );
}

/** Seller dashboard access: admins are allowed in, customers are redirected. */
export async function requireSeller(locale: string) {
  const user = await getCurrentUser();
  if (!user) {
    redirect(`${localePath(locale, "/login")}?next=${encodeURIComponent("/dashboard")}`);
  }
  const seller = getSellerForUser(user.id);
  if (!seller && user.role !== "admin") {
    redirect(localePath(locale, "/account/seller"));
  }
  return { user, seller };
}

/** Guard used by server actions: returns null instead of redirecting. */
export async function actionUser() {
  return getCurrentUser();
}

export function touchLastLogin(userId: string) {
  run(`UPDATE users SET last_login_at = ? WHERE id = ?`, nowIso(), userId);
}

export function logAdminAction(input: {
  actorId: string | null;
  actorEmail: string | null;
  action: string;
  entityType: string;
  entityId?: string | null;
  meta?: Record<string, unknown> | null;
}) {
  run(
    `INSERT INTO admin_activity_logs (id, actor_id, actor_email, action, entity_type, entity_id, meta, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    newId(),
    input.actorId,
    input.actorEmail,
    input.action,
    input.entityType,
    input.entityId ?? null,
    input.meta ? JSON.stringify(input.meta) : null,
    nowIso(),
  );
}

export function safeNextPath(value: string | null | undefined, locale: string) {
  if (!value) return localePath(locale, "/");
  if (!value.startsWith("/") || value.startsWith("//")) return localePath(locale, "/");
  return value;
}
