import "server-only";
import { cookies } from "next/headers";
import { all, get, newId, nowIso, run, transaction } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import {
  CART_COOKIE,
  MAX_CART_QUANTITY,
  canSellerTransition,
  deriveOrderStatus,
  newOrderNumber,
  roundMoney,
  shippingFeeFor,
  type DeliveryMethod,
  type PaymentMethod,
} from "@/lib/commerce";
import { paymentOption } from "@/lib/payments";

/* ------------------------------------------------------------------ */
/* Types                                                               */
/* ------------------------------------------------------------------ */

export type CartLine = {
  id: string;
  quantity: number;
  listing_id: string;
  slug: string;
  title: string;
  price: number | null;
  compare_at_price: number | null;
  currency: string;
  stock_quantity: number;
  availability: string | null;
  listing_status: string;
  is_demo: number;
  image_id: string | null;
  seller_id: string;
  business_name: string;
  seller_slug: string;
  seller_status: string;
  approval_status: string;
};

export type CartGroup = {
  seller_id: string;
  business_name: string;
  lines: CartLine[];
  subtotal: number;
  shipping_fee: number;
  total: number;
};

export type CartSummary = {
  cartId: string | null;
  lines: CartLine[];
  groups: CartGroup[];
  subtotal: number;
  shipping_total: number;
  total: number;
  count: number;
  unavailable: CartLine[];
};

export type AddressRow = {
  id: string;
  user_id: string;
  label: string | null;
  recipient: string;
  phone: string;
  region: string;
  city: string;
  line1: string;
  line2: string | null;
  postal_code: string | null;
  is_default: number;
  created_at: string;
};

export type OrderRow = {
  id: string;
  order_number: string;
  buyer_id: string;
  status: string;
  payment_status: string;
  payment_method: string;
  delivery_method: string;
  currency: string;
  subtotal: number;
  shipping_total: number;
  total: number;
  contact_name: string;
  contact_email: string;
  contact_phone: string;
  shipping_region: string | null;
  shipping_city: string | null;
  shipping_line1: string | null;
  shipping_line2: string | null;
  shipping_postal: string | null;
  buyer_note: string | null;
  is_demo: number;
  placed_at: string;
  updated_at: string;
};

export type OrderListItem = OrderRow & {
  item_count: number;
  seller_count: number;
  image_id: string | null;
};

export type OrderItemRow = {
  id: string;
  order_id: string;
  seller_order_id: string;
  seller_id: string;
  listing_id: string | null;
  title: string;
  image_id: string | null;
  unit_price: number;
  quantity: number;
  line_total: number;
};

export type SellerOrderRow = {
  id: string;
  order_id: string;
  seller_id: string;
  status: string;
  subtotal: number;
  shipping_fee: number;
  total: number;
  seller_note: string | null;
  cancel_reason: string | null;
  accepted_at: string | null;
  shipped_at: string | null;
  delivered_at: string | null;
  cancelled_at: string | null;
  created_at: string;
  updated_at: string;
  business_name?: string;
  seller_slug?: string;
};

export type OrderEventRow = {
  id: string;
  order_id: string;
  seller_order_id: string | null;
  actor_id: string | null;
  actor_role: string;
  type: string;
  message: string | null;
  created_at: string;
};

export type PaymentRow = {
  id: string;
  order_id: string;
  provider: string;
  provider_ref: string | null;
  method: string;
  status: string;
  amount: number;
  currency: string;
  is_test: number;
  meta: string | null;
  created_at: string;
  updated_at: string;
};

export type SellerOrderListItem = SellerOrderRow & {
  order_number: string;
  placed_at: string;
  payment_status: string;
  payment_method: string;
  delivery_method: string;
  contact_name: string;
  shipping_city: string | null;
  item_count: number;
  unit_count: number;
};

export type NotificationRow = {
  id: string;
  user_id: string;
  type: string;
  params: string | null;
  href: string | null;
  read_at: string | null;
  created_at: string;
};

export type OrderDetail = OrderRow & {
  items: OrderItemRow[];
  seller_orders: (SellerOrderRow & { items: OrderItemRow[]; business_name: string; seller_slug: string })[];
  events: OrderEventRow[];
  payments: PaymentRow[];
  buyer_name: string;
  buyer_email: string;
};

/* ------------------------------------------------------------------ */
/* Cart helpers                                                        */
/* ------------------------------------------------------------------ */

function cartLines(cartId: string): CartLine[] {
  return all<CartLine>(
    `SELECT ci.id, ci.quantity,
            l.id AS listing_id, l.slug, l.title, l.price, l.compare_at_price, l.currency,
            l.stock_quantity, l.availability, l.status AS listing_status, l.is_demo,
            s.id AS seller_id, s.business_name, s.slug AS seller_slug,
            s.status AS seller_status, s.approval_status,
            (SELECT li.image_id FROM listing_images li WHERE li.listing_id = l.id
               ORDER BY li.sort_order, li.rowid LIMIT 1) AS image_id
     FROM cart_items ci
     JOIN listings l ON l.id = ci.listing_id
     JOIN seller_profiles s ON s.id = l.seller_id
     WHERE ci.cart_id = ?
     ORDER BY s.business_name, ci.created_at`,
    cartId,
  );
}

export function buildCartSummary(
  cartId: string | null,
  lines: CartLine[],
  deliveryMethod: DeliveryMethod = "delivery",
): CartSummary {
  const bySeller = new Map<string, CartGroup>();
  for (const line of lines) {
    const group = bySeller.get(line.seller_id) ?? {
      seller_id: line.seller_id,
      business_name: line.business_name,
      lines: [],
      subtotal: 0,
      shipping_fee: 0,
      total: 0,
    };
    group.lines.push(line);
    group.subtotal += (line.price ?? 0) * line.quantity;
    bySeller.set(line.seller_id, group);
  }

  const groups = [...bySeller.values()].map((group) => {
    const subtotal = roundMoney(group.subtotal);
    const shipping_fee = shippingFeeFor(subtotal, deliveryMethod);
    return {
      ...group,
      subtotal,
      shipping_fee,
      total: roundMoney(subtotal + shipping_fee),
      lines: group.lines.filter((line) => line.listing_status === "published"),
    };
  });

  const purchasable = groups.filter((group) => group.lines.length > 0);
  const unavailable = lines.filter(
    (line) =>
      line.listing_status !== "published" ||
      line.seller_status !== "active" ||
      line.approval_status !== "approved",
  );

  return {
    cartId,
    lines,
    groups: purchasable,
    subtotal: roundMoney(purchasable.reduce((sum, group) => sum + group.subtotal, 0)),
    shipping_total: roundMoney(purchasable.reduce((sum, group) => sum + group.shipping_fee, 0)),
    total: roundMoney(purchasable.reduce((sum, group) => sum + group.total, 0)),
    count: purchasable.reduce(
      (sum, group) => sum + group.lines.reduce((n, line) => n + line.quantity, 0),
      0,
    ),
    unavailable,
  };
}

export async function getCartContext() {
  const user = await getCurrentUser();
  const store = await cookies();
  const guestToken = store.get(CART_COOKIE)?.value ?? null;
  if (user) {
    const cart = get<{ id: string }>(`SELECT id FROM carts WHERE user_id = ?`, user.id);
    return { user, cartId: cart?.id ?? null, guestToken };
  }
  if (guestToken) {
    const cart = get<{ id: string }>(`SELECT id FROM carts WHERE guest_token = ?`, guestToken);
    return { user: null, cartId: cart?.id ?? null, guestToken };
  }
  return { user: null, cartId: null, guestToken: null };
}

export async function getCart(deliveryMethod: DeliveryMethod = "delivery"): Promise<CartSummary> {
  const { cartId } = await getCartContext();
  if (!cartId) return buildCartSummary(null, [], deliveryMethod);
  return buildCartSummary(cartId, cartLines(cartId), deliveryMethod);
}

export async function getCartCount() {
  const { cartId } = await getCartContext();
  if (!cartId) return 0;
  const row = get<{ c: number }>(
    `SELECT COALESCE(SUM(ci.quantity), 0) AS c
     FROM cart_items ci
     JOIN listings l ON l.id = ci.listing_id
     WHERE ci.cart_id = ? AND l.status = 'published'`,
    cartId,
  );
  return row?.c ?? 0;
}

export function findUserCart(userId: string) {
  return get<{ id: string }>(`SELECT id FROM carts WHERE user_id = ?`, userId)?.id ?? null;
}

export function findGuestCart(guestToken: string) {
  return get<{ id: string }>(`SELECT id FROM carts WHERE guest_token = ?`, guestToken)?.id ?? null;
}

/** Called before checkout: the authenticated checkout can adopt a guest cart. */
export function mergeGuestCart(userId: string, guestToken: string) {
  const guestCartId = findGuestCart(guestToken);
  if (!guestCartId) return;

  transaction(() => {
    let userCartId = findUserCart(userId);
    if (!userCartId) {
      userCartId = newId();
      run(
        `INSERT INTO carts (id, user_id, created_at, updated_at) VALUES (?, ?, ?, ?)`,
        userCartId,
        userId,
        nowIso(),
        nowIso(),
      );
    }
    const items = all<{ listing_id: string; quantity: number; stock_quantity: number }>(
      `SELECT ci.listing_id, ci.quantity, l.stock_quantity
       FROM cart_items ci JOIN listings l ON l.id = ci.listing_id
       WHERE ci.cart_id = ?`,
      guestCartId,
    );
    for (const item of items) {
      const existing = get<{ id: string; quantity: number }>(
        `SELECT id, quantity FROM cart_items WHERE cart_id = ? AND listing_id = ?`,
        userCartId,
        item.listing_id,
      );
      const max = Math.min(MAX_CART_QUANTITY, Math.max(1, item.stock_quantity));
      if (existing) {
        const quantity = Math.min(max, existing.quantity + item.quantity);
        run(`UPDATE cart_items SET quantity = ?, updated_at = ? WHERE id = ?`, quantity, nowIso(), existing.id);
      } else {
        run(
          `INSERT INTO cart_items (id, cart_id, listing_id, quantity, created_at, updated_at)
           VALUES (?, ?, ?, ?, ?, ?)`,
          newId(),
          userCartId,
          item.listing_id,
          Math.min(max, item.quantity),
          nowIso(),
          nowIso(),
        );
      }
    }
    run(`DELETE FROM carts WHERE id = ?`, guestCartId);
  });
}

/* ------------------------------------------------------------------ */
/* Addresses                                                           */
/* ------------------------------------------------------------------ */

export type AddressInput = {
  label?: string | null;
  recipient: string;
  phone: string;
  region: string;
  city: string;
  line1: string;
  line2?: string | null;
  postal_code?: string | null;
  is_default?: boolean;
};

export function listAddresses(userId: string) {
  return all<AddressRow>(
    `SELECT * FROM addresses WHERE user_id = ? ORDER BY is_default DESC, created_at DESC`,
    userId,
  );
}

export function getAddress(userId: string, id: string) {
  return get<AddressRow>(`SELECT * FROM addresses WHERE id = ? AND user_id = ?`, id, userId);
}

export function insertAddress(userId: string, input: AddressInput) {
  const count = get<{ c: number }>(`SELECT COUNT(*) AS c FROM addresses WHERE user_id = ?`, userId)?.c ?? 0;
  const makeDefault = input.is_default === true || count === 0;
  if (makeDefault) {
    run(`UPDATE addresses SET is_default = 0 WHERE user_id = ?`, userId);
  }
  const id = newId();
  run(
    `INSERT INTO addresses (id, user_id, label, recipient, phone, region, city, line1, line2, postal_code, is_default, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    id,
    userId,
    input.label ?? null,
    input.recipient,
    input.phone,
    input.region,
    input.city,
    input.line1,
    input.line2 ?? null,
    input.postal_code ?? null,
    makeDefault ? 1 : 0,
    nowIso(),
  );
  return id;
}

export function updateAddress(userId: string, id: string, input: AddressInput) {
  const existing = getAddress(userId, id);
  if (!existing) return false;
  if (input.is_default) {
    run(`UPDATE addresses SET is_default = 0 WHERE user_id = ?`, userId);
  }
  run(
    `UPDATE addresses SET label = ?, recipient = ?, phone = ?, region = ?, city = ?, line1 = ?,
       line2 = ?, postal_code = ?, is_default = ? WHERE id = ? AND user_id = ?`,
    input.label ?? null,
    input.recipient,
    input.phone,
    input.region,
    input.city,
    input.line1,
    input.line2 ?? null,
    input.postal_code ?? null,
    input.is_default ? 1 : existing.is_default,
    id,
    userId,
  );
  return true;
}

export function deleteAddress(userId: string, id: string) {
  const existing = getAddress(userId, id);
  if (!existing) return false;
  run(`DELETE FROM addresses WHERE id = ? AND user_id = ?`, id, userId);
  if (existing.is_default) {
    const next = get<{ id: string }>(
      `SELECT id FROM addresses WHERE user_id = ? ORDER BY created_at DESC LIMIT 1`,
      userId,
    );
    if (next) run(`UPDATE addresses SET is_default = 1 WHERE id = ?`, next.id);
  }
  return true;
}

export function setDefaultAddress(userId: string, id: string) {
  if (!getAddress(userId, id)) return false;
  transaction(() => {
    run(`UPDATE addresses SET is_default = 0 WHERE user_id = ?`, userId);
    run(`UPDATE addresses SET is_default = 1 WHERE id = ? AND user_id = ?`, id, userId);
  });
  return true;
}

/* ------------------------------------------------------------------ */
/* Checkout                                                            */
/* ------------------------------------------------------------------ */

export type PlaceOrderInput = {
  cartId: string;
  buyerId: string;
  contactName: string;
  contactEmail: string;
  contactPhone: string;
  region: string;
  city: string;
  line1: string;
  line2?: string | null;
  postalCode?: string | null;
  deliveryMethod: DeliveryMethod;
  paymentMethod: PaymentMethod;
  note?: string | null;
  saveAddress?: boolean;
  addressLabel?: string | null;
};

export type PlaceOrderResult =
  | { ok: true; orderId: string; orderNumber: string; sellerCount: number }
  | { ok: false; error: "empty" | "stock" | "unavailable" | "payment" | "generic"; detail?: string };

function uniqueOrderNumber() {
  for (let attempt = 0; attempt < 8; attempt += 1) {
    const candidate = newOrderNumber();
    if (!get<{ id: string }>(`SELECT id FROM orders WHERE order_number = ?`, candidate)) {
      return candidate;
    }
  }
  return `BZ-${Date.now().toString(36).toUpperCase()}`;
}

export function placeOrder(input: PlaceOrderInput): PlaceOrderResult {
  const method = paymentOption(input.paymentMethod);
  if (!method || !method.enabled) return { ok: false, error: "payment" };

  try {
    return transaction((): PlaceOrderResult => {
      const lines = cartLines(input.cartId);
      if (!lines.length) return { ok: false, error: "empty" };

      for (const line of lines) {
        if (
          line.listing_status !== "published" ||
          line.seller_status !== "active" ||
          line.approval_status !== "approved"
        ) {
          return { ok: false, error: "unavailable", detail: line.title };
        }
        if (line.price === null) {
          return { ok: false, error: "unavailable", detail: line.title };
        }
        if (line.stock_quantity < line.quantity) {
          return { ok: false, error: "stock", detail: line.title };
        }
      }

      // Group lines by seller so each seller receives a separate shipment record.
      const groups = new Map<string, CartLine[]>();
      for (const line of lines) {
        const bucket = groups.get(line.seller_id) ?? [];
        bucket.push(line);
        groups.set(line.seller_id, bucket);
      }

      const computed = [...groups.values()].map((groupLines) => {
        const subtotal = roundMoney(
          groupLines.reduce((sum, line) => sum + (line.price ?? 0) * line.quantity, 0),
        );
        const shipping = shippingFeeFor(subtotal, input.deliveryMethod);
        return { lines: groupLines, subtotal, shipping, total: roundMoney(subtotal + shipping) };
      });

      const subtotal = roundMoney(computed.reduce((sum, group) => sum + group.subtotal, 0));
      const shippingTotal = roundMoney(computed.reduce((sum, group) => sum + group.shipping, 0));
      const total = roundMoney(subtotal + shippingTotal);

      const orderId = newId();
      const orderNumber = uniqueOrderNumber();
      const placedAt = nowIso();

      run(
        `INSERT INTO orders (
           id, order_number, buyer_id, status, payment_status, payment_method, delivery_method,
           currency, subtotal, shipping_total, total, contact_name, contact_email, contact_phone,
           shipping_region, shipping_city, shipping_line1, shipping_line2, shipping_postal,
           buyer_note, is_demo, placed_at, updated_at
         ) VALUES (?, ?, ?, 'pending', ?, ?, ?, 'GEL', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, ?, ?)`,
        orderId,
        orderNumber,
        input.buyerId,
        method.initialPaymentStatus,
        method.id,
        input.deliveryMethod,
        subtotal,
        shippingTotal,
        total,
        input.contactName,
        input.contactEmail,
        input.contactPhone,
        input.region,
        input.city,
        input.line1,
        input.line2 ?? null,
        input.postalCode ?? null,
        input.note ?? null,
        placedAt,
        placedAt,
      );

      for (const group of computed) {
        const sellerOrderId = newId();
        run(
          `INSERT INTO seller_orders (id, order_id, seller_id, status, subtotal, shipping_fee, total, created_at, updated_at)
           VALUES (?, ?, ?, 'pending', ?, ?, ?, ?, ?)`,
          sellerOrderId,
          orderId,
          group.lines[0].seller_id,
          group.subtotal,
          group.shipping,
          group.total,
          placedAt,
          placedAt,
        );

        for (const line of group.lines) {
          // Conditional decrement is the concurrency guard: the row only changes
          // when enough stock is still available.
          const updated = run(
            `UPDATE listings SET stock_quantity = stock_quantity - ?, updated_at = ?
             WHERE id = ? AND stock_quantity >= ? AND status = 'published'`,
            line.quantity,
            placedAt,
            line.listing_id,
            line.quantity,
          );
          if (updated.changes !== 1) {
            // Rolling back happens in transaction(); surface which item failed.
            throw new Error(`STOCK:${line.title}`);
          }

          run(
            `INSERT INTO order_items (id, order_id, seller_order_id, seller_id, listing_id, title, image_id, unit_price, quantity, line_total, created_at)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            newId(),
            orderId,
            sellerOrderId,
            group.lines[0].seller_id,
            line.listing_id,
            line.title,
            line.image_id,
            line.price ?? 0,
            line.quantity,
            roundMoney((line.price ?? 0) * line.quantity),
            placedAt,
          );
        }

        run(
          `INSERT INTO order_events (id, order_id, seller_order_id, actor_id, actor_role, type, message, created_at)
           VALUES (?, ?, ?, ?, 'buyer', 'placed', ?, ?)`,
          newId(),
          orderId,
          sellerOrderId,
          input.buyerId,
          null,
          placedAt,
        );

        const sellerUserId = get<{ user_id: string }>(
          `SELECT user_id FROM seller_profiles WHERE id = ?`,
          group.lines[0].seller_id,
        )?.user_id;
        if (sellerUserId) {
          pushNotification(
            sellerUserId,
            "order_placed_seller",
            { order: orderNumber, total: group.total.toFixed(2) },
            `/dashboard/orders/${sellerOrderId}`,
          );
        }
      }

      run(
        `INSERT INTO payments (id, order_id, provider, method, status, amount, currency, is_test, meta, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, 'GEL', ?, ?, ?, ?)`,
        newId(),
        orderId,
        method.provider,
        method.id,
        method.initialPaymentStatus === "paid" ? "succeeded" : "pending",
        total,
        method.isTest ? 1 : 0,
        method.isTest ? JSON.stringify({ simulated: true, note: "Sandbox payment — no card charged" }) : null,
        placedAt,
        placedAt,
      );

      pushNotification(
        input.buyerId,
        "order_placed_buyer",
        { order: orderNumber, count: computed.length },
        `/account/orders/${orderId}`,
      );

      run(`DELETE FROM cart_items WHERE cart_id = ?`, input.cartId);
      run(`UPDATE carts SET updated_at = ? WHERE id = ?`, placedAt, input.cartId);

      if (input.saveAddress) {
        insertAddress(input.buyerId, {
          label: input.addressLabel ?? null,
          recipient: input.contactName,
          phone: input.contactPhone,
          region: input.region,
          city: input.city,
          line1: input.line1,
          line2: input.line2 ?? null,
          postal_code: input.postalCode ?? null,
          is_default: false,
        });
      }

      return { ok: true, orderId, orderNumber, sellerCount: computed.length };
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "";
    if (message.startsWith("STOCK:")) {
      return { ok: false, error: "stock", detail: message.slice("STOCK:".length) };
    }
    console.error("[checkout] order failed", error);
    return { ok: false, error: "generic" };
  }
}

/* ------------------------------------------------------------------ */
/* Orders: reads                                                       */
/* ------------------------------------------------------------------ */

const ORDER_COLUMNS = `o.id, o.order_number, o.buyer_id, o.status, o.payment_status,
  o.payment_method, o.delivery_method, o.currency, o.subtotal, o.shipping_total, o.total,
  o.contact_name, o.contact_email, o.contact_phone, o.shipping_region, o.shipping_city,
  o.shipping_line1, o.shipping_line2, o.shipping_postal, o.buyer_note, o.is_demo,
  o.placed_at, o.updated_at`;

export function getBuyerOrders(buyerId: string, limit = 40) {
  return all<OrderListItem>(
    `SELECT ${ORDER_COLUMNS},
       (SELECT COUNT(*) FROM order_items oi WHERE oi.order_id = o.id) AS item_count,
       (SELECT COUNT(*) FROM seller_orders so WHERE so.order_id = o.id) AS seller_count,
       (SELECT oi.image_id FROM order_items oi WHERE oi.order_id = o.id AND oi.image_id IS NOT NULL LIMIT 1) AS image_id
     FROM orders o WHERE o.buyer_id = ?
     ORDER BY o.placed_at DESC LIMIT ?`,
    buyerId,
    limit,
  );
}

export function getBuyerOrder(buyerId: string, orderId: string) {
  return get<OrderRow>(
    `SELECT ${ORDER_COLUMNS} FROM orders o WHERE o.id = ? AND o.buyer_id = ?`,
    orderId,
    buyerId,
  );
}

export function getOrderById(orderId: string) {
  return get<OrderRow>(`SELECT ${ORDER_COLUMNS} FROM orders o WHERE o.id = ?`, orderId);
}

export function getOrderByNumber(orderNumber: string) {
  return get<OrderRow>(`SELECT ${ORDER_COLUMNS} FROM orders o WHERE o.order_number = ?`, orderNumber);
}

export function getOrderItems(orderId: string) {
  return all<OrderItemRow>(
    `SELECT id, order_id, seller_order_id, seller_id, listing_id, title, image_id,
            unit_price, quantity, line_total
     FROM order_items WHERE order_id = ? ORDER BY created_at, rowid`,
    orderId,
  );
}

export function getOrderSellerGroups(orderId: string) {
  return all<SellerOrderRow & { business_name: string; seller_slug: string }>(
    `SELECT so.*, s.business_name, s.slug AS seller_slug
     FROM seller_orders so JOIN seller_profiles s ON s.id = so.seller_id
     WHERE so.order_id = ? ORDER BY so.created_at, so.rowid`,
    orderId,
  );
}

export function getOrderEvents(orderId: string) {
  return all<OrderEventRow>(
    `SELECT id, order_id, seller_order_id, actor_id, actor_role, type, message, created_at
     FROM order_events WHERE order_id = ? ORDER BY created_at, rowid`,
    orderId,
  );
}

export function getOrderPayments(orderId: string) {
  return all<PaymentRow>(`SELECT * FROM payments WHERE order_id = ? ORDER BY created_at DESC`, orderId);
}

export function getOrderDetail(orderId: string, viewer: { buyerId?: string; sellerId?: string; admin?: boolean }) {
  const order = getOrderById(orderId);
  if (!order) return null;
  if (!viewer.admin && viewer.buyerId && order.buyer_id !== viewer.buyerId && !viewer.sellerId) return null;

  const sellerOrders = getOrderSellerGroups(orderId);
  if (viewer.sellerId && !viewer.admin) {
    if (!sellerOrders.some((group) => group.seller_id === viewer.sellerId)) return null;
  }

  const items = getOrderItems(orderId);
  const events = getOrderEvents(orderId);
  const payments = getOrderPayments(orderId);
  const buyer = get<{ full_name: string; email: string }>(
    `SELECT full_name, email FROM users WHERE id = ?`,
    order.buyer_id,
  );

  return {
    ...order,
    buyer_name: buyer?.full_name ?? order.contact_name,
    buyer_email: buyer?.email ?? order.contact_email,
    items: viewer.sellerId && !viewer.admin ? items.filter((item) => item.seller_id === viewer.sellerId) : items,
    seller_orders: sellerOrders
      .filter((group) => !viewer.sellerId || viewer.admin || group.seller_id === viewer.sellerId)
      .map((group) => ({ ...group, items: items.filter((item) => item.seller_order_id === group.id) })),
    events: viewer.sellerId && !viewer.admin
      ? events.filter((event) => sellerOrders.some((group) => group.seller_id === viewer.sellerId && group.id === event.seller_order_id))
      : events,
    payments,
  } satisfies OrderDetail;
}

export function getSellerOrders(sellerId: string, status?: string, limit = 60) {
  const params: (string | number)[] = [sellerId];
  let filter = "";
  if (status && status !== "all") {
    filter = "AND so.status = ?";
    params.push(status);
  }
  params.push(limit);
  return all<SellerOrderListItem>(
    `SELECT so.*, o.order_number, o.placed_at, o.payment_status, o.payment_method, o.delivery_method,
            o.contact_name, o.shipping_city,
            (SELECT COUNT(*) FROM order_items oi WHERE oi.seller_order_id = so.id) AS item_count,
            (SELECT COALESCE(SUM(quantity), 0) FROM order_items oi WHERE oi.seller_order_id = so.id) AS unit_count
     FROM seller_orders so JOIN orders o ON o.id = so.order_id
     WHERE so.seller_id = ? ${filter}
     ORDER BY so.created_at DESC LIMIT ?`,
    ...params,
  );
}

export function getSellerOrder(sellerId: string, sellerOrderId: string) {
  const row = get<SellerOrderRow & {
    order_number: string;
    placed_at: string;
    payment_status: string;
    payment_method: string;
    delivery_method: string;
    contact_name: string;
    contact_email: string;
    contact_phone: string;
    shipping_region: string | null;
    shipping_city: string | null;
    shipping_line1: string | null;
    shipping_line2: string | null;
    shipping_postal: string | null;
    buyer_note: string | null;
    order_status: string;
    business_name: string;
  }>(
    `SELECT so.*, o.order_number, o.placed_at, o.payment_status, o.payment_method, o.delivery_method,
            o.contact_name, o.contact_email, o.contact_phone, o.shipping_region, o.shipping_city,
            o.shipping_line1, o.shipping_line2, o.shipping_postal, o.buyer_note, o.status AS order_status,
            s.business_name
     FROM seller_orders so
     JOIN orders o ON o.id = so.order_id
     JOIN seller_profiles s ON s.id = so.seller_id
     WHERE so.id = ? AND so.seller_id = ?`,
    sellerOrderId,
    sellerId,
  );
  if (!row) return null;
  const items = all<OrderItemRow>(
    `SELECT id, order_id, seller_order_id, seller_id, listing_id, title, image_id,
            unit_price, quantity, line_total
     FROM order_items WHERE seller_order_id = ? ORDER BY created_at, rowid`,
    sellerOrderId,
  );
  const events = all<OrderEventRow>(
    `SELECT id, order_id, seller_order_id, actor_id, actor_role, type, message, created_at
     FROM order_events WHERE seller_order_id = ? ORDER BY created_at, rowid`,
    sellerOrderId,
  );
  return { ...row, items, events };
}

/* ------------------------------------------------------------------ */
/* Orders: writes                                                      */
/* ------------------------------------------------------------------ */

export function syncOrderStatus(orderId: string, actorRole = "system") {
  const rows = all<{ status: string }>(`SELECT status FROM seller_orders WHERE order_id = ?`, orderId);
  if (!rows.length) return;
  const status = deriveOrderStatus(rows.map((row) => row.status));
  run(`UPDATE orders SET status = ?, updated_at = ? WHERE id = ?`, status, nowIso(), orderId);
  const order = get<OrderRow>(`SELECT * FROM orders WHERE id = ?`, orderId);
  if (status === "delivered" && order && order.payment_method === "cod" && order.payment_status === "unpaid") {
    run(`UPDATE orders SET payment_status = 'paid', updated_at = ? WHERE id = ?`, nowIso(), orderId);
    run(
      `UPDATE payments SET status = 'succeeded', updated_at = ?
       WHERE order_id = ? AND method = 'cod' AND status = 'pending'`,
      nowIso(),
      orderId,
    );
  }
  void actorRole;
  return status;
}

function restockSellerOrder(sellerOrderId: string) {
  const items = all<{ listing_id: string | null; quantity: number }>(
    `SELECT listing_id, quantity FROM order_items WHERE seller_order_id = ?`,
    sellerOrderId,
  );
  for (const item of items) {
    if (item.listing_id) {
      run(
        `UPDATE listings SET stock_quantity = stock_quantity + ?, updated_at = ? WHERE id = ?`,
        item.quantity,
        nowIso(),
        item.listing_id,
      );
    }
  }
}

export function updateSellerOrderStatus(input: {
  sellerId: string;
  sellerOrderId: string;
  next: string;
  note?: string | null;
  actorId: string;
  actorRole?: "seller" | "admin";
}) {
  const sellerOrder = get<SellerOrderRow & { order_number: string; buyer_id: string }>(
    `SELECT so.*, o.order_number, o.buyer_id
     FROM seller_orders so JOIN orders o ON o.id = so.order_id
     WHERE so.id = ? AND so.seller_id = ?`,
    input.sellerOrderId,
    input.sellerId,
  );
  if (!sellerOrder) return { ok: false as const, error: "not_found" as const };
  if (!canSellerTransition(sellerOrder.status, input.next)) {
    return { ok: false as const, error: "transition" as const };
  }

  try {
    transaction(() => {
      const now = nowIso();
      const cancellable = sellerOrder.status === "pending" || sellerOrder.status === "confirmed";
      if (input.next === "cancelled") {
        if (!cancellable) throw new Error("NOT_CANCELLABLE");
        restockSellerOrder(input.sellerOrderId);
        run(
          `UPDATE seller_orders SET status = 'cancelled', cancel_reason = ?, cancelled_at = ?, seller_note = ?, updated_at = ?
           WHERE id = ?`,
          input.note ?? null,
          now,
          input.note ?? sellerOrder.seller_note,
          now,
          input.sellerOrderId,
        );
      } else if (input.next === "delivered") {
        run(
          `UPDATE seller_orders SET status = 'delivered', delivered_at = ?, seller_note = COALESCE(?, seller_note), updated_at = ?
           WHERE id = ?`,
          now,
          input.note ?? null,
          now,
          input.sellerOrderId,
        );
      } else if (input.next === "shipped") {
        run(
          `UPDATE seller_orders SET status = 'shipped', shipped_at = ?, seller_note = COALESCE(?, seller_note), updated_at = ?
           WHERE id = ?`,
          now,
          input.note ?? null,
          now,
          input.sellerOrderId,
        );
      } else {
        run(
          `UPDATE seller_orders SET status = ?, accepted_at = CASE WHEN ? = 'confirmed' THEN ? ELSE accepted_at END,
             seller_note = COALESCE(?, seller_note), updated_at = ? WHERE id = ?`,
          input.next,
          input.next,
          now,
          input.note ?? null,
          now,
          input.sellerOrderId,
        );
      }

      run(
        `INSERT INTO order_events (id, order_id, seller_order_id, actor_id, actor_role, type, message, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        newId(),
        sellerOrder.order_id,
        input.sellerOrderId,
        input.actorId,
        input.actorRole ?? "seller",
        input.next,
        input.note ?? null,
        now,
      );

      syncOrderStatus(sellerOrder.order_id, input.actorRole ?? "seller");

      pushNotification(
        sellerOrder.buyer_id,
        "order_status",
        { order: sellerOrder.order_number, status: input.next },
        `/account/orders/${sellerOrder.order_id}`,
      );
    });
  } catch (error) {
    if (error instanceof Error && error.message === "NOT_CANCELLABLE") {
      return { ok: false as const, error: "transition" as const };
    }
    console.error("[order] transition failed", error);
    return { ok: false as const, error: "generic" as const };
  }

  return { ok: true as const };
}

export function canBuyerCancel(orderId: string, buyerId: string) {
  const order = get<OrderRow>(`SELECT * FROM orders WHERE id = ? AND buyer_id = ?`, orderId, buyerId);
  if (!order || !["pending", "confirmed"].includes(order.status)) return false;
  const groups = all<{ status: string }>(`SELECT status FROM seller_orders WHERE order_id = ?`, orderId);
  return groups.length > 0 && groups.every((group) => group.status === "pending" || group.status === "confirmed");
}

export function cancelBuyerOrder(input: { buyerId: string; orderId: string; reason?: string | null }) {
  if (!canBuyerCancel(input.orderId, input.buyerId)) {
    return { ok: false as const, error: "not_allowed" as const };
  }
  const order = get<OrderRow>(`SELECT * FROM orders WHERE id = ?`, input.orderId)!;

  transaction(() => {
    const now = nowIso();
    const groups = all<{ id: string; seller_id: string }>(
      `SELECT id, seller_id FROM seller_orders WHERE order_id = ?`,
      input.orderId,
    );
    for (const group of groups) {
      restockSellerOrder(group.id);
      run(
        `UPDATE seller_orders SET status = 'cancelled', cancel_reason = ?, cancelled_at = ?, updated_at = ? WHERE id = ?`,
        input.reason ?? null,
        now,
        now,
        group.id,
      );
      run(
        `INSERT INTO order_events (id, order_id, seller_order_id, actor_id, actor_role, type, message, created_at)
         VALUES (?, ?, ?, ?, 'buyer', 'cancelled', ?, ?)`,
        newId(),
        input.orderId,
        group.id,
        input.buyerId,
        input.reason ?? null,
        now,
      );
      const sellerUserId = get<{ user_id: string }>(
        `SELECT user_id FROM seller_profiles WHERE id = ?`,
        group.seller_id,
      )?.user_id;
      if (sellerUserId) {
        pushNotification(
          sellerUserId,
          "order_status",
          { order: order.order_number, status: "cancelled" },
          `/dashboard/orders/${group.id}`,
        );
      }
    }
    run(`UPDATE orders SET status = 'cancelled', updated_at = ? WHERE id = ?`, now, input.orderId);
    run(
      `UPDATE payments SET status = 'cancelled', updated_at = ? WHERE order_id = ? AND status = 'pending'`,
      now,
      input.orderId,
    );
  });

  return { ok: true as const };
}

/* ------------------------------------------------------------------ */
/* Admin commerce reporting                                            */
/* ------------------------------------------------------------------ */

export function getCommerceOverview() {
  const orders = get<{ c: number }>(`SELECT COUNT(*) AS c FROM orders`)?.c ?? 0;
  const pending = get<{ c: number }>(
    `SELECT COUNT(*) AS c FROM seller_orders WHERE status = 'pending'`,
  )?.c ?? 0;
  const revenue =
    get<{ s: number }>(
      `SELECT COALESCE(SUM(total), 0) AS s FROM orders WHERE status NOT IN ('cancelled','refunded')`,
    )?.s ?? 0;
  const deliveredRevenue =
    get<{ s: number }>(
      `SELECT COALESCE(SUM(total), 0) AS s FROM orders WHERE status = 'delivered'`,
    )?.s ?? 0;
  const pendingSellers =
    get<{ c: number }>(
      `SELECT COUNT(*) AS c FROM seller_profiles WHERE approval_status = 'pending'`,
    )?.c ?? 0;
  const awaitingPayment =
    get<{ c: number }>(`SELECT COUNT(*) AS c FROM orders WHERE payment_status = 'awaiting_payment'`)?.c ?? 0;
  return { orders, pending, revenue, deliveredRevenue, pendingSellers, awaitingPayment };
}

export function listAdminOrders(filters: { status?: string; payment?: string; q?: string } = {}) {
  const where: string[] = ["1 = 1"];
  const params: (string | number)[] = [];
  if (filters.status && filters.status !== "all") {
    where.push("o.status = ?");
    params.push(filters.status);
  }
  if (filters.payment && filters.payment !== "all") {
    where.push("o.payment_status = ?");
    params.push(filters.payment);
  }
  if (filters.q) {
    where.push("(lower(o.order_number) LIKE ? OR lower(o.contact_email) LIKE ? OR lower(o.contact_name) LIKE ?)");
    const like = `%${filters.q.toLowerCase()}%`;
    params.push(like, like, like);
  }
  return all<OrderListItem & { seller_count: number }>(
    `SELECT ${ORDER_COLUMNS},
       (SELECT COUNT(*) FROM order_items oi WHERE oi.order_id = o.id) AS item_count,
       (SELECT COUNT(*) FROM seller_orders so WHERE so.order_id = o.id) AS seller_count,
       (SELECT oi.image_id FROM order_items oi WHERE oi.order_id = o.id AND oi.image_id IS NOT NULL LIMIT 1) AS image_id
     FROM orders o WHERE ${where.join(" AND ")}
     ORDER BY o.placed_at DESC LIMIT 100`,
    ...params,
  );
}

export function listPayments() {
  return all<PaymentRow & { order_number: string; buyer_name: string }>(
    `SELECT p.*, o.order_number, u.full_name AS buyer_name
     FROM payments p JOIN orders o ON o.id = p.order_id JOIN users u ON u.id = o.buyer_id
     ORDER BY p.created_at DESC LIMIT 100`,
  );
}

export function markPaymentStatus(input: {
  paymentId: string;
  status: "succeeded" | "refunded";
  actorId: string;
  actorEmail: string;
}) {
  const payment = get<PaymentRow>(`SELECT * FROM payments WHERE id = ?`, input.paymentId);
  if (!payment) return { ok: false as const };
  transaction(() => {
    const now = nowIso();
    run(`UPDATE payments SET status = ?, updated_at = ? WHERE id = ?`, input.status, now, input.paymentId);
    if (input.status === "refunded") {
      run(`UPDATE orders SET payment_status = 'refunded', updated_at = ? WHERE id = ?`, now, payment.order_id);
    } else {
      run(`UPDATE orders SET payment_status = 'paid', updated_at = ? WHERE id = ?`, now, payment.order_id);
    }
    run(
      `INSERT INTO admin_activity_logs (id, actor_id, actor_email, action, entity_type, entity_id, meta, created_at)
       VALUES (?, ?, ?, ?, 'payment', ?, ?, ?)`,
      newId(),
      input.actorId,
      input.actorEmail,
      `payment_${input.status}`,
      input.paymentId,
      JSON.stringify({ order_id: payment.order_id, amount: payment.amount }),
      now,
    );
  });
  return { ok: true as const };
}

/* ------------------------------------------------------------------ */
/* Seller reporting                                                    */
/* ------------------------------------------------------------------ */

export function getSellerCommerceStats(sellerId: string) {
  const row = get<{
    orders: number;
    pending: number;
    revenue: number;
    delivered_revenue: number;
    units: number;
  }>(
    `SELECT
       (SELECT COUNT(DISTINCT so.order_id) FROM seller_orders so WHERE so.seller_id = ?) AS orders,
       (SELECT COUNT(*) FROM seller_orders so WHERE so.seller_id = ? AND so.status = 'pending') AS pending,
       (SELECT COALESCE(SUM(so.total), 0) FROM seller_orders so
          WHERE so.seller_id = ? AND so.status NOT IN ('cancelled','refunded')) AS revenue,
       (SELECT COALESCE(SUM(so.total), 0) FROM seller_orders so
          WHERE so.seller_id = ? AND so.status = 'delivered') AS delivered_revenue,
       (SELECT COALESCE(SUM(oi.quantity), 0) FROM order_items oi
          JOIN seller_orders so ON so.id = oi.seller_order_id
          WHERE so.seller_id = ? AND so.status NOT IN ('cancelled','refunded')) AS units`,
    sellerId,
    sellerId,
    sellerId,
    sellerId,
    sellerId,
  );
  const last30 =
    get<{ s: number }>(
      `SELECT COALESCE(SUM(so.total), 0) AS s FROM seller_orders so
       WHERE so.seller_id = ? AND so.status NOT IN ('cancelled','refunded')
         AND so.created_at >= strftime('%Y-%m-%dT%H:%M:%fZ','now','-30 days')`,
      sellerId,
    )?.s ?? 0;
  const published =
    get<{ c: number }>(
      `SELECT COUNT(*) AS c FROM listings WHERE seller_id = ? AND status = 'published'`,
      sellerId,
    )?.c ?? 0;
  const pendingProducts =
    get<{ c: number }>(
      `SELECT COUNT(*) AS c FROM listings WHERE seller_id = ? AND status = 'pending'`,
      sellerId,
    )?.c ?? 0;
  const lowStock =
    get<{ c: number }>(
      `SELECT COUNT(*) AS c FROM listings WHERE seller_id = ? AND status = 'published'
         AND stock_quantity > 0 AND stock_quantity <= 5`,
      sellerId,
    )?.c ?? 0;
  const outOfStock =
    get<{ c: number }>(
      `SELECT COUNT(*) AS c FROM listings WHERE seller_id = ? AND status = 'published' AND stock_quantity = 0`,
      sellerId,
    )?.c ?? 0;
  return {
    orders: row?.orders ?? 0,
    pending: row?.pending ?? 0,
    revenue: roundMoney(row?.revenue ?? 0),
    deliveredRevenue: roundMoney(row?.delivered_revenue ?? 0),
    units: row?.units ?? 0,
    last30: roundMoney(last30),
    published,
    pendingProducts,
    lowStock,
    outOfStock,
  };
}

export function getSellerProductPerformance(sellerId: string, limit = 8) {
  return all<{
    id: string;
    title: string;
    slug: string;
    stock_quantity: number;
    status: string;
    units: number;
    revenue: number;
    views_count: number;
  }>(
    `SELECT l.id, l.title, l.slug, l.stock_quantity, l.status, l.views_count,
            COALESCE((SELECT SUM(oi.quantity) FROM order_items oi
                        JOIN seller_orders so ON so.id = oi.seller_order_id
                        WHERE oi.listing_id = l.id AND so.status NOT IN ('cancelled','refunded')), 0) AS units,
            COALESCE((SELECT SUM(oi.line_total) FROM order_items oi
                        JOIN seller_orders so ON so.id = oi.seller_order_id
                        WHERE oi.listing_id = l.id AND so.status NOT IN ('cancelled','refunded')), 0) AS revenue
     FROM listings l
     WHERE l.seller_id = ? AND l.status != 'archived'
     ORDER BY units DESC, l.views_count DESC LIMIT ?`,
    sellerId,
    limit,
  );
}

/* ------------------------------------------------------------------ */
/* Notifications                                                       */
/* ------------------------------------------------------------------ */

export function pushNotification(
  userId: string,
  type: string,
  params: Record<string, string | number>,
  href?: string | null,
) {
  run(
    `INSERT INTO notifications (id, user_id, type, params, href, created_at) VALUES (?, ?, ?, ?, ?, ?)`,
    newId(),
    userId,
    type,
    JSON.stringify(params),
    href ?? null,
    nowIso(),
  );
}

export function listNotifications(userId: string, limit = 30) {
  return all<NotificationRow>(
    `SELECT * FROM notifications WHERE user_id = ? ORDER BY created_at DESC LIMIT ?`,
    userId,
    limit,
  );
}

export function unreadNotificationCount(userId: string) {
  return (
    get<{ c: number }>(
      `SELECT COUNT(*) AS c FROM notifications WHERE user_id = ? AND read_at IS NULL`,
      userId,
    )?.c ?? 0
  );
}

export function markNotificationRead(userId: string, id: string) {
  run(`UPDATE notifications SET read_at = ? WHERE id = ? AND user_id = ? AND read_at IS NULL`, nowIso(), id, userId);
}

export function markAllNotificationsRead(userId: string) {
  run(`UPDATE notifications SET read_at = ? WHERE user_id = ? AND read_at IS NULL`, nowIso(), userId);
}
