"use server";

import { revalidatePath } from "next/cache";
import { get, newId, nowIso, run } from "@/lib/db";
import { actionUser } from "@/lib/auth";
import { rateLimit } from "@/lib/rate-limit";
import { normalizeLocale } from "@/lib/i18n/config";
import { getDictionary } from "@/lib/i18n";
import {
  contactSchema,
  fieldErrors,
  inquirySchema,
  reportSchema,
  type ActionState,
} from "@/lib/validation";
import { headers } from "next/headers";

function formObject(formData: FormData) {
  const entries: Record<string, string> = {};
  for (const [key, value] of formData.entries()) {
    if (typeof value === "string") entries[key] = value;
  }
  return entries;
}

async function requestIp() {
  const h = await headers();
  return h.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "local";
}

export async function toggleFavoriteAction(listingId: string, locale: string) {
  const user = await actionUser();
  if (!user) {
    return { ok: false, error: "auth_required" as const };
  }
  const existing = get<{ x: number }>(
    `SELECT 1 AS x FROM favorites WHERE user_id = ? AND listing_id = ?`,
    user.id,
    listingId,
  );
  if (existing) {
    run(`DELETE FROM favorites WHERE user_id = ? AND listing_id = ?`, user.id, listingId);
  } else {
    run(
      `INSERT INTO favorites (user_id, listing_id, created_at) VALUES (?, ?, ?)`,
      user.id,
      listingId,
      nowIso(),
    );
  }
  revalidatePath(`/${normalizeLocale(locale)}/account`);
  return { ok: true, saved: !existing };
}

export async function followSellerAction(sellerId: string, locale: string) {
  const user = await actionUser();
  if (!user) return { ok: false, error: "auth_required" as const };
  const existing = get<{ x: number }>(
    `SELECT 1 AS x FROM seller_follows WHERE user_id = ? AND seller_id = ?`,
    user.id,
    sellerId,
  );
  if (existing) {
    run(`DELETE FROM seller_follows WHERE user_id = ? AND seller_id = ?`, user.id, sellerId);
  } else {
    run(
      `INSERT INTO seller_follows (user_id, seller_id, created_at) VALUES (?, ?, ?)`,
      user.id,
      sellerId,
      nowIso(),
    );
  }
  const sellerRow = get<{ slug: string }>(`SELECT slug FROM seller_profiles WHERE id = ?`, sellerId);
  revalidatePath(`/${normalizeLocale(locale)}/s/${sellerRow?.slug ?? sellerId}`);
  return { ok: true, following: !existing };
}

export async function submitInquiryAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const raw = formObject(formData);
  const locale = normalizeLocale(raw.locale);
  const t = getDictionary(locale);
  const parsed = inquirySchema.safeParse(raw);
  if (!parsed.success) {
    return { ok: false, error: t.errors.validation, fieldErrors: fieldErrors(parsed.error) };
  }

  const limit = rateLimit(`inquiry:${await requestIp()}`, 5, 60 * 60 * 1000);
  if (!limit.ok) return { ok: false, error: t.errors.rateLimited };

  const listing = get<{ id: string; seller_id: string; status: string; slug: string }>(
    `SELECT id, seller_id, status, slug FROM listings WHERE id = ?`,
    parsed.data.listing_id,
  );
  if (!listing || listing.status !== "published") {
    return { ok: false, error: t.errors.notFound };
  }

  const user = await actionUser();
  run(
    `INSERT INTO inquiries (id, listing_id, seller_id, from_name, from_email, from_user_id, from_phone, message, status, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'new', ?)`,
    newId(),
    listing.id,
    listing.seller_id,
    parsed.data.name,
    parsed.data.email,
    user?.id ?? null,
    parsed.data.phone,
    parsed.data.message,
    nowIso(),
  );
  run(`UPDATE listings SET inquiries_count = inquiries_count + 1 WHERE id = ?`, listing.id);
  run(
    `INSERT INTO referral_clicks (id, listing_id, seller_id, channel, visitor_hash, created_at)
     VALUES (?, ?, ?, 'inquiry', ?, ?)`,
    newId(),
    listing.id,
    listing.seller_id,
    null,
    nowIso(),
  );

  revalidatePath(`/${locale}/listing/${listing.slug}`);
  return { ok: true, message: t.listing.inquiryThanks };
}

export async function reportListingAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const raw = formObject(formData);
  const locale = normalizeLocale(raw.locale);
  const t = getDictionary(locale);
  const parsed = reportSchema.safeParse(raw);
  if (!parsed.success) {
    return { ok: false, error: t.errors.validation, fieldErrors: fieldErrors(parsed.error) };
  }
  const limit = rateLimit(`report:${await requestIp()}`, 8, 60 * 60 * 1000);
  if (!limit.ok) return { ok: false, error: t.errors.rateLimited };

  const listing = get<{ id: string; slug: string }>(
    `SELECT id, slug FROM listings WHERE id = ?`,
    parsed.data.listing_id,
  );
  if (!listing) return { ok: false, error: t.errors.notFound };

  const user = await actionUser();
  run(
    `INSERT INTO listing_reports (id, listing_id, reporter_user_id, reporter_email, reason, details, status, created_at)
     VALUES (?, ?, ?, ?, ?, ?, 'open', ?)`,
    newId(),
    listing.id,
    user?.id ?? null,
    parsed.data.email ?? user?.email ?? null,
    parsed.data.reason,
    parsed.data.details ?? null,
    nowIso(),
  );
  revalidatePath(`/${locale}/listing/${listing.slug}`);
  return { ok: true, message: t.listing.reportThanks };
}

export async function contactAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const raw = formObject(formData);
  const locale = normalizeLocale(raw.locale);
  const t = getDictionary(locale);
  const parsed = contactSchema.safeParse(raw);
  if (!parsed.success) {
    return { ok: false, error: t.errors.validation, fieldErrors: fieldErrors(parsed.error) };
  }
  const limit = rateLimit(`contact:${await requestIp()}`, 4, 60 * 60 * 1000);
  if (!limit.ok) return { ok: false, error: t.errors.rateLimited };

  run(
    `INSERT INTO contact_messages (id, name, email, subject, message, status, created_at)
     VALUES (?, ?, ?, ?, ?, 'new', ?)`,
    newId(),
    parsed.data.name,
    parsed.data.email,
    parsed.data.subject,
    parsed.data.message,
    nowIso(),
  );
  return { ok: true, message: t.pages.contactSent };
}
