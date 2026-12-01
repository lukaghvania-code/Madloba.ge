"use server";

import { cookies } from "next/headers";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { get, newId, nowIso, run } from "@/lib/db";
import { CART_COOKIE, CART_TTL_DAYS, MAX_CART_QUANTITY } from "@/lib/commerce";
import { findGuestCart, findUserCart, mergeGuestCart } from "@/lib/data/commerce";
import { getShop } from "@/lib/i18n/shop";
import { normalizeLocale } from "@/lib/i18n/config";
import type { ActionState } from "@/lib/validation";

function formObject(formData: FormData) {
  const entries: Record<string, string> = {};
  for (const [key, value] of formData.entries()) {
    if (typeof value === "string") entries[key] = value;
  }
  return entries;
}

/** Creates (or finds) the active cart and makes sure the guest cookie exists. */
async function ensureCart() {
  const user = await getCurrentUser();
  const store = await cookies();

  if (user) {
    const guest = store.get(CART_COOKIE)?.value;
    if (guest) {
      mergeGuestCart(user.id, guest);
      store.delete(CART_COOKIE);
    }
    const existing = findUserCart(user.id);
    if (existing) return existing;
    const id = newId();
    run(
      `INSERT INTO carts (id, user_id, created_at, updated_at) VALUES (?, ?, ?, ?)`,
      id,
      user.id,
      nowIso(),
      nowIso(),
    );
    return id;
  }

  const token = store.get(CART_COOKIE)?.value;
  if (token) {
    const existing = findGuestCart(token);
    if (existing) return existing;
  }
  const guestToken = token ?? crypto.randomUUID();
  const id = newId();
  run(
    `INSERT INTO carts (id, guest_token, created_at, updated_at) VALUES (?, ?, ?, ?)`,
    id,
    guestToken,
    nowIso(),
    nowIso(),
  );
  store.set(CART_COOKIE, guestToken, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: CART_TTL_DAYS * 24 * 60 * 60,
  });
  return id;
}

async function cartIdForCurrentVisitor() {
  const user = await getCurrentUser();
  if (user) return findUserCart(user.id);
  const store = await cookies();
  const token = store.get(CART_COOKIE)?.value;
  return token ? findGuestCart(token) : null;
}

function purchasableListing(listingId: string) {
  return get<{ id: string; stock_quantity: number; status: string; approval_status: string; seller_status: string }>(
    `SELECT l.id, l.stock_quantity, l.status, s.approval_status, s.status AS seller_status
     FROM listings l JOIN seller_profiles s ON s.id = l.seller_id
     WHERE l.id = ?`,
    listingId,
  );
}

async function addToCart(formData: FormData): Promise<ActionState> {
  const raw = formObject(formData);
  const locale = normalizeLocale(raw.locale);
  const shop = getShop(locale);
  const listingId = String(raw.listing_id ?? "");
  if (!listingId) return { ok: false, error: shop.common.notFound };

  const listing = purchasableListing(listingId);
  if (
    !listing ||
    listing.status !== "published" ||
    listing.seller_status !== "active" ||
    listing.approval_status !== "approved" ||
    listing.stock_quantity <= 0
  ) {
    return { ok: false, error: shop.product.unavailableNote };
  }

  const requested = Math.max(1, Math.min(MAX_CART_QUANTITY, Number(raw.quantity ?? 1) || 1));
  const cartId = await ensureCart();
  const existing = get<{ id: string; quantity: number }>(
    `SELECT id, quantity FROM cart_items WHERE cart_id = ? AND listing_id = ?`,
    cartId,
    listingId,
  );
  const max = Math.min(MAX_CART_QUANTITY, listing.stock_quantity);
  const quantity = Math.min(max, (existing?.quantity ?? 0) + requested);

  if (existing) {
    run(`UPDATE cart_items SET quantity = ?, updated_at = ? WHERE id = ?`, quantity, nowIso(), existing.id);
  } else {
    run(
      `INSERT INTO cart_items (id, cart_id, listing_id, quantity, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?)`,
      newId(),
      cartId,
      listingId,
      quantity,
      nowIso(),
      nowIso(),
    );
  }

  revalidatePath(`/${locale}/cart`);
  revalidatePath(`/${locale}`, "layout");
  return { ok: true, message: shop.product.added };
}

export async function addToCartAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  return addToCart(formData);
}

/** "Buy now" is the same cart mutation, then straight to checkout. */
export async function buyNowAction(formData: FormData) {
  const locale = normalizeLocale(formData.get("locale"));
  const result = await addToCart(formData);
  if (!result.ok) {
    const listingId = String(formData.get("listing_id") ?? "");
    redirect(`/${locale}/listing/${listingId}?cart=unavailable`);
  }
  redirect(`/${locale}/checkout`);
}

export async function updateCartItemAction(formData: FormData) {
  const locale = normalizeLocale(formData.get("locale"));
  const cartId = await cartIdForCurrentVisitor();
  const itemId = String(formData.get("item_id") ?? "");
  if (!cartId || !itemId) redirect(`/${locale}/cart`);

  const item = get<{ id: string; listing_id: string; quantity: number }>(
    `SELECT ci.id, ci.listing_id, ci.quantity
     FROM cart_items ci JOIN listings l ON l.id = ci.listing_id
     WHERE ci.id = ? AND ci.cart_id = ?`,
    itemId,
    cartId,
  );
  if (!item) redirect(`/${locale}/cart`);

  const delta = Number(formData.get("delta") ?? 0);
  const requested = Number(formData.get("quantity") ?? NaN);
  const stock =
    get<{ stock_quantity: number }>(`SELECT stock_quantity FROM listings WHERE id = ?`, item.listing_id)
      ?.stock_quantity ?? 0;
  const max = Math.min(MAX_CART_QUANTITY, Math.max(1, stock));

  let quantity = Number.isFinite(requested) ? requested : item.quantity + delta;
  quantity = Math.max(0, Math.min(max, Math.trunc(quantity)));

  if (quantity <= 0) {
    run(`DELETE FROM cart_items WHERE id = ? AND cart_id = ?`, itemId, cartId);
  } else {
    run(`UPDATE cart_items SET quantity = ?, updated_at = ? WHERE id = ? AND cart_id = ?`, quantity, nowIso(), itemId, cartId);
  }
  revalidatePath(`/${locale}/cart`);
  revalidatePath(`/${locale}`, "layout");
  redirect(`/${locale}/cart`);
}

export async function removeCartItemAction(formData: FormData) {
  const locale = normalizeLocale(formData.get("locale"));
  const cartId = await cartIdForCurrentVisitor();
  const itemId = String(formData.get("item_id") ?? "");
  if (cartId && itemId) {
    run(`DELETE FROM cart_items WHERE id = ? AND cart_id = ?`, itemId, cartId);
  }
  revalidatePath(`/${locale}/cart`);
  revalidatePath(`/${locale}`, "layout");
  redirect(`/${locale}/cart`);
}

export async function clearCartAction(formData: FormData) {
  const locale = normalizeLocale(formData.get("locale"));
  const cartId = await cartIdForCurrentVisitor();
  if (cartId) run(`DELETE FROM cart_items WHERE cart_id = ?`, cartId);
  revalidatePath(`/${locale}/cart`);
  revalidatePath(`/${locale}`, "layout");
  redirect(`/${locale}/cart`);
}
