"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { get } from "@/lib/db";
import { CART_COOKIE } from "@/lib/commerce";
import {
  findUserCart,
  getAddress,
  mergeGuestCart,
  placeOrder,
} from "@/lib/data/commerce";
import { getShop } from "@/lib/i18n/shop";
import { normalizeLocale } from "@/lib/i18n/config";
import { rateLimit } from "@/lib/rate-limit";
import { checkoutSchema, fieldErrors, type ActionState } from "@/lib/validation";

function formObject(formData: FormData) {
  const entries: Record<string, string> = {};
  for (const [key, value] of formData.entries()) {
    if (typeof value === "string") entries[key] = value;
  }
  return entries;
}

export async function placeOrderAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const raw = formObject(formData);
  const locale = normalizeLocale(raw.locale);
  const shop = getShop(locale);

  const user = await getCurrentUser();
  if (!user) return { ok: false, error: shop.checkout.loginRequired };

  const parsed = checkoutSchema.safeParse(raw);
  if (!parsed.success) {
    return { ok: false, error: shop.checkout.required, fieldErrors: fieldErrors(parsed.error) };
  }
  const data = parsed.data;

  const limit = rateLimit(`checkout:${user.id}`, 12, 10 * 60 * 1000);
  if (!limit.ok) return { ok: false, error: shop.common.error };

  // Adopt a guest cart if the shopper added items before signing in.
  const store = await cookies();
  const guestToken = store.get(CART_COOKIE)?.value;
  if (guestToken) {
    mergeGuestCart(user.id, guestToken);
    store.delete(CART_COOKIE);
  }

  const cartId = findUserCart(user.id);
  if (!cartId) return { ok: false, error: shop.checkout.emptyCart };

  let region = data.region ?? "";
  let city = data.city ?? "";
  let line1 = data.line1 ?? "";
  let line2 = data.line2 ?? null;
  let postal = data.postal_code ?? null;

  if (data.address_id) {
    const address = getAddress(user.id, data.address_id);
    if (!address) return { ok: false, error: shop.common.notFound };
    region = address.region;
    city = address.city;
    line1 = address.line1;
    line2 = address.line2;
    postal = address.postal_code;
  }

  if (data.delivery_method === "delivery" && (!region || !city || line1.trim().length < 5)) {
    return { ok: false, error: shop.checkout.required };
  }
  if (data.delivery_method === "pickup") {
    region = region || "tbilisi";
    city = city || "tbilisi";
    line1 = line1 || "pickup";
  }

  const result = placeOrder({
    cartId,
    buyerId: user.id,
    contactName: data.full_name,
    contactEmail: data.email,
    contactPhone: data.phone,
    region,
    city,
    line1,
    line2,
    postalCode: postal,
    deliveryMethod: data.delivery_method,
    paymentMethod: data.payment_method,
    note: data.note ?? null,
    saveAddress: data.save_address === "on" || data.save_address === "1",
    addressLabel: data.address_label ?? null,
  });

  if (!result.ok) {
    if (result.error === "stock") {
      return {
        ok: false,
        error: result.detail
          ? `${shop.checkout.stockChanged} (${result.detail})`
          : shop.checkout.stockChanged,
      };
    }
    if (result.error === "unavailable") {
      return { ok: false, error: shop.checkout.unavailable };
    }
    if (result.error === "empty") return { ok: false, error: shop.checkout.emptyCart };
    if (result.error === "payment") return { ok: false, error: shop.checkout.required };
    return { ok: false, error: shop.common.error };
  }

  redirect(`/${locale}/account/orders/${result.orderId}?placed=1`);
}

/** Used by the order "order again" button: copies past items back into the cart. */
export async function reorderAction(formData: FormData) {
  const locale = normalizeLocale(formData.get("locale"));
  const orderId = String(formData.get("order_id") ?? "");
  const user = await getCurrentUser();
  if (!user) redirect(`/${locale}/login?next=${encodeURIComponent(`/${locale}/account`)}`);

  const { all, newId, nowIso, run } = await import("@/lib/db");
  const items = all<{ listing_id: string | null; quantity: number }>(
    `SELECT oi.listing_id, oi.quantity FROM order_items oi
     JOIN orders o ON o.id = oi.order_id
     WHERE oi.order_id = ? AND o.buyer_id = ?`,
    orderId,
    user.id,
  );
  if (!items.length) redirect(`/${locale}/account/orders/${orderId}`);

  const cart = get<{ id: string }>(`SELECT id FROM carts WHERE user_id = ?`, user.id);
  const cartId = cart?.id ?? newId();
  if (!cart) {
    run(`INSERT INTO carts (id, user_id, created_at, updated_at) VALUES (?, ?, ?, ?)`, cartId, user.id, nowIso(), nowIso());
  }
  for (const item of items) {
    if (!item.listing_id) continue;
    const listing = get<{ stock_quantity: number; status: string }>(
      `SELECT stock_quantity, status FROM listings WHERE id = ?`,
      item.listing_id,
    );
    if (!listing || listing.status !== "published" || listing.stock_quantity <= 0) continue;
    const quantity = Math.min(item.quantity, listing.stock_quantity);
    const existing = get<{ id: string; quantity: number }>(
      `SELECT id, quantity FROM cart_items WHERE cart_id = ? AND listing_id = ?`,
      cartId,
      item.listing_id,
    );
    if (existing) {
      run(
        `UPDATE cart_items SET quantity = ?, updated_at = ? WHERE id = ?`,
        Math.min(20, existing.quantity + quantity),
        nowIso(),
        existing.id,
      );
    } else {
      run(
        `INSERT INTO cart_items (id, cart_id, listing_id, quantity, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?)`,
        newId(),
        cartId,
        item.listing_id,
        quantity,
        nowIso(),
        nowIso(),
      );
    }
  }
  redirect(`/${locale}/cart`);
}
