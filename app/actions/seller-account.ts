"use server";

import { redirect } from "next/navigation";
import { getDb, get, newId, nowIso, run } from "@/lib/db";
import { getCurrentUser, getSellerForUser } from "@/lib/auth";
import { getSetting } from "@/lib/data/settings";
import { getShop } from "@/lib/i18n/shop";
import { normalizeLocale, localePath } from "@/lib/i18n/config";
import { fieldErrors, sellerApplySchema, type ActionState } from "@/lib/validation";
import { slugify } from "@/lib/utils";

function formObject(formData: FormData) {
  const entries: Record<string, string> = {};
  for (const [key, value] of formData.entries()) {
    if (typeof value === "string") entries[key] = value;
  }
  return entries;
}

export async function applySellerAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const raw = formObject(formData);
  const locale = normalizeLocale(raw.locale);
  const shop = getShop(locale);
  const user = await getCurrentUser();
  if (!user) return { ok: false, error: shop.common.forbidden };
  if (getSellerForUser(user.id)) return { ok: false, error: shop.sellerApply.alreadySeller };

  const parsed = sellerApplySchema.safeParse(raw);
  if (!parsed.success) {
    return { ok: false, error: shop.checkout.required, fieldErrors: fieldErrors(parsed.error) };
  }
  const data = parsed.data;
  const requiresApproval = getSetting("sellers_require_approval", "1") === "1";

  const base = slugify(data.business_name) || "seller";
  let slug = base;
  let attempt = 1;
  while (get<{ id: string }>(`SELECT id FROM seller_profiles WHERE slug = ?`, slug)) {
    attempt += 1;
    slug = `${base}-${attempt}`;
  }

  getDb().exec("BEGIN");
  try {
    run(
      `INSERT INTO seller_profiles (
         id, user_id, slug, business_name, seller_type, description, phone, region, city,
         approval_status, status, verification_status, is_demo, created_at, updated_at
       ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'active', 'unverified', 0, ?, ?)`,
      newId(),
      user.id,
      slug,
      data.business_name,
      data.seller_type,
      data.description ?? null,
      data.phone,
      data.region,
      data.city,
      requiresApproval ? "pending" : "approved",
      nowIso(),
      nowIso(),
    );
    if (user.role !== "admin") {
      run(`UPDATE users SET role = 'seller' WHERE id = ?`, user.id);
    }
    getDb().exec("COMMIT");
  } catch {
    getDb().exec("ROLLBACK");
    return { ok: false, error: shop.common.error };
  }

  redirect(`${localePath(locale, "/dashboard")}?applied=1`);
}
