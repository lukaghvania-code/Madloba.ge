"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { get, getDb, newId, nowIso, run } from "@/lib/db";
import { getCurrentUser, logAdminAction } from "@/lib/auth";
import { localePath, normalizeLocale } from "@/lib/i18n/config";
import { getDictionary } from "@/lib/i18n";
import { filesFrom, storeImage } from "@/lib/uploads";
import { bannerSchema, adSchema, categorySchema, fieldErrors, type ActionState } from "@/lib/validation";
import { DEFAULT_SETTINGS } from "@/lib/constants";
import { pushNotification } from "@/lib/data/commerce";

async function adminGuard() {
  const user = await getCurrentUser();
  if (!user || user.role !== "admin") return null;
  return user;
}

function audit(
  actor: { id: string; email: string },
  action: string,
  entityType: string,
  entityId: string | null,
  meta?: Record<string, unknown>,
) {
  logAdminAction({
    actorId: actor.id,
    actorEmail: actor.email,
    action,
    entityType,
    entityId,
    meta: meta ?? null,
  });
}

/* ------------------------------------------------------------------ */
/* Listings                                                            */
/* ------------------------------------------------------------------ */

export async function moderateListingAction(formData: FormData) {
  const locale = normalizeLocale(formData.get("locale"));
  const admin = await adminGuard();
  if (!admin) redirect(localePath(locale, "/login"));

  const listingId = String(formData.get("listing_id") ?? "");
  const decision = String(formData.get("decision") ?? "");
  const note = String(formData.get("note") ?? "").slice(0, 500) || null;
  const listing = get<{ id: string; slug: string; status: string }>(
    `SELECT id, slug, status FROM listings WHERE id = ?`,
    listingId,
  );
  if (!listing) redirect(localePath(locale, "/admin/moderation"));

  if (decision === "approve") {
    run(
      `UPDATE listings SET status = 'published', moderation_note = ?, published_at = COALESCE(published_at, ?), updated_at = ? WHERE id = ?`,
      note,
      nowIso(),
      nowIso(),
      listing.id,
    );
    audit(admin, "listing.approved", "listing", listing.id, { note });
  } else if (decision === "reject") {
    run(
      `UPDATE listings SET status = 'rejected', moderation_note = ?, updated_at = ? WHERE id = ?`,
      note,
      nowIso(),
      listing.id,
    );
    audit(admin, "listing.rejected", "listing", listing.id, { note });
  } else if (decision === "archive") {
    run(`UPDATE listings SET status = 'archived', updated_at = ? WHERE id = ?`, nowIso(), listing.id);
    audit(admin, "listing.archived", "listing", listing.id);
  }

  revalidatePath(`/${locale}/admin/moderation`);
  revalidatePath(`/${locale}/admin/listings`);
  revalidatePath(`/${locale}/listing/${listing.slug}`);
  redirect(`${localePath(locale, "/admin/moderation")}?done=1`);
}

export async function toggleFeaturedAction(formData: FormData) {
  const locale = normalizeLocale(formData.get("locale"));
  const admin = await adminGuard();
  if (!admin) redirect(localePath(locale, "/login"));
  const listingId = String(formData.get("listing_id") ?? "");
  const listing = get<{ id: string; is_featured: number }>(
    `SELECT id, is_featured FROM listings WHERE id = ?`,
    listingId,
  );
  if (!listing) redirect(localePath(locale, "/admin/listings"));

  const next = listing.is_featured ? 0 : 1;
  getDb().exec("BEGIN");
  try {
    run(
      `UPDATE listings SET is_featured = ?, featured_until = ? WHERE id = ?`,
      next,
      next ? new Date(Date.now() + 30 * 86400000).toISOString() : null,
      listing.id,
    );
    if (next) {
      run(
        `INSERT INTO featured_listings (id, listing_id, starts_at, ends_at) VALUES (?, ?, ?, ?)
         ON CONFLICT(listing_id) DO UPDATE SET starts_at = excluded.starts_at, ends_at = excluded.ends_at`,
        newId(),
        listing.id,
        nowIso(),
        new Date(Date.now() + 30 * 86400000).toISOString(),
      );
    } else {
      run(`DELETE FROM featured_listings WHERE listing_id = ?`, listing.id);
    }
    getDb().exec("COMMIT");
  } catch {
    getDb().exec("ROLLBACK");
  }
  audit(admin, next ? "listing.featured" : "listing.unfeatured", "listing", listing.id);
  revalidatePath(`/${locale}/admin/listings`);
  redirect(localePath(locale, "/admin/listings"));
}

/* ------------------------------------------------------------------ */
/* Sellers & verification                                              */
/* ------------------------------------------------------------------ */

export async function reviewSellerAccountAction(formData: FormData) {
  const locale = normalizeLocale(formData.get("locale"));
  const admin = await adminGuard();
  if (!admin) redirect(localePath(locale, "/login"));

  const sellerId = String(formData.get("seller_id") ?? "");
  const decision = String(formData.get("decision") ?? "");
  const note = String(formData.get("note") ?? "").slice(0, 500) || null;
  const seller = get<{ id: string; user_id: string; approval_status: string; business_name: string }>(
    `SELECT id, user_id, approval_status, business_name FROM seller_profiles WHERE id = ?`,
    sellerId,
  );
  if (!seller || !["approve", "reject", "reset"].includes(decision)) {
    redirect(`${localePath(locale, "/admin/sellers")}?error=1`);
  }

  const approvalStatus = decision === "approve" ? "approved" : decision === "reject" ? "rejected" : "pending";
  run(
    `UPDATE seller_profiles SET approval_status = ?, status = CASE WHEN ? = 'approved' THEN 'active' ELSE status END,
       updated_at = ? WHERE id = ?`,
    approvalStatus,
    approvalStatus,
    nowIso(),
    seller.id,
  );

  if (decision === "approve") {
    pushNotification(seller.user_id, "seller_approved", {}, `/${locale}/dashboard`);
    // Products the seller prepared while awaiting approval become reviewable now.
    run(
      `UPDATE listings SET status = CASE WHEN status = 'draft' THEN 'draft' ELSE 'published' END,
         published_at = COALESCE(published_at, ?), updated_at = ?
       WHERE seller_id = ? AND status = 'pending'`,
      nowIso(),
      nowIso(),
      seller.id,
    );
  } else if (decision === "reject") {
    pushNotification(seller.user_id, "seller_rejected", {}, `/${locale}/account/seller`);
  }

  audit(admin, `seller.${decision}`, "seller", seller.id, { note });
  revalidatePath(`/${locale}/admin/sellers`);
  revalidatePath(`/${locale}/dashboard`);
  revalidatePath(`/${locale}/dashboard/listings`);
  revalidatePath("/", "layout");
  redirect(`${localePath(locale, "/admin/sellers")}?done=1`);
}

export async function reviewVerificationAction(formData: FormData) {
  const locale = normalizeLocale(formData.get("locale"));
  const admin = await adminGuard();
  if (!admin) redirect(localePath(locale, "/login"));

  const sellerId = String(formData.get("seller_id") ?? "");
  const decision = String(formData.get("decision") ?? "");
  const note = String(formData.get("note") ?? "").slice(0, 500) || null;
  const seller = get<{ id: string; slug: string }>(
    `SELECT id, slug FROM seller_profiles WHERE id = ?`,
    sellerId,
  );
  if (!seller) redirect(localePath(locale, "/admin/sellers"));

  const verification = get<{ id: string }>(
    `SELECT id FROM seller_verifications WHERE seller_id = ? AND status = 'pending'
     ORDER BY submitted_at DESC LIMIT 1`,
    seller.id,
  );

  getDb().exec("BEGIN");
  try {
    if (decision === "approve") {
      run(
        `UPDATE seller_profiles SET verification_status = 'verified', verified_at = ?, updated_at = ? WHERE id = ?`,
        nowIso(),
        nowIso(),
        seller.id,
      );
      run(
        `UPDATE seller_verifications SET status = 'approved', reviewed_by = ?, reviewed_at = ?, decision_note = ?
         WHERE id = ?`,
        admin.id,
        nowIso(),
        note,
        verification?.id ?? "",
      );
      audit(admin, "seller.verified", "seller", seller.id, { note });
    } else if (decision === "reject") {
      run(
        `UPDATE seller_profiles SET verification_status = 'rejected', verified_at = NULL, updated_at = ? WHERE id = ?`,
        nowIso(),
        seller.id,
      );
      run(
        `UPDATE seller_verifications SET status = 'rejected', reviewed_by = ?, reviewed_at = ?, decision_note = ?
         WHERE id = ?`,
        admin.id,
        nowIso(),
        note,
        verification?.id ?? "",
      );
      audit(admin, "seller.verification_rejected", "seller", seller.id, { note });
    } else if (decision === "revoke") {
      run(
        `UPDATE seller_profiles SET verification_status = 'unverified', verified_at = NULL, updated_at = ? WHERE id = ?`,
        nowIso(),
        seller.id,
      );
      audit(admin, "seller.verification_revoked", "seller", seller.id);
    }
    getDb().exec("COMMIT");
  } catch {
    getDb().exec("ROLLBACK");
  }

  revalidatePath(`/${locale}/admin/sellers`);
  revalidatePath(`/${locale}/s/${seller.slug}`);
  redirect(`${localePath(locale, "/admin/sellers")}?done=1`);
}

export async function toggleEntityStatusAction(formData: FormData) {
  const locale = normalizeLocale(formData.get("locale"));
  const admin = await adminGuard();
  if (!admin) redirect(localePath(locale, "/login"));

  const entity = String(formData.get("entity") ?? "");
  const id = String(formData.get("id") ?? "");
  const action = String(formData.get("action") ?? "");
  if (!id || !["suspend", "activate"].includes(action)) {
    redirect(localePath(locale, "/admin"));
  }
  const status = action === "suspend" ? "suspended" : "active";

  if (entity === "user") {
    if (id === admin.id) {
      redirect(`${localePath(locale, "/admin/users")}?error=self`);
    }
    const target = get<{ id: string; role: string }>(`SELECT id, role FROM users WHERE id = ?`, id);
    if (!target) redirect(localePath(locale, "/admin/users"));
    run(`UPDATE users SET status = ? WHERE id = ?`, status, id);
    if (status === "suspended") run(`DELETE FROM sessions WHERE user_id = ?`, id);
    if (target.role === "seller") {
      run(
        `UPDATE seller_profiles SET status = ? WHERE user_id = ?`,
        status,
        id,
      );
    }
    audit(admin, action === "suspend" ? "user.suspended" : "user.reactivated", "user", id);
    revalidatePath(`/${locale}/admin/users`);
    redirect(`${localePath(locale, "/admin/users")}?done=1`);
  }

  if (entity === "seller") {
    run(`UPDATE seller_profiles SET status = ?, updated_at = ? WHERE id = ?`, status, nowIso(), id);
    audit(admin, action === "suspend" ? "seller.suspended" : "seller.reactivated", "seller", id);
    revalidatePath(`/${locale}/admin/sellers`);
    redirect(`${localePath(locale, "/admin/sellers")}?done=1`);
  }

  redirect(localePath(locale, "/admin"));
}

export async function updateUserRoleAction(formData: FormData) {
  const locale = normalizeLocale(formData.get("locale"));
  const admin = await adminGuard();
  if (!admin) redirect(localePath(locale, "/login"));
  const id = String(formData.get("id") ?? "");
  const role = String(formData.get("role") ?? "");
  if (!["customer", "seller", "admin"].includes(role) || id === admin.id) {
    redirect(`${localePath(locale, "/admin/users")}?error=self`);
  }
  run(`UPDATE users SET role = ? WHERE id = ?`, role, id);
  audit(admin, "user.role_changed", "user", id, { role });
  revalidatePath(`/${locale}/admin/users`);
  redirect(`${localePath(locale, "/admin/users")}?done=1`);
}

/* ------------------------------------------------------------------ */
/* Reports & messages                                                  */
/* ------------------------------------------------------------------ */

export async function resolveReportAction(formData: FormData) {
  const locale = normalizeLocale(formData.get("locale"));
  const admin = await adminGuard();
  if (!admin) redirect(localePath(locale, "/login"));
  const reportId = String(formData.get("report_id") ?? "");
  const resolution = String(formData.get("resolution") ?? "");
  const unpublish = formData.get("unpublish") === "on";

  const report = get<{ id: string; listing_id: string }>(
    `SELECT id, listing_id FROM listing_reports WHERE id = ?`,
    reportId,
  );
  if (!report) redirect(localePath(locale, "/admin/reports"));

  const status = resolution === "dismiss" ? "dismissed" : "resolved";
  run(
    `UPDATE listing_reports SET status = ?, resolved_by = ?, resolved_at = ? WHERE id = ?`,
    status,
    admin.id,
    nowIso(),
    report.id,
  );
  if (unpublish) {
    run(`UPDATE listings SET status = 'rejected', updated_at = ? WHERE id = ?`, nowIso(), report.listing_id);
  }
  audit(admin, `report.${status}`, "report", report.id, { unpublish });
  revalidatePath(`/${locale}/admin/reports`);
  redirect(`${localePath(locale, "/admin/reports")}?done=1`);
}

export async function markMessageReadAction(formData: FormData) {
  const locale = normalizeLocale(formData.get("locale"));
  const admin = await adminGuard();
  if (!admin) redirect(localePath(locale, "/login"));
  const id = String(formData.get("message_id") ?? "");
  if (id) run(`UPDATE contact_messages SET status = 'read' WHERE id = ?`, id);
  revalidatePath(`/${locale}/admin/reports`);
  redirect(localePath(locale, "/admin/reports"));
}

/* ------------------------------------------------------------------ */
/* Categories                                                          */
/* ------------------------------------------------------------------ */

export async function saveCategoryAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const admin = await adminGuard();
  if (!admin) return { ok: false, error: "forbidden" };

  const raw: Record<string, string> = {};
  for (const [key, value] of formData.entries()) {
    if (typeof value === "string") raw[key] = value;
  }
  raw.is_active = formData.get("is_active") === "on" ? "true" : "false";

  const parsed = categorySchema.safeParse(raw);
  if (!parsed.success) {
    return { ok: false, error: "validation", fieldErrors: fieldErrors(parsed.error) };
  }
  const data = parsed.data;
  const existing = data.id
    ? get<{ id: string; parent_id: string | null }>(`SELECT id, parent_id FROM categories WHERE id = ?`, data.id)
    : undefined;

  if (existing && data.parent_id === existing.id) {
    return { ok: false, error: "validation" };
  }
  if (data.parent_id) {
    const parent = get<{ id: string }>(`SELECT id FROM categories WHERE id = ?`, data.parent_id);
    if (!parent) return { ok: false, error: "validation" };
  }
  const slugOwner = get<{ id: string }>(`SELECT id FROM categories WHERE slug = ?`, data.slug);
  if (slugOwner && slugOwner.id !== existing?.id) {
    return { ok: false, error: "slug_taken", fieldErrors: { slug: "slug_taken" } };
  }

  const id = existing?.id ?? newId();
  getDb().exec("BEGIN");
  try {
    if (existing) {
      run(
        `UPDATE categories SET slug = ?, parent_id = ?, icon = ?, sort_order = ?, is_active = ? WHERE id = ?`,
        data.slug,
        data.parent_id,
        data.icon,
        data.sort_order,
        data.is_active ? 1 : 0,
        id,
      );
    } else {
      run(
        `INSERT INTO categories (id, slug, parent_id, icon, sort_order, is_active, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
        id,
        data.slug,
        data.parent_id,
        data.icon,
        data.sort_order,
        data.is_active ? 1 : 0,
        nowIso(),
      );
    }
    for (const locale of ["ka", "en", "ru"] as const) {
      const name = data[`name_${locale}` as "name_ka" | "name_en" | "name_ru"];
      run(
        `INSERT INTO category_translations (category_id, locale, name) VALUES (?, ?, ?)
         ON CONFLICT(category_id, locale) DO UPDATE SET name = excluded.name`,
        id,
        locale,
        name,
      );
    }
    getDb().exec("COMMIT");
  } catch {
    getDb().exec("ROLLBACK");
    return { ok: false, error: "generic" };
  }

  audit(admin, existing ? "category.updated" : "category.created", "category", id, { slug: data.slug });
  revalidatePath(`/`, "layout");
  return { ok: true, message: "saved" };
}

export async function deleteCategoryAction(formData: FormData) {
  const locale = normalizeLocale(formData.get("locale"));
  const admin = await adminGuard();
  if (!admin) redirect(localePath(locale, "/login"));
  const id = String(formData.get("id") ?? "");

  const listings =
    get<{ c: number }>(`SELECT COUNT(*) AS c FROM listings WHERE category_id = ?`, id)?.c ?? 0;
  const children =
    get<{ c: number }>(`SELECT COUNT(*) AS c FROM categories WHERE parent_id = ?`, id)?.c ?? 0;
  if (listings > 0 || children > 0) {
    redirect(`${localePath(locale, "/admin/categories")}?error=in_use`);
  }
  run(`DELETE FROM categories WHERE id = ?`, id);
  audit(admin, "category.deleted", "category", id);
  revalidatePath(`/`, "layout");
  redirect(`${localePath(locale, "/admin/categories")}?done=1`);
}

/* ------------------------------------------------------------------ */
/* Banners & ads                                                       */
/* ------------------------------------------------------------------ */

export async function saveBannerAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const admin = await adminGuard();
  if (!admin) return { ok: false, error: "forbidden" };

  const raw: Record<string, string> = {};
  for (const [key, value] of formData.entries()) {
    if (typeof value === "string") raw[key] = value;
  }
  raw.is_active = formData.get("is_active") === "on" ? "true" : "false";
  const parsed = bannerSchema.safeParse(raw);
  if (!parsed.success) return { ok: false, error: "validation", fieldErrors: fieldErrors(parsed.error) };

  const data = parsed.data;
  const imageFile = filesFrom(formData, "image")[0] ?? null;
  let imageId: string | null = null;
  if (imageFile) {
    const uploaded = await storeImage(imageFile);
    if (!uploaded.ok) return { ok: false, error: "upload" };
    imageId = uploaded.imageId;
  }

  const id = data.id || newId();
  run(
    `INSERT INTO banners (id, title, subtitle, cta_label, image_id, href, placement, sort_order, is_active, is_demo, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 0, ?)
     ON CONFLICT(id) DO UPDATE SET title = excluded.title, subtitle = excluded.subtitle,
       cta_label = excluded.cta_label, href = excluded.href, placement = excluded.placement,
       sort_order = excluded.sort_order, is_active = excluded.is_active,
       image_id = COALESCE(excluded.image_id, banners.image_id)`,
    id,
    data.title,
    data.subtitle ?? null,
    data.cta_label ?? null,
    imageId,
    data.href ?? null,
    data.placement,
    data.sort_order,
    data.is_active ? 1 : 0,
    nowIso(),
  );
  audit(admin, "banner.saved", "banner", id);
  revalidatePath("/", "layout");
  return { ok: true, message: "saved" };
}

export async function deleteBannerAction(formData: FormData) {
  const locale = normalizeLocale(formData.get("locale"));
  const admin = await adminGuard();
  if (!admin) redirect(localePath(locale, "/login"));
  const id = String(formData.get("id") ?? "");
  run(`DELETE FROM banners WHERE id = ?`, id);
  audit(admin, "banner.deleted", "banner", id);
  revalidatePath("/", "layout");
  redirect(localePath(locale, "/admin/banners"));
}

export async function saveAdAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const admin = await adminGuard();
  if (!admin) return { ok: false, error: "forbidden" };
  const raw: Record<string, string> = {};
  for (const [key, value] of formData.entries()) {
    if (typeof value === "string") raw[key] = value;
  }
  raw.is_active = formData.get("is_active") === "on" ? "true" : "false";
  const parsed = adSchema.safeParse(raw);
  if (!parsed.success) return { ok: false, error: "validation", fieldErrors: fieldErrors(parsed.error) };
  const data = parsed.data;

  const imageFile = filesFrom(formData, "image")[0] ?? null;
  let imageId: string | null = null;
  if (imageFile) {
    const uploaded = await storeImage(imageFile);
    if (!uploaded.ok) return { ok: false, error: "upload" };
    imageId = uploaded.imageId;
  }

  const id = data.id || newId();
  run(
    `INSERT INTO advertisements (id, title, subtitle, image_id, href, placement, sort_order, is_active, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
     ON CONFLICT(id) DO UPDATE SET title = excluded.title, subtitle = excluded.subtitle,
       href = excluded.href, placement = excluded.placement, sort_order = excluded.sort_order,
       is_active = excluded.is_active, image_id = COALESCE(excluded.image_id, advertisements.image_id)`,
    id,
    data.title,
    data.subtitle ?? null,
    imageId,
    data.href ?? null,
    data.placement,
    data.sort_order,
    data.is_active ? 1 : 0,
    nowIso(),
  );
  audit(admin, "advertisement.saved", "advertisement", id);
  revalidatePath("/", "layout");
  return { ok: true, message: "saved" };
}

export async function deleteAdAction(formData: FormData) {
  const locale = normalizeLocale(formData.get("locale"));
  const admin = await adminGuard();
  if (!admin) redirect(localePath(locale, "/login"));
  const id = String(formData.get("id") ?? "");
  run(`DELETE FROM advertisements WHERE id = ?`, id);
  audit(admin, "advertisement.deleted", "advertisement", id);
  revalidatePath("/", "layout");
  redirect(localePath(locale, "/admin/ads"));
}

/* ------------------------------------------------------------------ */
/* Settings                                                            */
/* ------------------------------------------------------------------ */

export async function saveSettingsAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const locale = normalizeLocale(formData.get("locale"));
  const admin = await adminGuard();
  if (!admin) return { ok: false, error: "forbidden" };
  const t = getDictionary(locale);

  for (const key of Object.keys(DEFAULT_SETTINGS)) {
    if (key === "maintenance_message") continue;
    const value =
      ["reviews_enabled", "payments_enabled", "demo_mode", "listings_require_approval", "sellers_require_approval"].includes(key)
        ? formData.get(key) === "on"
          ? "1"
          : "0"
        : String(formData.get(key) ?? "").slice(0, 500);
    run(
      `INSERT INTO site_settings (key, value, updated_at) VALUES (?, ?, ?)
       ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at`,
      key,
      value,
      nowIso(),
    );
  }

  audit(admin, "settings.updated", "settings", null);
  revalidatePath("/", "layout");
  return { ok: true, message: t.admin.settingsSaved };
}
