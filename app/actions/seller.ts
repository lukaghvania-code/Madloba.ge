"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { get, getDb, newId, nowIso, run } from "@/lib/db";
import { actionUser, getSellerForUser, logAdminAction } from "@/lib/auth";
import { getDictionary } from "@/lib/i18n";
import { localePath, normalizeLocale } from "@/lib/i18n/config";
import { filesFrom, storeImage } from "@/lib/uploads";
import {
  fieldErrors,
  listingSchema,
  sellerProfileSchema,
  verificationSchema,
  type ActionState,
} from "@/lib/validation";
import { MAX_LISTING_IMAGES } from "@/lib/constants";
import { slugify } from "@/lib/utils";
import { getSetting } from "@/lib/data/settings";

function formObject(formData: FormData) {
  const entries: Record<string, string> = {};
  for (const [key, value] of formData.entries()) {
    if (typeof value === "string") entries[key] = value;
  }
  return entries;
}

function shortId() {
  return Math.random().toString(36).slice(2, 8);
}

async function currentSeller() {
  const user = await actionUser();
  if (!user) return null;
  const seller = getSellerForUser(user.id);
  if (!seller) return null;
  return { user, seller };
}

/* ------------------------------------------------------------------ */
/* Business profile                                                    */
/* ------------------------------------------------------------------ */

export async function saveSellerProfileAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const raw = formObject(formData);
  const locale = normalizeLocale(raw.locale);
  const t = getDictionary(locale);
  const ctx = await currentSeller();
  if (!ctx) return { ok: false, error: t.errors.forbidden };

  const parsed = sellerProfileSchema.safeParse(raw);
  if (!parsed.success) {
    return { ok: false, error: t.errors.validation, fieldErrors: fieldErrors(parsed.error) };
  }
  const data = parsed.data;

  const logoFile = filesFrom(formData, "logo")[0] ?? null;

  let logoId = ctx.seller.logo_image_id;
  if (logoFile) {
    const uploaded = await storeImage(logoFile);
    if (!uploaded.ok) return { ok: false, error: t.errors.uploadInvalid };
    logoId = uploaded.imageId;
  }

  run(
    `UPDATE seller_profiles SET
       business_name = ?, seller_type = ?, description = ?, legal_name = ?, tax_id = ?,
       logo_image_id = ?, phone = ?, region = ?, city = ?, address = ?,
       service_areas = ?, hours_json = ?, updated_at = ?
     WHERE id = ?`,
    data.business_name,
    data.seller_type,
    data.description,
    data.legal_name,
    data.tax_id,
    logoId,
    data.phone,
    data.region,
    data.city,
    data.address,
    data.service_areas,
    data.hours ? JSON.stringify({ text: data.hours }) : null,
    nowIso(),
    ctx.seller.id,
  );

  revalidatePath(`/${locale}/dashboard/profile`);
  return { ok: true, message: t.sellerDash.profileSaved };
}

/* ------------------------------------------------------------------ */
/* Listings                                                            */
/* ------------------------------------------------------------------ */

async function saveListing(formData: FormData, sellerId: string, listingId?: string) {
  const raw = formObject(formData);
  const locale = normalizeLocale(raw.locale);
  const t = getDictionary(locale);
  const parsed = listingSchema.safeParse(raw);
  if (!parsed.success) {
    return { ok: false as const, state: { ok: false, error: t.errors.validation, fieldErrors: fieldErrors(parsed.error) } };
  }
  const data = parsed.data;

  const category = get<{ id: string }>(`SELECT id FROM categories WHERE id = ?`, data.category_id);
  if (!category) {
    return { ok: false as const, state: { ok: false, error: t.errors.validation, fieldErrors: { category_id: "required" } } };
  }

  let attributes: { name: string; value: string }[] = [];
  if (raw.attributes) {
    try {
      const parsedAttributes = JSON.parse(raw.attributes) as unknown;
      if (Array.isArray(parsedAttributes)) {
        attributes = parsedAttributes
          .filter(
            (item): item is { name: string; value: string } =>
              typeof item === "object" &&
              item !== null &&
              typeof (item as { name?: unknown }).name === "string" &&
              typeof (item as { value?: unknown }).value === "string" &&
              (item as { name: string }).name.trim().length > 0,
          )
          .slice(0, 20)
          .map((item) => ({ name: item.name.trim().slice(0, 60), value: item.value.trim().slice(0, 120) }));
      }
    } catch {
      attributes = [];
    }
  }

  const translations: Record<string, { title: string; description: string }> = {};
  if (raw.title_en?.trim() && raw.description_en?.trim()) {
    translations.en = { title: raw.title_en.trim(), description: raw.description_en.trim() };
  }
  if (raw.title_ru?.trim() && raw.description_ru?.trim()) {
    translations.ru = { title: raw.title_ru.trim(), description: raw.description_ru.trim() };
  }

  const requireApproval = getSetting("listings_require_approval") === "1";
  const approval =
    get<{ approval_status: string }>(
      `SELECT approval_status FROM seller_profiles WHERE id = ?`,
      sellerId,
    )?.approval_status ?? "pending";
  const requestedStatus =
    data.status === "draft"
      ? "draft"
      : requireApproval || approval !== "approved"
        ? "pending"
        : "published";

  if (listingId) {
    const existing = get<{ id: string; seller_id: string; status: string; slug: string }>(
      `SELECT id, seller_id, status, slug FROM listings WHERE id = ?`,
      listingId,
    );
    if (!existing || existing.seller_id !== sellerId) {
      return { ok: false as const, state: { ok: false, error: t.errors.forbidden } };
    }

    run(
      `UPDATE listings SET
         category_id = ?, listing_type = ?, title = ?, description = ?, translations = ?,
         brand = ?, item_condition = ?, price = ?, price_max = ?, compare_at_price = ?,
         stock_quantity = ?, sku = ?, price_note = ?,
         availability = ?, region = ?, city = ?, status = ?, moderation_note = NULL, updated_at = ?
       WHERE id = ? AND seller_id = ?`,
      data.category_id,
      data.listing_type,
      data.title,
      data.description,
      Object.keys(translations).length ? JSON.stringify(translations) : null,
      data.brand,
      data.item_condition || null,
      data.price,
      data.price_max,
      data.compare_at_price,
      data.stock_quantity,
      data.sku,
      data.price_note,
      data.availability || null,
      data.region || null,
      data.city || null,
      requestedStatus,
      nowIso(),
      listingId,
      sellerId,
    );

    run(`DELETE FROM listing_attributes WHERE listing_id = ?`, listingId);
  } else {
    const base = slugify(data.title) || "listing";
    let slug = base;
    let attempt = 0;
    while (get<{ id: string }>(`SELECT id FROM listings WHERE slug = ?`, slug)) {
      attempt += 1;
      slug = `${base}-${shortId()}`;
      if (attempt > 3) break;
    }
    if (!slug || get<{ id: string }>(`SELECT id FROM listings WHERE slug = ?`, slug)) {
      slug = `${base}-${shortId()}`;
    }

    listingId = newId();
    run(
      `INSERT INTO listings (
         id, slug, seller_id, category_id, listing_type, title, description, translations,
         brand, item_condition, price, price_max, compare_at_price, stock_quantity, sku,
         currency, price_note, availability,
         region, city, status, published_at, created_at, updated_at
       ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'GEL', ?, ?, ?, ?, ?, ?, ?, ?)`,
      listingId,
      slug,
      sellerId,
      data.category_id,
      data.listing_type,
      data.title,
      data.description,
      Object.keys(translations).length ? JSON.stringify(translations) : null,
      data.brand,
      data.item_condition || null,
      data.price,
      data.price_max,
      data.compare_at_price,
      data.stock_quantity,
      data.sku,
      data.price_note,
      data.availability || null,
      data.region || null,
      data.city || null,
      requestedStatus,
      requestedStatus === "published" ? nowIso() : null,
      nowIso(),
      nowIso(),
    );
  }

  attributes.forEach((attribute, index) => {
    run(
      `INSERT INTO listing_attributes (id, listing_id, name, value, sort_order) VALUES (?, ?, ?, ?, ?)`,
      newId(),
      listingId!,
      attribute.name,
      attribute.value,
      index,
    );
  });

  // Images: new uploads are appended, existing ones can be removed.
  const existingImages = get<{ image_id: string }>(
    `SELECT image_id FROM listing_images WHERE listing_id = ? ORDER BY sort_order`,
    listingId,
  );
  void existingImages;

  const removed = formData.getAll("remove_image").filter((v): v is string => typeof v === "string");
  if (removed.length) {
    for (const imageId of removed) {
      run(`DELETE FROM listing_images WHERE listing_id = ? AND image_id = ?`, listingId, imageId);
    }
  }

  const uploads = filesFrom(formData, "images");
  const currentCount =
    get<{ c: number }>(`SELECT COUNT(*) AS c FROM listing_images WHERE listing_id = ?`, listingId)?.c ?? 0;
  const slots = Math.max(0, MAX_LISTING_IMAGES - currentCount);
  if (uploads.length > slots) {
    return { ok: false as const, state: { ok: false, error: t.errors.uploadTooMany } };
  }

  let order = currentCount;
  for (const file of uploads) {
    const uploaded = await storeImage(file);
    if (!uploaded.ok) {
      return { ok: false as const, state: { ok: false, error: t.errors.uploadInvalid } };
    }
    run(
      `INSERT INTO listing_images (id, listing_id, image_id, sort_order) VALUES (?, ?, ?, ?)`,
      newId(),
      listingId,
      uploaded.imageId,
      order,
    );
    order += 1;
  }

  revalidatePath(`/${locale}/dashboard/listings`);
  return { ok: true as const, state: { ok: true, message: t.sellerDash.updated } };
}

export async function createListingAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const raw = formObject(formData);
  const locale = normalizeLocale(raw.locale);
  const t = getDictionary(locale);
  const ctx = await currentSeller();
  if (!ctx) return { ok: false, error: t.errors.forbidden };

  const quota = get<{ c: number }>(
    `SELECT COUNT(*) AS c FROM listings WHERE seller_id = ? AND status != 'archived'`,
    ctx.seller.id,
  )?.c ?? 0;
  if (quota >= 200) return { ok: false, error: t.errors.listingLimit };

  const result = await saveListing(formData, ctx.seller.id);
  if (!result.ok) return result.state;

  redirect(`${localePath(locale, "/dashboard/listings")}?created=1`);
}

export async function updateListingAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const raw = formObject(formData);
  const locale = normalizeLocale(raw.locale);
  const t = getDictionary(locale);
  const ctx = await currentSeller();
  if (!ctx) return { ok: false, error: t.errors.forbidden };

  const listingId = String(formData.get("listing_id") ?? "");
  if (!listingId) return { ok: false, error: t.errors.notFound };

  const result = await saveListing(formData, ctx.seller.id, listingId);
  if (!result.ok) return result.state;

  redirect(`${localePath(locale, "/dashboard/listings")}?updated=1`);
}

export async function deleteListingAction(formData: FormData) {
  const locale = normalizeLocale(formData.get("locale"));
  const listingId = String(formData.get("listing_id") ?? "");
  const ctx = await currentSeller();
  if (!ctx || !listingId) redirect(localePath(locale, "/dashboard/listings"));

  const activeOrders = get<{ c: number }>(
    `SELECT COUNT(*) AS c FROM order_items oi
     JOIN seller_orders so ON so.id = oi.seller_order_id
     WHERE oi.listing_id = ? AND so.seller_id = ?
       AND so.status IN ('pending','confirmed','processing','shipped')`,
    listingId,
    ctx.seller.id,
  )?.c ?? 0;
  if (activeOrders > 0) {
    redirect(`${localePath(locale, "/dashboard/listings")}?error=active_orders`);
  }

  run(`DELETE FROM listings WHERE id = ? AND seller_id = ?`, listingId, ctx.seller.id);
  revalidatePath(`/${locale}/dashboard/listings`);
  redirect(`${localePath(locale, "/dashboard/listings")}?deleted=1`);
}

/* ------------------------------------------------------------------ */
/* Verification                                                        */
/* ------------------------------------------------------------------ */

export async function submitVerificationAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const raw = formObject(formData);
  const locale = normalizeLocale(raw.locale);
  const t = getDictionary(locale);
  const ctx = await currentSeller();
  if (!ctx) return { ok: false, error: t.errors.forbidden };

  const parsed = verificationSchema.safeParse(raw);
  if (!parsed.success) {
    return { ok: false, error: t.errors.validation, fieldErrors: fieldErrors(parsed.error) };
  }
  if (ctx.seller.verification_status === "verified") {
    return { ok: false, error: t.errors.forbidden };
  }

  getDb().exec("BEGIN");
  try {
    run(
      `INSERT INTO seller_verifications (id, seller_id, status, legal_name, tax_id, document_note, submitted_at)
       VALUES (?, ?, 'pending', ?, ?, ?, ?)`,
      newId(),
      ctx.seller.id,
      parsed.data.legal_name,
      parsed.data.tax_id,
      parsed.data.document_note ?? null,
      nowIso(),
    );
    run(
      `UPDATE seller_profiles SET verification_status = 'pending', legal_name = ?, tax_id = ?, updated_at = ? WHERE id = ?`,
      parsed.data.legal_name,
      parsed.data.tax_id,
      nowIso(),
      ctx.seller.id,
    );
    getDb().exec("COMMIT");
  } catch {
    getDb().exec("ROLLBACK");
    return { ok: false, error: t.errors.generic };
  }

  revalidatePath(`/${locale}/dashboard/verification`);
  return { ok: true, message: t.sellerDash.verificationSubmitted };
}

/* ------------------------------------------------------------------ */
/* Inquiries                                                           */
/* ------------------------------------------------------------------ */

export async function updateInquiryAction(formData: FormData) {
  const locale = normalizeLocale(formData.get("locale"));
  const inquiryId = String(formData.get("inquiry_id") ?? "");
  const status = String(formData.get("status") ?? "");
  const ctx = await currentSeller();
  if (!ctx || !inquiryId || !["read", "archived", "new"].includes(status)) {
    redirect(localePath(locale, "/dashboard/inquiries"));
  }

  run(
    `UPDATE inquiries SET status = ?, read_at = CASE WHEN ? = 'read' THEN ? ELSE read_at END
     WHERE id = ? AND seller_id = ?`,
    status,
    status,
    nowIso(),
    inquiryId,
    ctx!.seller.id,
  );
  revalidatePath(`/${locale}/dashboard/inquiries`);
  redirect(localePath(locale, "/dashboard/inquiries"));
}

export async function logSellerAction(action: string, entityType: string, entityId: string) {
  const user = await actionUser();
  if (!user) return;
  logAdminAction({
    actorId: user.id,
    actorEmail: user.email,
    action,
    entityType,
    entityId,
  });
}
